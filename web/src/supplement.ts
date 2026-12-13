import { latest, type DB } from "./db";
import { check, Criterion, csvKey, Notice } from "./domain";
import { detail, readCsv } from "./records";

// FT-22: hanya sisipkan nilai yang kosong. Jangan menimpa pengukuran lama.
export async function supplement(
  q: DB,
  criteria: Criterion[],
  file: FormDataEntryValue | null,
) {
  const { header, rows } = await readCsv(file);
  const field = criteria.find((c) => csvKey(c) === header[1]);
  check(
    header.length === 2 && header[0] === "supplier_code" && field,
    "Gunakan templat dua kolom untuk satu kriteria aktif.",
  );
  const missing = (await latest(q)).filter(
    (a) => a.values[field.criterion_code] === undefined,
  );
  const remaining = new Map(
    missing.map((a) => [a.supplier_code, a.assessment_id]),
  );
  check(
    rows.length && rows.length === remaining.size,
    "Jumlah baris harus sama dengan jumlah penilaian yang belum lengkap.",
  );
  for (const [i, [code, value]] of rows.entries()) {
    const id = remaining.get(code);
    check(id, `Baris ${i + 2}: kode tidak dikenal, ganda, atau sudah dinilai.`);
    try {
      await detail(q, id, field, value);
    } catch (e) {
      if (e instanceof Notice)
        throw new Notice(
          `Baris ${i + 2}: ${e.message} Seluruh impor dibatalkan.`,
        );
      throw e;
    }
    remaining.delete(code);
  }
  return `${rows.length} nilai ${field.criterion_code} dilengkapi. Hitung ulang peringkat.`;
}
