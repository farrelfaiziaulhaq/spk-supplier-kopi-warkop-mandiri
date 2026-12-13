import { db } from "../db";
import { coffees, Criterion, labels, normalize } from "../domain";
import { Action, Context, Table } from "./forms";
import { Button, Export } from "./controls";

type Result = {
  supplier_code: string;
  supplier_name: string;
  coffee_type_scope: string;
  rank_position: number;
  vector_s: number;
  vector_v: number;
  eligibility_label: string;
  calculated_at: string;
};
export async function Ranking({
  ctx,
  criteria,
  method,
}: {
  ctx: Context;
  criteria: Criterion[];
  method: string;
}) {
  const data = await db.list<Result>(
    "SELECT s.supplier_code,s.supplier_name,w.* FROM wp_results w JOIN assessments a USING(assessment_id) JOIN suppliers s USING(supplier_id) WHERE w.config_id=? ORDER BY w.coffee_type_scope,w.rank_position",
    [ctx.version],
  );
  const head = [
    "Jenis",
    "Peringkat",
    "Kode",
    "Supplier",
    "Vektor S",
    "Vektor V",
    "Kelayakan",
    "Waktu",
  ];
  const rows = data.map((r) => [
    r.coffee_type_scope,
    r.rank_position,
    r.supplier_code,
    r.supplier_name,
    r.vector_s,
    r.vector_v,
    r.eligibility_label,
    r.calculated_at,
  ]);
  const weights = normalize(criteria.map((c) => c.weight_value));
  const info = criteria
    .map((c, i) => `${c.criterion_code} ${(weights[i] * 100).toFixed(2)}%`)
    .join(" · ");
  return (
    <>
      <section>
        <h2>Weighted Product · {method}</h2>
        <p>{info}</p>
        <p>
          {data.length
            ? "Hasil ini mengikuti konfigurasi dan penilaian terbaru."
            : "Setiap supplier dihitung dari penilaian terakhir. Peringkat dan label dipisah per jenis kopi."}
        </p>
        {data.length ? (
          <Export
            name="peringkat"
            rows={[
              [...head, "Bobot", "Metode"],
              ...rows.map((row) => [...row, info, method]),
            ]}
            print
          />
        ) : (
          <Action op="wp" ctx={ctx}>
            <Button>Hitung peringkat</Button>
          </Action>
        )}
      </section>
      {coffees.map((t) => (
        <section key={t}>
          <h2>{t}</h2>
          <Table head={head} rows={rows.filter((row) => row[0] === t)} />
        </section>
      ))}
    </>
  );
}
type Score = {
  precision: number;
  recall: number;
  "f1-score": number;
  support: number;
};
type Model = {
  config_id: number;
  algorithm_name: string;
  model_id: number;
  is_active: number;
  random_state: number;
  train_ratio: number;
  accuracy: number;
  f1_score: number;
  dataset_size: number;
  expert_agreement_rate: number | null;
  expert_comparison_json:
    { assessment_id: number; actual: string; predicted: string }[] | null;
  confusion_matrix: number[][];
  per_class_metrics: Record<string, Score>;
};
const fmt = (value: number | null) =>
  value === null ? "Belum dievaluasi" : `${(value * 100).toFixed(2)}%`;
export async function Models({ ctx, admin }: { ctx: Context; admin: boolean }) {
  const models = await db.list<Model>(
    "SELECT e.*,m.model_id,m.is_active FROM ml_experiments e JOIN ml_models m USING(experiment_id) ORDER BY e.config_id DESC,e.f1_score DESC",
  );
  const head = [
    "Konfig.",
    "Model",
    "Latih (%)",
    "Seed",
    "Data",
    "Akurasi",
    "F1 makro",
    "Kesesuaian",
  ];
  const rows = models.map((m) => [
    m.config_id,
    m.algorithm_name,
    m.train_ratio * 100,
    m.random_state,
    m.dataset_size,
    fmt(m.accuracy),
    fmt(m.f1_score),
    fmt(m.expert_agreement_rate),
  ]);
  return (
    <>
      <section className="no-print">
        <h2>Evaluasi model</h2>
        <p>
          Minimal 60 hasil WP dan 10 keputusan pemilik untuk penilaian yang
          sama. Latih kedua algoritma pada masing-masing rasio. Hasil diurutkan
          berdasarkan F1 makro per konfigurasi.
        </p>
        {admin && (
          <Action op="train" ctx={ctx}>
            <div className="grid-fields">
              <label>
                Rasio latih : uji
                <select name="split">
                  <option value="70">70 : 30</option>
                  <option value="80">80 : 20</option>
                </select>
              </label>
              <label>
                Random state
                <input
                  type="number"
                  min="0"
                  max="4294967295"
                  step="1"
                  required
                  defaultValue="176"
                  name="seed"
                />
              </label>
            </div>
            <Button>Latih Decision Tree dan BPNN</Button>
          </Action>
        )}
        {models.some((m) => m.config_id === ctx.version) && (
          <Action op="evaluate" ctx={ctx}>
            <Button>Evaluasi ulang keputusan pemilik</Button>
          </Action>
        )}
      </section>
      <section>
        <div className="line between">
          <h2>Riwayat eksperimen</h2>
          {!!rows.length && (
            <Export name="evaluasi" rows={[head, ...rows]} print />
          )}
        </div>
        <Table head={head} rows={rows} />
      </section>
      {models.map((m) => (
        <section key={m.model_id}>
          <h2>
            #{m.model_id} · {m.algorithm_name} {m.is_active ? "· Aktif" : ""}
          </h2>
          <p>
            Konfigurasi {m.config_id} · Latih {m.train_ratio * 100}% · Seed{" "}
            {m.random_state}
          </p>
          <Table
            head={["Kelas", "Presisi", "Recall", "F1", "Jumlah"]}
            rows={[...labels, "macro avg", "weighted avg"].map((l) => {
              const s = m.per_class_metrics[l];
              return [
                l,
                fmt(s.precision),
                fmt(s.recall),
                fmt(s["f1-score"]),
                s.support,
              ];
            })}
          />
          <h3>Confusion matrix</h3>
          <Table
            head={["Aktual ↓ / Prediksi →", ...labels]}
            rows={m.confusion_matrix.map((row, i) => [labels[i], ...row])}
          />
          <h3>Kesesuaian pemilik · {fmt(m.expert_agreement_rate)}</h3>
          <p>
            Keputusan pemilik adalah pembanding tambahan. Sebagian penawaran
            dapat termasuk data latih.
          </p>
          <Table
            head={["ID penilaian", "Keputusan pemilik", "Prediksi"]}
            rows={(m.expert_comparison_json ?? []).map((e) => [
              e.assessment_id,
              e.actual,
              e.predicted,
            ])}
          />
          {admin &&
          m.config_id === ctx.version &&
          !m.is_active &&
          m.expert_agreement_rate !== null ? (
            <Action ctx={ctx} op="activate" id={m.model_id}>
              <Button confirm="Pakai model ini untuk prediksi publik?">
                Aktifkan model
              </Button>
            </Action>
          ) : null}
        </section>
      ))}
    </>
  );
}
