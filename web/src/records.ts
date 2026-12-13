import { parse } from "csv-parse/sync";
import type { DB } from "./db";
import {
  check,
  coffees,
  Criterion,
  csvHeader,
  csvKey,
  Notice,
  validValue,
} from "./domain";

export const text = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();
export function required(value: string, max = 500) {
  check(
    value && value.length <= max,
    `Periksa kolom wajib (maksimal ${max} karakter).`,
  );
  return value;
}
export function positive(value: string) {
  check(
    /^\d{1,11}([.]\d{1,4})?$/.test(value) && Number(value) > 0,
    "Masukkan angka positif dengan maksimal 4 desimal.",
  );
  return Number(value);
}
export async function supplier(q: DB, read: (key: string) => string, id = 0) {
  const name = required(read("supplier_name"), 150),
    code = required(read("supplier_code"), 30),
    type = read("coffee_type");
  check(
    coffees.some((t) => t === type),
    "Pilih Arabika atau Robusta.",
  );
  const args = [
    code,
    name,
    type,
    read("address"),
    read("phone"),
    read("source_url"),
    read("description"),
  ];
  check(
    !(
      await q.list(
        "SELECT supplier_id FROM suppliers WHERE supplier_id<>? AND (supplier_code=? OR (supplier_name=? AND coffee_type=?))",
        [id, code, name, type],
      )
    ).length,
    "Kode atau kombinasi nama dan jenis kopi sudah terdaftar.",
  );
  if (id) {
    check(
      !(
        await q.list(
          "SELECT supplier_id FROM suppliers JOIN assessments USING(supplier_id) WHERE supplier_id=? AND coffee_type<>? LIMIT 1",
          [id, type],
        )
      ).length,
      "Jenis kopi yang sudah dinilai tidak dapat diubah.",
    );
    await q.run(
      "UPDATE suppliers SET supplier_code=?,supplier_name=?,coffee_type=?,address=?,phone=?,source_url=?,description=? WHERE supplier_id=?",
      [...args, id],
    );
    return id;
  }
  return (
    await q.run(
      "INSERT INTO suppliers(supplier_code,supplier_name,coffee_type,address,phone,source_url,description) VALUES(?,?,?,?,?,?,?)",
      args,
    )
  ).insertId;
}
export async function assess(
  q: DB,
  criteria: Criterion[],
  supplierId: number,
  user: number,
  read: (key: string) => string,
) {
  const { insertId } = await q.run(
    "INSERT INTO assessments(supplier_id,assessed_by,notes) VALUES (?,?,?)",
    [supplierId, user, read("notes")],
  );
  for (const c of criteria) {
    const raw = read(csvKey(c));
    check(raw, `Nilai ${c.criterion_code} belum diisi.`);
    await detail(q, insertId, c, raw);
  }
}
// Semua jalur (form, CSV awal, pelengkap) memakai aturan nilai yang sama.
export async function detail(
  q: DB,
  assessmentId: number,
  c: Criterion,
  raw: string,
) {
  const value = positive(raw),
    scale = validValue(c, value);
  await q.run(
    "INSERT INTO assessment_details(assessment_id,criterion_id,numeric_value,scale_id) VALUES(?,?,?,?)",
    [
      assessmentId,
      c.criterion_id,
      scale?.scale_value ?? value,
      scale?.scale_id ?? null,
    ],
  );
}
export async function readCsv(file: FormDataEntryValue | null) {
  check(
    file instanceof File && file.size > 0 && file.size < 900000,
    "Pilih berkas CSV UTF-8 di bawah 900 KB.",
  );
  const body = await file.text();
  let rows: string[][];
  try {
    rows = parse(body, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      delimiter: body.split("\n")[0].includes(";") ? ";" : ",",
    });
  } catch {
    throw new Notice("Format CSV rusak. Cek jumlah kolom dan tanda kutip.");
  }
  const header = (rows.shift() ?? []).map((h) =>
    h.toLowerCase().replace(/^(c\d+)_.+$/, "$1"),
  );
  return { header, rows };
}
export async function importFile(
  q: DB,
  criteria: Criterion[],
  file: FormDataEntryValue | null,
  user: number,
) {
  const { header, rows } = await readCsv(file);
  const expected = csvHeader(criteria);
  check(
    expected.length === header.length &&
      expected.every((h) => header.includes(h)),
    "Kolom tidak sesuai kriteria aktif. Unduh templat terbaru.",
  );
  check(
    rows.length > 0 && rows.length <= 1000,
    "Berkas harus berisi 1–1000 penawaran nyata.",
  );
  for (const [i, row] of rows.entries()) {
    const read = (key: string) => row[header.indexOf(key)] ?? "";
    try {
      const id = await supplier(q, read);
      await assess(q, criteria, id, user, read);
    } catch (e) {
      throw new Notice(
        `Baris ${i + 2}: ${e instanceof Notice ? e.message : "Periksa data dan panjang teks."} Seluruh impor dibatalkan.`,
      );
    }
  }
  return rows.length;
}
