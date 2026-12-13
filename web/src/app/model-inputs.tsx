import Link from "next/link";
import { db } from "../db";
import {
  coffees,
  Criterion,
  csvHeader,
  ownerFields,
  Supplier,
  validValue,
} from "../domain";
import { Export } from "./controls";
import { Table } from "./forms";

type Source = Supplier & {
  scores: Record<string, number> | null;
  notes: string | null;
  assessed: number;
};

export async function ModelInputs({
  criteria,
  admin,
}: {
  criteria: Criterion[];
  admin: boolean;
}) {
  // Prioritize the latest official assessment. Never fill gaps in it from a draft.
  const suppliers =
    await db.list<Source>(`SELECT s.*,a.notes,COALESCE(a.status!='Draft',0) AS assessed,
  (SELECT JSON_OBJECTAGG(c.criterion_code,d.numeric_value) FROM assessment_details d JOIN criteria c USING(criterion_id)
    WHERE d.assessment_id=a.assessment_id) AS scores
  FROM suppliers s LEFT JOIN assessments a ON a.assessment_id=(SELECT assessment_id FROM assessments
    WHERE supplier_id=s.supplier_id AND (status!='Draft' OR notes LIKE '[Riset CSV] %')
    ORDER BY (status!='Draft') DESC, assessment_id DESC LIMIT 1) ORDER BY s.supplier_code`);
  const rows = suppliers.map((s) => {
    const missing: string[] = [];
    const values = criteria.map((c) => {
      const v = s.scores?.[c.criterion_code];
      try {
        validValue(c, v ?? NaN);
        return v!;
      } catch {
        missing.push(c.criterion_code);
        return "";
      }
    });
    return { s, values, missing };
  });
  const pending = rows.filter(({ s }) => !s.assessed);
  const gaps = rows.filter((r) => r.missing.length);
  const incomplete = rows.some((r) => r.s.assessed && r.missing.length);
  const total = rows.length;
  const comparable = rows.filter(
    ({ s }) =>
      !s.assessed &&
      s.notes?.startsWith("[Riset CSV] ") &&
      s.scores?.C1 &&
      s.scores?.C5,
  );
  return (
    <section className="model-inputs">
      <div className="between">
        <h2>Kelengkapan data · {total} supplier</h2>
        <Link href="/?tab=riset" className="link">
          Riset harga →
        </Link>
      </div>
      {total > 0 && (
        <>
          <p>
            {total - gaps.length} baris memiliki semua nilai. {pending.length}{" "}
            supplier belum dinilai.{" "}
            {comparable.length > 0 &&
              `Harga dan minimum pembelian tersedia untuk ${comparable.length} draf (${coffees.map((t) => `${comparable.filter(({ s }) => s.coffee_type === t).length} ${t}`).join(", ")}).`}
          </p>
          <div className="coverage">
            {criteria.map((c, i) => {
              const count = rows.filter((r) => r.values[i] !== "").length;
              return (
                <div key={c.criterion_id}>
                  <span>
                    {c.criterion_code} · {c.criterion_name}
                  </span>
                  <span className="track">
                    <i style={{ width: `${(100 * count) / total}%` }} />
                  </span>
                  <b>
                    {count} / {total}
                  </b>
                </div>
              );
            })}
          </div>
          {gaps.length > 0 && (
            <details>
              <summary>
                Lihat nilai yang kurang · {gaps.length} supplier
              </summary>
              <Table
                head={["Kode", "Supplier", "Jenis", "Belum valid"]}
                rows={gaps.map(({ s, missing }) => [
                  s.supplier_code,
                  s.supplier_name,
                  s.coffee_type,
                  missing.join(", "),
                ])}
              />
            </details>
          )}
          {incomplete && admin && (
            <Link href="/?tab=nilai" className="link">
              Lengkapi penilaian yang sudah ada →
            </Link>
          )}
        </>
      )}
      {admin && (pending.length > 0 || !total) && (
        <div className="intake no-print">
          <h3>Penilaian dan keputusan pemilik dalam satu CSV</h3>
          <p>
            Periksa nilai riset dan lengkapi kriteria aktif. Untuk keputusan
            asli pemilik, isi narasumber_name, manual_label dan rationale pada
            baris terkait. Biarkan ketiganya kosong jika belum ada keputusan.
          </p>
          <div className="line">
            <Export
              name="penilaian-ml"
              caption={
                pending.length
                  ? `Unduh ${pending.length} baris CSV`
                  : "Unduh templat ML"
              }
              rows={[
                [...csvHeader(criteria), ...ownerFields],
                ...pending.map(({ s, values }) => {
                  const [url, ...notes] = (s.notes ?? "")
                    .replace(/^\[Riset CSV\] /, "")
                    .split("\n");
                  return [
                    s.supplier_code,
                    s.supplier_name,
                    s.coffee_type,
                    s.address ?? "",
                    s.phone ?? "",
                    url || s.source_url || "",
                    ...values,
                    notes.join(" "),
                    "",
                    "",
                    "",
                  ];
                }),
              ]}
            />
            <Link className="primary" href="/?tab=supplier&impor=1#impor">
              Impor CSV →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
