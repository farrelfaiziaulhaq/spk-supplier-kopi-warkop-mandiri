export const labels = ["Layak", "Dipertimbangkan", "Tidak Layak"] as const;
export const coffees = ["Arabika", "Robusta"] as const;
export type Role = "Admin" | "Pimpinan" | "Penilai";
export type User = { user_id: number; full_name: string; role_name: Role };
export type Scale = {
  scale_id: number;
  criterion_id: number;
  scale_value: number;
  scale_label: string;
  scale_description: string | null;
};
export type Feature = {
  criterion_code: string;
  criterion_name: string;
  unit: string | null;
  input_mode: "Numeric" | "Scale";
  min_value: number;
  max_value: number | null;
  scales: Scale[];
};
export type Criterion = Feature & {
  criterion_id: number;
  criterion_type: "Benefit" | "Cost";
  weight_value: number;
  justification: string | null;
};
export type Supplier = {
  supplier_id: number;
  supplier_code: string;
  supplier_name: string;
  coffee_type: (typeof coffees)[number];
  address: string | null;
  phone: string | null;
  source_url: string | null;
  description: string | null;
};
export type Assessment = Supplier & {
  assessment_id: number;
  assessment_date: string;
  values: Record<string, number>;
};
export type Config = {
  config_id: number;
  labeling_method: "Threshold" | "Quantile";
  threshold_layak: number | null;
  threshold_dipertimbangkan: number | null;
};
export class Notice extends Error {}
export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Notice(message);
}
export function validValue(c: Feature, n: number) {
  check(
    Number.isFinite(n) &&
      n > 0 &&
      n >= c.min_value &&
      (!c.max_value || n <= c.max_value) &&
      (c.criterion_code !== "C3" || n >= 0.5),
    `${c.criterion_code}: nilai di luar rentang.`,
  );
  const scale = c.scales.find((s) => s.scale_value === n);
  if (c.input_mode === "Scale")
    check(scale, `${c.criterion_code}: skor tidak terdaftar.`);
  return scale;
}
export function completeFor(item: Assessment, criteria: Criterion[]) {
  try {
    for (const c of criteria) validValue(c, item.values[c.criterion_code]);
    return criteria.length > 0;
  } catch (error) {
    if (error instanceof Notice) return false;
    throw error;
  }
}
export function normalize(weights: number[]) {
  check(
    weights.length && weights.every((w) => Number.isFinite(w) && w > 0),
    "Semua bobot harus positif.",
  );
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => w / total);
}
export function rank(
  items: Assessment[],
  criteria: Criterion[],
  config: Config,
) {
  const weights = normalize(criteria.map((c) => c.weight_value));
  return coffees.flatMap((scope) => {
    const ordered = items
      .filter((s) => s.coffee_type === scope)
      .map((s) => {
        const vector_s = criteria.reduce((product, c, j) => {
          const x = s.values[c.criterion_code];
          validValue(c, x);
          return (
            product *
            Math.pow(x, c.criterion_type === "Cost" ? -weights[j] : weights[j])
          );
        }, 1);
        return { ...s, vector_s };
      })
      .sort((a, b) => b.vector_s - a.vector_s || a.supplier_id - b.supplier_id);
    const sum = ordered.reduce((n, r) => n + r.vector_s, 0);
    return ordered.map((s, i) => {
      const vector_v = s.vector_s / sum;
      const group =
        config.labeling_method === "Threshold"
          ? vector_v >= Number(config.threshold_layak)
            ? 0
            : vector_v >= Number(config.threshold_dipertimbangkan)
              ? 1
              : 2
          : Math.floor((i * 3) / ordered.length);
      return {
        ...s,
        vector_v,
        rank_position: i + 1,
        eligibility_label: labels[group],
      };
    });
  });
}
export function csvKey(c: Feature) {
  return c.criterion_code.toLowerCase();
}
export const metadata = [
  "supplier_code",
  "supplier_name",
  "coffee_type",
  "address",
  "phone",
  "source_url",
];
export const ownerFields = [
  "narasumber_name",
  "manual_label",
  "rationale",
] as const;
export function csvHeader(criteria: Feature[]) {
  return [...metadata, ...criteria.map(csvKey), "notes"];
}
