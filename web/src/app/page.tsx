import { CoffeeCloud } from "./coffee-cloud";
import { Leaf } from "lucide-react";
import { Dashboard } from "./dashboard";
import { configuration, db, latest, session } from "../db";
import {
  csvHeader,
  Feature,
  labels,
  Supplier,
  User,
  completeFor,
} from "../domain";
import { Button, Export, Predict, Weights } from "./controls";
import { WorkspaceFrame } from "./shell";
import { Access } from "./access";
import { Action, Coffee, Criteria, Fields, Suppliers, Table } from "./forms";
import { Models, Ranking } from "./reports";
import { Research } from "./research";
import { researchData, researchDrafts } from "../research";
import { AssessmentEntry } from "./assessment-entry";
import { Individual, Run } from "./individual";

const menu = {
  beranda: "Beranda",
  supplier: "Supplier",
  riset: "Riset harga",
  kriteria: "Kriteria",
  bobot: "Bobot",
  nilai: "Penilaian",
  validasi: "Validasi",
  wp: "Peringkat",
  ml: "Model ML",
  audit: "Aktivitas",
  individu: "Individu",
  prediksi: "Prediksi",
  login: "Masuk",
};
type Tab = keyof typeof menu;
const pages: Record<User["role_name"] | "Publik", Tab[]> = {
  Admin: [
    "beranda",
    "supplier",
    "riset",
    "kriteria",
    "bobot",
    "nilai",
    "validasi",
    "wp",
    "ml",
    "individu",
    "audit",
    "prediksi",
  ],
  Penilai: ["beranda", "nilai", "prediksi"],
  Pimpinan: ["beranda", "riset", "wp", "validasi", "ml", "prediksi"],
  Publik: ["login", "prediksi"],
};
const titles: Record<Tab, string> = {
  ...menu,
  beranda: "Ringkasan pengadaan",
  login: "Ruang pengadaan",
  prediksi: "Prediksi kelayakan",
  supplier: "Daftar supplier",
  kriteria: "Kriteria dan skala",
  bobot: "Simulasi bobot",
  nilai: "Penilaian supplier",
  validasi: "Keputusan pemilik",
  wp: "Peringkat supplier",
  ml: "Model ML",
};
type Search = {
  tab?: string;
  filter?: string;
  msg?: string;
  failed?: string;
  impor?: string;
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { tab: requested, filter, msg, failed, impor } = await searchParams;
  const user = await session(),
    role = user?.role_name ?? "Publik";
  const allowed = pages[role];
  const tab = allowed.find((t) => t === requested) ?? allowed[0];
  const message = msg &&
    !(tab === "wp" && msg === "Belum ada penilaian supplier.") && (
      <p className={failed === "1" ? "alert error" : "alert"} role="status">
        {msg}
      </p>
    );
  if (!user)
    return (
      <Access
        key={tab + String(!!msg)}
        publicMode={tab === "prediksi"}
        message={message}
      >
        {tab === "prediksi" ? <Public /> : null}
      </Access>
    );
  return (
    <WorkspaceFrame
      role={user.role_name}
      tab={tab}
      links={allowed.map((key) => ({ key, label: menu[key] }))}
    >
      <main className="wrap" key={tab}>
        {tab !== "beranda" && (
          <div className="intro">
            <h1>{titles[tab]}</h1>
            {(tab === "ml" || tab === "prediksi") && <CoffeeCloud compact />}
          </div>
        )}
        {message}
        {tab === "prediksi" ? (
          <Public />
        ) : (
          <Workspace
            user={user}
            tab={tab}
            filter={filter ?? ""}
            showImport={impor === "1"}
          />
        )}
      </main>
    </WorkspaceFrame>
  );
}
async function Public() {
  const [model] = await db.list<{
    model_id: number;
    feature_schema: Feature[];
  }>("SELECT model_id,feature_schema FROM ml_models WHERE is_active=1 LIMIT 1");
  return (
    <section>
      {model ? (
        <Predict>
          <input type="hidden" name="model" value={model.model_id} />
          <Coffee />
          <Fields fields={model.feature_schema} />
        </Predict>
      ) : (
        <>
          <Leaf className="status-leaf" />
          <h2>Belum ada model aktif</h2>
          <p>
            Prediksi tersedia setelah Admin melatih, mengevaluasi, dan
            mengaktifkan model.
          </p>
        </>
      )}
    </section>
  );
}
type Expert = {
  assessment_id: number;
  manual_label: string;
  rationale: string;
  narasumber_name: string;
};
async function Workspace({
  tab,
  user,
  filter,
  showImport,
}: {
  tab: Tab;
  user: User;
  filter: string;
  showImport: boolean;
}) {
  const { criteria, config } = await configuration(db);
  const ctx = { tab, version: config.config_id };
  const admin = user.role_name === "Admin";
  if (tab === "riset") {
    const { rows, weights, drafts } = await researchData(db, criteria, config);
    const migration = admin
      ? [
          [...csvHeader(criteria), "mode"],
          ...drafts.map((d, i) => [
            d.supplier_code,
            d.supplier_name,
            d.coffee_type,
            d.address ?? "",
            d.phone ?? "",
            rows[i].url ?? d.source_url ?? "",
            ...criteria.map((c) => d.values[c.criterion_code] ?? ""),
            d.notes
              .slice("[Riset CSV] ".length)
              .split("\n")
              .slice(1)
              .join("\n"),
            "riset",
          ]),
        ]
      : null;
    return (
      <Research
        admin={admin}
        rows={rows}
        weights={weights}
        migration={migration}
      />
    );
  }
  if (tab === "wp")
    return <Ranking ctx={ctx} criteria={criteria} config={config} />;
  if (tab === "ml")
    return <Models ctx={ctx} admin={admin} criteria={criteria} />;
  if (tab === "audit") {
    const logs = await db.list<{
      created_at: string;
      full_name: string;
      action: string;
      entity_id: string;
    }>(
      "SELECT l.created_at,u.full_name,l.action,l.entity_id FROM audit_logs l LEFT JOIN users u USING(user_id) ORDER BY log_id DESC LIMIT 150",
    );
    return (
      <section>
        <h2>150 perubahan terakhir</h2>
        <Table
          head={["Waktu", "Pelaku", "Tindakan", "ID"]}
          rows={logs.map((l) => [
            l.created_at,
            l.full_name,
            l.action,
            l.entity_id,
          ])}
        />
      </section>
    );
  }
  if (tab === "kriteria")
    return (
      <Criteria
        ctx={ctx}
        criteria={criteria}
        inactive={await db.list("SELECT * FROM criteria WHERE is_active=0")}
      />
    );
  const suppliers = await db.list<Supplier>(
    "SELECT * FROM suppliers ORDER BY supplier_code",
  );
  if (tab === "supplier")
    return (
      <Suppliers
        ctx={ctx}
        criteria={criteria}
        items={suppliers}
        filter={filter}
        showImport={showImport}
      />
    );
  const items = await latest(db);
  if (tab === "individu") {
    const runs = await db.list<Run>(
      "SELECT experiment_id,algorithm_name,random_state,train_ratio,dataset_size,accuracy,f1_score,confusion_matrix,executed_at FROM ml_experiments WHERE config_id=? ORDER BY experiment_id DESC",
      [ctx.version],
    );
    return (
      <Individual
        items={items}
        config={config}
        criteria={criteria}
        runs={runs}
      />
    );
  }
  const complete = items.filter((a) => completeFor(a, criteria));
  if (tab === "bobot") {
    const research = complete.length
      ? null
      : await researchData(db, criteria, config);
    return (
      <Action ctx={ctx} op="weights">
        <Weights
          key={ctx.version}
          criteria={criteria}
          items={complete}
          research={research?.eligible ?? []}
          config={config}
        />
      </Action>
    );
  }
  if (tab === "nilai") {
    const drafts = await researchDrafts(db);
    const entries = suppliers.map((s) => {
      const last = items.find((a) => a.supplier_id === s.supplier_id);
      const draft = drafts.find((a) => a.supplier_id === s.supplier_id);
      return {
        id: s.supplier_id,
        label: `${s.supplier_code} · ${s.supplier_name} · ${s.coffee_type}${last && completeFor(last, criteria) ? "" : " · Perlu dinilai"}`,
        values: last?.values ?? draft?.values ?? {},
        origin: last ? "penilaian terakhir" : draft ? "draf riset" : "",
      };
    });
    const gaps = criteria
      .map((c) => ({
        code: c.criterion_code,
        missing: items.filter((a) => a.values[c.criterion_code] === undefined),
      }))
      .filter((g) => g.missing.length);
    const history = await db.list<{
      assessment_date: string;
      supplier_code: string;
      coffee_type: string;
      full_name: string;
      notes: string;
      scores: string;
    }>(
      `SELECT a.assessment_date,s.supplier_code,s.coffee_type,u.full_name,a.notes,GROUP_CONCAT(CONCAT(c.criterion_code,': ',d.numeric_value) ORDER BY c.criterion_id SEPARATOR ' · ') AS scores FROM assessments a JOIN suppliers s USING(supplier_id) JOIN users u ON a.assessed_by=u.user_id JOIN assessment_details d USING(assessment_id) JOIN criteria c USING(criterion_id) WHERE a.status!='Draft' GROUP BY a.assessment_id,s.supplier_id,u.user_id ORDER BY a.assessment_id DESC`,
    );
    return (
      <>
        {admin && gaps.length > 0 && (
          <section>
            <h2>Lengkapi kriteria baru</h2>
            <p>
              Unduh satu templat per kriteria, isi nilai nyata di kolom kedua,
              lalu unggah satu per satu. Hanya nilai kosong pada penilaian
              terakhir yang akan diisi. Keputusan lama tetap menjadi pembanding
              awal.
            </p>
            {gaps.map((g) => (
              <div key={g.code} className="line">
                {g.code} · {g.missing.length} belum diisi
                <Export
                  name={`nilai-${g.code}`}
                  rows={[
                    ["supplier_code", g.code],
                    ...g.missing.map((a) => [a.supplier_code, ""]),
                  ]}
                />
              </div>
            ))}
            <Action op="supplement" ctx={ctx}>
              <div className="line">
                <input type="file" name="csv" required accept=".csv" />
                <Button>Lengkapi nilai</Button>
              </div>
            </Action>
          </section>
        )}
        <section>
          <h2>Pemeriksaan penawaran</h2>
          {suppliers.length ? (
            <Action op="assess" ctx={ctx}>
              <AssessmentEntry entries={entries} criteria={criteria} />
            </Action>
          ) : (
            <p>Admin perlu menambahkan supplier terlebih dahulu.</p>
          )}
        </section>
        <section>
          <h2>
            {history.length || !drafts.length
              ? "Riwayat harga dan nilai"
              : "Draf riset · " + drafts.length}
          </h2>
          {!history.length && drafts.length ? (
            <Table
              head={[
                "Kode",
                "Supplier",
                "Jenis",
                ...criteria.map((c) => c.criterion_code),
              ]}
              rows={drafts.map((d) => [
                d.supplier_code,
                d.supplier_name,
                d.coffee_type,
                ...criteria.map((c) => d.values[c.criterion_code] ?? "—"),
              ])}
            />
          ) : (
            <Table
              head={["Tanggal", "Kode", "Kopi", "Nilai", "Penilai", "Catatan"]}
              rows={history.map((h) => [
                h.assessment_date,
                h.supplier_code,
                h.coffee_type,
                h.scores,
                h.full_name,
                h.notes,
              ])}
            />
          )}
        </section>
      </>
    );
  }
  const experts = await db.list<Expert>(
    "SELECT assessment_id,manual_label,rationale,narasumber_name FROM expert_validations",
  );
  const pending = complete.filter(
    (a) => !experts.some((e) => e.assessment_id === a.assessment_id),
  );
  const count = complete.length - pending.length;
  if (tab === "validasi")
    return (
      <>
        <section>
          <h2>{count} dari 10 keputusan minimum</h2>
          <p>
            Tunjukkan profil penawaran kepada pemilik sebelum memperlihatkan
            hasil WP atau prediksi.
          </p>
          {!pending.length && (
            <p className="empty">
              Tidak ada penilaian lengkap yang menunggu keputusan.
            </p>
          )}
          {pending.map((a) => (
            <details key={a.assessment_id}>
              <summary>
                #{a.assessment_id} · {a.supplier_name} · {a.coffee_type}
              </summary>
              {criteria.map((c) => (
                <p key={c.criterion_id}>
                  {c.criterion_name}: {a.values[c.criterion_code]} {c.unit}
                </p>
              ))}
              <Action ctx={ctx} op="expert" id={a.assessment_id}>
                <label>
                  Narasumber
                  <input name="expert" required />
                </label>
                <label>
                  Keputusan
                  <select name="label" required defaultValue="">
                    <option value="" disabled>
                      Pilih jawaban
                    </option>
                    {labels.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Alasan
                  <input required name="reason" maxLength={500} />
                </label>
                <Button confirm="Simpan keputusan asli pemilik?">
                  Catat keputusan
                </Button>
              </Action>
            </details>
          ))}
        </section>
        <section>
          <h2>Riwayat keputusan</h2>
          <Table
            head={["ID penilaian", "Narasumber", "Keputusan", "Alasan"]}
            rows={experts.map((e) => [
              e.assessment_id,
              e.narasumber_name,
              e.manual_label,
              e.rationale,
            ])}
          />
        </section>
      </>
    );
  const [stats] = await db.list<{
    wp: number;
    model: string | null;
    drafts: number;
  }>(
    "SELECT COUNT(*) AS wp, (SELECT algorithm_name FROM ml_models WHERE is_active=1 LIMIT 1) AS model, (SELECT COUNT(DISTINCT supplier_id) FROM assessments WHERE status='Draft' AND notes LIKE '[Riset CSV] %') AS drafts FROM wp_results WHERE config_id=?",
    [ctx.version],
  );
  // Hanya kirim kolom yang tampil, tanpa kontak supplier atau jawaban pemilik.
  const preview =
    stats.drafts && !stats.wp && !items.length && user.role_name !== "Penilai"
      ? (await researchData(db, criteria, config)).rows
          .flatMap((r) =>
            r.position === null
              ? []
              : [
                  {
                    coffee: r.type,
                    name: r.name,
                    position: r.position,
                    price: r.price!,
                    score: r.score!,
                  },
                ],
          )
          .sort(
            (a, b) =>
              a.coffee.localeCompare(b.coffee) || a.position - b.position,
          )
      : [];
  return (
    <Dashboard
      preview={preview}
      role={user.role_name}
      drafts={user.role_name === "Penilai" ? 0 : stats.drafts}
      version={ctx.version}
      template={admin ? csvHeader(criteria) : null}
      total={suppliers.length}
      arabika={suppliers.filter((s) => s.coffee_type === "Arabika").length}
      complete={complete.length}
      decisions={user.role_name === "Penilai" ? null : count}
      ranked={stats.wp}
      model={stats.model}
      columns={criteria.map((c) => c.criterion_name)}
      rows={items
        .sort((a, b) => b.assessment_id - a.assessment_id)
        .map((a) => ({
          coffee: a.coffee_type,
          name: a.supplier_name,
          date: a.assessment_date,
          scores: criteria.map(
            (c) => a.values[c.criterion_code] ?? "Belum diisi",
          ),
        }))}
    />
  );
}
