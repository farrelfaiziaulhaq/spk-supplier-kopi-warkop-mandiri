import type { DB } from "./db";
import {
  check,
  coffees,
  csvKey,
  metadata,
  Notice,
  ownerFields,
  type Criterion,
  validValue,
} from "./domain";
import {
  assess,
  detail,
  ownerDecision,
  recordDecision,
  positive,
  readCsv,
  required,
  supplier,
} from "./records";

type Existing = {
  supplier_id: number;
  supplier_code: string;
  supplier_name: string;
  coffee_type: string;
  assessed: number;
  draft: number | null;
};
const identity = (s: string) => s.trim().toLowerCase();
const pair = (name: string, type: string) => `${identity(name)}:${type}`;
const catalog = [
  "ref",
  "toko",
  "lokasi_tertera",
  "jenis",
  "harga_tampil_rp",
  "judul_produk",
  "waktu_pengamatan_wib",
  "url_produk",
];

// Pratinjau dan penyimpanan menjalankan validasi yang sama. Hanya simpan di transaksi.
export async function planImport(
  q: DB,
  criteria: Criterion[],
  file: FormDataEntryValue | null,
) {
  const { header, rows } = await readCsv(file);
  check(
    rows.length,
    "Templat masih kosong. Isi satu baris per supplier atau pilih CSV katalog yang sudah berisi data.",
  );
  check(rows.length <= 1000, "Maksimal 1.000 baris per berkas.");
  const isCatalog =
    catalog.length === header.length &&
    catalog.every((k) => header.includes(k));
  // Kolom khusus mencegah CSV penilaian yang kurang lengkap berubah diam-diam menjadi riset.
  const research = header.includes("mode");
  if (research)
    check(
      rows.every((r) => identity(r[header.indexOf("mode")]) === "riset"),
      "Kolom mode harus berisi riset untuk semua baris. Untuk penilaian lengkap gunakan templat tanpa kolom mode.",
    );
  const keys = criteria.map(csvKey);
  if (!isCatalog) {
    const missing = metadata.slice(0, 3).filter((k) => !header.includes(k));
    check(
      !missing.length,
      `Kolom wajib belum ada: ${missing.join(", ")}. Unduh Templat CSV.`,
    );
    const extra = header.filter(
      (k) =>
        ![...metadata, ...keys, "notes", "mode", ...ownerFields].includes(k),
    );
    check(
      !extra.length,
      `Kolom tidak dikenal: ${extra.join(", ")}. Gunakan templat untuk kriteria aktif.`,
    );
  }
  const active = keys.filter((k) => header.includes(k));
  const scored =
    !research &&
    rows.some((row) => active.some((k) => row[header.indexOf(k)].trim()));
  if (scored) {
    const missing = keys.filter((k) => !header.includes(k));
    check(
      !missing.length,
      `Tambahkan kolom ${missing.join(", ")} sesuai kriteria aktif.`,
    );
  }
  const existing = await q.list<Existing>(
    `SELECT supplier_id,supplier_code,supplier_name,coffee_type,
       EXISTS(SELECT 1 FROM assessments a WHERE a.supplier_id=s.supplier_id AND status!='Draft') AS assessed,
       (SELECT MAX(assessment_id) FROM assessments a WHERE a.supplier_id=s.supplier_id AND status='Draft' AND notes LIKE '[Riset CSV] %') AS draft
     FROM suppliers s`,
  );
  const byCode = new Map(existing.map((s) => [identity(s.supplier_code), s]));
  const names = new Set(
    existing.map((s) => pair(s.supplier_name, s.coffee_type)),
  );
  const codesSeen = new Set<string>(),
    namesSeen = new Set<string>();
  const entries = rows.map((row, i) => {
    try {
      const cells: Record<string, string> = Object.fromEntries(
        header.map((k, j) => [k, row[j].trim()]),
      );
      if (isCatalog)
        Object.assign(cells, {
          supplier_code: cells.ref,
          supplier_name: cells.toko,
          coffee_type: cells.jenis,
          source_url: cells.url_produk,
          notes: `Katalog ${cells.ref} · ${cells.lokasi_tertera} · ${cells.waktu_pengamatan_wib} WIB · harga tampil Rp${cells.harga_tampil_rp} · belum diverifikasi`,
        });
      const code = required(cells.supplier_code, 30),
        name = required(cells.supplier_name, 150);
      const type = coffees.find(
        (t) => identity(t) === identity(cells.coffee_type),
      );
      check(type, "Jenis kopi harus Arabika atau Robusta.");
      cells.coffee_type = type;
      check(
        (cells.phone?.length ?? 0) <= 30 &&
          (cells.source_url?.length ?? 0) <= 255,
        "Telepon maksimal 30 karakter dan URL maksimal 255 karakter.",
      );
      const key = identity(code),
        nameKey = pair(name, type),
        prior = byCode.get(key);
      check(
        !codesSeen.has(key) && !namesSeen.has(nameKey),
        `${code}: kode atau pasangan nama dan jenis berulang di berkas.`,
      );
      codesSeen.add(key);
      namesSeen.add(nameKey);
      check(
        prior
          ? pair(prior.supplier_name, prior.coffee_type) === nameKey
          : !names.has(nameKey),
        `${code}: kode, nama atau jenis berbeda dari supplier terdaftar. Cocokkan dengan daftar supplier.`,
      );
      const withDecision = ownerFields.some((k) => cells[k]);
      check(
        !withDecision || scored,
        "Keputusan pemilik hanya dapat diimpor bersama penilaian lengkap.",
      );
      const decision = withDecision
        ? ownerDecision(
            cells.narasumber_name,
            cells.manual_label,
            cells.rationale,
          )
        : null;
      if (scored || research) {
        for (const c of criteria) {
          const k = csvKey(c),
            raw = cells[k];
          if (research && !raw) continue;
          check(
            raw,
            `${code}: ${c.criterion_code} (${c.criterion_name}) belum diisi. Lengkapi semua nilai atau kosongkan seluruh kolom nilai untuk impor identitas saja.`,
          );
          cells[k] = raw.replace(",", ".");
          try {
            validValue(c, positive(cells[k]));
          } catch (e) {
            if (e instanceof Notice)
              throw new Notice(
                `${code} · ${c.criterion_code} (${c.criterion_name}): ${e.message}`,
              );
            throw e;
          }
        }
        check(
          research || !prior?.assessed,
          `${code} sudah dinilai. Untuk mencatat penilaian baru, buka Penilaian.`,
        );
      } else cells.description = cells.notes ?? "";
      return {
        decision,
        code,
        name,
        type,
        id: prior?.supplier_id,
        draft: prior?.draft,
        read: (k: string) => cells[k] ?? "",
      };
    } catch (e) {
      if (e instanceof Notice) throw new Notice(`Baris ${i + 2}: ${e.message}`);
      throw e;
    }
  });
  const added = entries.filter((e) => !e.id).length;
  const summary = {
    scored,
    research,
    decisions: entries.filter((e) => e.decision).length,
    comparable: entries.filter((e) => e.read("c1") && e.read("c5")).length,
    added,
    total: entries.length,
    arabika: entries.filter((e) => e.type === "Arabika").length,
    sample: entries
      .slice(0, 3)
      .map(({ code, name, type }) => ({ code, name, type })),
  };
  if (research)
    check(
      summary.comparable > 0,
      "Isi harga per kg dan minimum pembelian pada setidaknya satu penawaran riset.",
    );
  return { entries, summary };
}

export async function importFile(
  q: DB,
  criteria: Criterion[],
  file: FormDataEntryValue | null,
  user: number,
  confirmed = false,
) {
  const { entries, summary } = await planImport(q, criteria, file);
  check(
    !summary.decisions || confirmed,
    "Konfirmasi dulu bahwa keputusan berasal dari pemilik.",
  );
  const { added, total, scored, research } = summary;
  check(
    added || scored || research,
    "Semua supplier sudah terdaftar. Buka Penilaian untuk melengkapi nilainya.",
  );
  for (const [i, item] of entries.entries()) {
    try {
      const id = item.id ?? (await supplier(q, item.read));
      if (scored) {
        const assessment = await assess(q, criteria, id, user, item.read);
        if (item.decision)
          await recordDecision(q, assessment, user, item.decision);
      }
      if (research) {
        const notes = `[Riset CSV] ${item.read("source_url")}\n${item.read("notes")}`;
        let draft = item.draft;
        if (draft) {
          await q.run(
            "UPDATE assessments SET assessed_by=?,assessment_date=NOW(),notes=? WHERE assessment_id=? AND status='Draft'",
            [user, notes, draft],
          );
          await q.run("DELETE FROM assessment_details WHERE assessment_id=?", [
            draft,
          ]);
        } else {
          draft = (
            await q.run(
              "INSERT INTO assessments(supplier_id,assessed_by,status,notes) VALUES(?,?,'Draft',?)",
              [id, user, notes],
            )
          ).insertId;
        }
        for (const c of criteria) {
          const raw = item.read(csvKey(c));
          if (raw) await detail(q, draft, c, raw);
        }
      }
    } catch (e) {
      throw new Notice(
        `Baris ${i + 2}: ${e instanceof Notice ? e.message : "Periksa data dan panjang teks."} Seluruh impor dibatalkan.`,
      );
    }
  }
  const message = research
    ? `${total} penawaran riset tersimpan. ${summary.comparable} memiliki harga dan minimum pembelian.`
    : scored
      ? `${total} penilaian disimpan, ${added} supplier baru, ${summary.decisions} keputusan pemilik.`
      : `${added} supplier ditambahkan${added < total ? `, ${total - added} sudah terdaftar` : ""}. Lengkapi nilai di Penilaian atau unggah CSV lengkap dengan kode yang sama.`;
  return { message, scored, research };
}
