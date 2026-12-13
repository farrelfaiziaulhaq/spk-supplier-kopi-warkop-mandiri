"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { compare } from "bcryptjs";
import { personal } from "./individual";
import { supplement } from "./supplement";
import { importFile, planImport } from "./import-csv";
import {
  configuration,
  db,
  DB,
  latest,
  ml,
  rateLimit,
  session,
  startSession,
  transaction,
} from "./db";
import { check, Notice, rank, User, completeFor } from "./domain";
import {
  assess,
  ownerDecision,
  recordDecision,
  positive,
  required,
  supplier,
  text,
} from "./records";

const throttle = rateLimit(18);
export async function previewCsv(file: File) {
  try {
    const user = await session();
    check(
      user?.role_name === "Admin",
      "Masuk sebagai Admin untuk mengimpor CSV.",
    );
    const { criteria } = await configuration(db);
    return { summary: (await planImport(db, criteria, file)).summary };
  } catch (e) {
    return {
      error:
        e instanceof Notice
          ? e.message
          : "Gagal memeriksa file. Periksa koneksi dan coba lagi.",
    };
  }
}
async function write(q: DB, user: User, f: FormData, op: string) {
  const get = (key: string) => text(f, key);
  const uid = user.user_id,
    id = Number(get("id"));
  const { config, criteria } = await configuration(q, true);
  check(
    config.config_id === Number(get("version")),
    "Data telah diperbarui. Muat ulang halaman.",
  );
  const cid = config.config_id;
  let message = "Perubahan tersimpan.";
  let destination = get("tab");
  let refreshResults = !["activate", "expert", "supplier", "remove"].includes(
    op,
  );
  const criterion = criteria.find((c) => c.criterion_id === id);
  let newCriterion = 0;
  switch (op) {
    case "supplier":
      await supplier(q, get, id);
      break;
    case "remove": {
      const result = await q.run(
        "DELETE FROM suppliers WHERE supplier_id=? AND NOT EXISTS(SELECT 1 FROM assessments WHERE supplier_id=?)",
        [id, id],
      );
      check(
        result.affectedRows,
        "Supplier yang memiliki penilaian tidak dapat dihapus.",
      );
      break;
    }
    case "csv": {
      const result = await importFile(
        q,
        criteria,
        f.get("csv"),
        uid,
        get("confirmOwner") === "yes",
      );
      message = result.message;
      refreshResults = result.scored;
      if (result.research) destination = "riset";
      if (result.scored) destination = "wp";
      break;
    }
    case "supplement":
      message = await supplement(q, criteria, f.get("csv"));
      break;
    case "assess":
      await assess(q, criteria, id, uid, get);
      break;
    case "criterion": {
      const code = criterion?.criterion_code ?? get("code").toUpperCase(),
        min = positive(get("min")),
        max = get("max") ? positive(get("max")) : null;
      check(
        /^C[1-9]\d{0,8}$/.test(code) &&
          (!max || max >= min) &&
          (code !== "C3" || min >= 0.5),
        "Periksa kode C dan batas nilai. Jarak minimal 0,5 km.",
      );
      const args = [
        required(get("name"), 100),
        get("type"),
        get("unit"),
        min,
        max,
      ];
      if (criterion) {
        for (const s of criterion.scales)
          check(
            s.scale_value >= min && (!max || s.scale_value <= max),
            "Terdapat skala di luar rentang baru.",
          );
        await q.run(
          "UPDATE criteria SET criterion_name=?,criterion_type=?,unit=?,min_value=?,max_value=? WHERE criterion_id=?",
          [...args, id],
        );
      } else {
        check(!id, "Kriteria tidak aktif.");
        const { insertId } = await q.run(
          "INSERT INTO criteria (criterion_name,criterion_type,unit,min_value,max_value,criterion_code,input_mode) VALUES (?,?,?,?,?,?,?)",
          [...args, code, get("mode")],
        );
        newCriterion = insertId;
      }
      break;
    }
    case "archive":
      check(criterion && criteria.length > 1, "Minimal satu kriteria aktif.");
      await q.run("UPDATE criteria SET is_active=0 WHERE criterion_id=?", [id]);
      break;
    case "restore":
      await q.run("UPDATE criteria SET is_active=1 WHERE criterion_id=?", [id]);
      break;
    case "scale": {
      check(criterion?.input_mode === "Scale", "Kriteria skala tidak ada.");
      const v = positive(get("score"));
      check(
        v >= criterion.min_value &&
          (!criterion.max_value || v <= criterion.max_value) &&
          Number(v.toFixed(2)) === v,
        "Periksa batas skala dan maksimal dua desimal.",
      );
      await q.run(
        "INSERT INTO rating_scales(criterion_id,scale_value,scale_label,scale_description) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE scale_label=?,scale_description=?,is_active=1",
        [
          id,
          v,
          required(get("label"), 100),
          get("details"),
          get("label"),
          get("details"),
        ],
      );
      break;
    }
    case "deleteScale": {
      const result = await q.run(
        "DELETE FROM rating_scales WHERE scale_id=? AND NOT EXISTS(SELECT 1 FROM assessment_details WHERE scale_id=?)",
        [id, id],
      );
      check(result.affectedRows, "Skala sudah dipakai dalam penilaian.");
      break;
    }
    case "weights":
    case "wp":
      break;
    case "expert": {
      check(
        (await latest(q)).some((a) => a.assessment_id === id),
        "Pilih penilaian terbaru dan keputusan.",
      );
      await recordDecision(
        q,
        id,
        uid,
        ownerDecision(get("expert"), get("label"), get("reason")),
      );
      await q.run(
        "UPDATE ml_experiments SET expert_agreement_rate=NULL,expert_comparison_json=NULL WHERE config_id=?",
        [cid],
      );
      break;
    }
    case "activate": {
      await q.run("UPDATE ml_models SET is_active=0 WHERE is_active=1");
      const result = await q.run(
        "UPDATE ml_models m JOIN ml_experiments e USING(experiment_id) SET m.is_active=1 WHERE m.model_id=? AND e.config_id=? AND e.expert_agreement_rate IS NOT NULL",
        [id, cid],
      );
      check(result.affectedRows, "Evaluasi narasumber terlebih dahulu.");
      break;
    }
    default:
      throw new Notice("Tindakan tidak dikenal.");
  }
  // Bekukan hasil lama pada konfigurasi lama. Dataset atau bobot baru perlu WP dan pelatihan ulang.
  let version = cid;
  if (refreshResults) {
    const edit = op === "weights";
    const method = edit ? get("method") : config.labeling_method;
    const hi = edit ? Number(get("high")) : config.threshold_layak,
      lo = edit ? Number(get("low")) : config.threshold_dipertimbangkan;
    if (method === "Threshold")
      check(
        hi && lo && hi <= 1 && lo > 0 && hi > lo,
        "Ambang harus memenuhi 0 < dipertimbangkan < layak ≤ 1.",
      );
    await q.run("UPDATE weight_configs SET is_active=0 WHERE config_id=?", [
      cid,
    ]);
    await q.run("UPDATE ml_models SET is_active=0 WHERE is_active=1");
    version = (
      await q.run(
        "INSERT INTO weight_configs(config_name,created_by,is_active,labeling_method,threshold_layak,threshold_dipertimbangkan) VALUES(?,?,1,?,?,?)",
        [
          "Warkop Mandiri",
          uid,
          method,
          method === "Threshold" ? hi : null,
          method === "Threshold" ? lo : null,
        ],
      )
    ).insertId;
    await q.run(
      "INSERT INTO weight_details(config_id,criterion_id,weight_value,justification) SELECT ?,criterion_id,weight_value,justification FROM weight_details WHERE config_id=?",
      [version, cid],
    );
    if (newCriterion) {
      // Seed menyimpan pecahan 0,30. Samakan satuan ke poin sebelum menambah kriteria.
      const sum = criteria.reduce((total, c) => total + c.weight_value, 0);
      if (sum <= 1.000001)
        await q.run(
          "UPDATE weight_details SET weight_value=weight_value*100 WHERE config_id=?",
          [version],
        );
      await q.run(
        "INSERT INTO weight_details(config_id,criterion_id,weight_value) VALUES(?,?,?)",
        [version, newCriterion, positive(get("weight"))],
      );
    }
    if (edit)
      for (const c of criteria)
        await q.run(
          "UPDATE weight_details SET weight_value=?,justification=? WHERE config_id=? AND criterion_id=?",
          [
            positive(get(c.criterion_code)),
            get(`reason${c.criterion_id}`),
            version,
            c.criterion_id,
          ],
        );
    // Reread the new version after editing weights, criteria or scales.
    const active = await configuration(q);
    const items = await latest(q);
    const ready =
      items.length > 0 && items.every((a) => completeFor(a, active.criteria));
    if (op === "wp" || op === "csv")
      check(ready, "Penilaian terbaru belum lengkap. Periksa kriteria aktif.");
    if (ready) {
      const ranked = rank(items, active.criteria, active.config);
      for (const r of ranked)
        await q.run(
          "INSERT INTO wp_results(assessment_id,config_id,coffee_type_scope,vector_s,vector_v,rank_position,eligibility_label) VALUES(?,?,?,?,?,?,?)",
          [
            r.assessment_id,
            version,
            r.coffee_type,
            r.vector_s,
            r.vector_v,
            r.rank_position,
            r.eligibility_label,
          ],
        );
      message += ` ${ranked.length} penilaian diperingkat per jenis kopi.`;
    } else if (items.length) {
      message += " WP menunggu kelengkapan kriteria aktif.";
    }
  }
  let train = false;
  if (user.role_name === "Admin" && (refreshResults || op === "expert")) {
    const [progress] = await q.list<{
      total: number;
      classes: number;
      decisions: number;
      trained: number;
    }>(
      `SELECT COUNT(*) AS total,COUNT(DISTINCT w.eligibility_label) AS classes,COUNT(v.assessment_id) AS decisions,(SELECT COUNT(*) FROM ml_experiments WHERE config_id=?) AS trained FROM wp_results w LEFT JOIN expert_validations v USING(assessment_id) WHERE w.config_id=?`,
      [version, version],
    );
    train =
      progress.total >= 60 &&
      progress.classes >= 2 &&
      progress.decisions >= 10 &&
      !progress.trained;
  }
  await q.run(
    "INSERT INTO audit_logs(user_id,action,entity_name,entity_id,details) VALUES(?,?,?,?,?)",
    [
      uid,
      op,
      "workspace",
      String(id || version),
      JSON.stringify({ config_id: version }),
    ],
  );
  return { message, destination, train, version };
}

export async function submit(f: FormData) {
  const op = text(f, "op");
  let tab = text(f, "tab"),
    msg = "",
    failed = false;
  try {
    if (op === "login") {
      throttle();
      const [account] = await db.list<{
        user_id: number;
        password_hash: string;
      }>(
        "SELECT user_id,password_hash FROM users WHERE username=? AND is_active=1",
        [text(f, "username")],
      );
      check(
        account &&
          (await compare(String(f.get("password")), account.password_hash)),
        "Nama pengguna atau kata sandi salah.",
      );
      await startSession(account.user_id);
      tab = "beranda";
    } else if (op === "logout") {
      (await cookies()).delete("wm");
      tab = "";
    } else {
      const user = await session();
      check(
        user &&
          (user.role_name === "Admin" ||
            (user.role_name === "Penilai" && op === "assess") ||
            (user.role_name === "Pimpinan" &&
              ["wp", "expert", "evaluate"].includes(op))),
        "Akses ditolak.",
      );
      if (op === "train" || op === "evaluate" || op === "individual") {
        const params = op === "individual" ? personal(text(f, "suffix")) : null;
        const result = await ml(
          op === "evaluate" ? "evaluate-expert" : "train",
          {
            user_id: user.user_id,
            config_id: Number(f.get("version")),
            random_state: params?.seed ?? Number(f.get("seed")),
            train_percent:
              params?.split ?? (text(f, "split") === "80" ? 80 : 70),
            both_ratios: op === "train" && text(f, "split") === "both",
          },
        );
        msg = result.message;
      } else {
        const saved = await transaction((q) => write(q, user, f, op));
        msg = saved.message;
        tab = saved.destination;
        // FastAPI reads committed WP rows. A service failure must not cause a second import.
        if (saved.train) {
          try {
            const result = await ml("train", {
              user_id: user.user_id,
              config_id: saved.version,
              both_ratios: true,
            });
            msg += ` ${result.message} Lihat Model ML.`;
          } catch {
            msg +=
              " WP tersimpan. Pelatihan belum berhasil; coba lagi dari Model ML tanpa impor ulang.";
          }
        }
      }
    }
  } catch (e) {
    failed = true;
    msg =
      e instanceof Notice
        ? e.message
        : "Tidak dapat memproses permintaan. Periksa duplikasi, format dan koneksi layanan.";
    if (!(e instanceof Notice))
      console.error("Operasi gagal:", op, (e as { code?: string }).code);
  }
  redirect(
    "/?" + new URLSearchParams({ tab, msg, failed: failed ? "1" : "0" }),
  );
}
