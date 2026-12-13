import type { DB } from "./db";
import {
  normalize,
  rank,
  validValue,
  type Assessment,
  type Config,
  type Criterion,
} from "./domain";

type Draft = Assessment & { notes: string };

// Hanya biaya awal yang dapat dibandingkan setara pada katalog. Gunakan mesin
// WP yang sama, tanpa menyimpan label simulasi ke hasil atau data latih.
export async function researchDrafts(db: DB) {
  const drafts =
    await db.list<Draft>(`SELECT s.*,a.assessment_id,a.assessment_date,a.notes,
   (SELECT JSON_OBJECTAGG(c.criterion_code,d.numeric_value) FROM assessment_details d
     JOIN criteria c USING(criterion_id) WHERE d.assessment_id=a.assessment_id) AS \`values\`
   FROM suppliers s JOIN assessments a ON a.assessment_id=(SELECT MAX(assessment_id) FROM assessments
    WHERE supplier_id=s.supplier_id AND status='Draft' AND notes LIKE '[Riset CSV] %') ORDER BY s.supplier_id`);
  return drafts.map((d) => ({ ...d, values: d.values ?? {} }));
}
export async function researchData(
  db: DB,
  criteria: Criterion[],
  config: Config,
) {
  const drafts = await researchDrafts(db);
  const costs = criteria.filter(
    (c) =>
      ["C1", "C5"].includes(c.criterion_code) &&
      c.criterion_type === "Cost" &&
      c.input_mode === "Numeric",
  );
  const eligible = drafts.filter(
    (row) =>
      costs.length === 2 &&
      costs.every((c) => {
        try {
          validValue(c, row.values?.[c.criterion_code]);
          return true;
        } catch {
          return false;
        }
      }),
  );
  const weights =
    costs.length === 2 ? normalize(costs.map((c) => c.weight_value)) : [];
  const simulation = eligible.length ? rank(eligible, costs, config) : [];
  const byID = new Map(simulation.map((s) => [s.assessment_id, s]));
  const rows = drafts.map((d) => {
    const item = byID.get(d.assessment_id);
    const [url, ...notes] = d.notes.slice("[Riset CSV] ".length).split("\n");
    return {
      code: d.supplier_code,
      name: d.supplier_name,
      type: d.coffee_type,
      price: item?.values.C1 ?? null,
      minimum: item?.values.C5 ?? null,
      position: item?.rank_position ?? null,
      vectorS: item?.vector_s ?? null,
      score: item?.vector_v ?? null,
      notes: notes.join(" "),
      url: /^https?:\/\//i.test(url) ? url : null,
    };
  });
  return {
    rows,
    drafts,
    eligible,
    costs,
    weights: weights
      .map(
        (w, j) =>
          `${costs[j].criterion_code} ${(w * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`,
      )
      .join(" · "),
  };
}
