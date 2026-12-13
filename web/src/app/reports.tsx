import Link from "next/link";
import { db, ml, latest } from "../db";
import { researchData } from "../research";
import { Training } from "./training";
import { ModelInputs } from "./model-inputs";
import {
  coffees,
  Config,
  Criterion,
  labels,
  normalize,
  completeFor,
} from "../domain";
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
  config,
}: {
  ctx: Context;
  criteria: Criterion[];
  config: Config;
}) {
  const method = config.labeling_method;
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
  if (!data.length) {
    const [research, assessments] = await Promise.all([
      researchData(db, criteria, config),
      latest(db),
    ]);
    const canSave =
      assessments.length > 0 &&
      assessments.every((a) => completeFor(a, criteria));
    const groups = coffees
      .map((type) => ({
        type,
        items: research.rows
          .filter((r) => r.type === type && r.position !== null)
          .sort((a, b) => a.position! - b.position!),
      }))
      .filter((g) => g.items.length);
    const ranked = groups.flatMap((g) => g.items);
    const rp = (n: number) => "Rp" + n.toLocaleString("id-ID");
    return (
      <>
        {canSave && (
          <section>
            <h2>Penilaian lengkap · {assessments.length} supplier</h2>
            <Action op="wp" ctx={ctx}>
              <Button>Hitung peringkat</Button>
            </Action>
          </section>
        )}
        {!!ranked.length && (
          <div className="research-wp">
            <div className="between">
              <h2>
                WP harga · {ranked.length} dari {research.rows.length} penawaran
              </h2>
              <Export
                name="peringkat-riset"
                print
                rows={[
                  [
                    "Jenis",
                    "Peringkat",
                    "Kode",
                    "Supplier",
                    "Rp/kg",
                    "Minimum kg",
                    "Vektor S",
                    "Vektor V",
                    "Bobot riset",
                    "Sumber",
                  ],
                  ...ranked.map((r) => [
                    r.type,
                    r.position!,
                    r.code,
                    r.name,
                    r.price!,
                    r.minimum!,
                    r.vectorS!,
                    r.score!,
                    research.weights,
                    r.url ?? "",
                  ]),
                ]}
              />
            </div>
            <p>
              {research.weights} · Harga per kg dan minimum pembelian. Peringkat
              riset ini belum menentukan kelayakan supplier.
            </p>
            <div className="market-leaders">
              {groups.map(({ type, items }) => (
                <a key={type} className="quiet" href={`#${type}`}>
                  <span>
                    #{1} {type} · {items.length} penawaran
                  </span>
                  <strong>{items[0].name}</strong>
                  <span>
                    {rp(items[0].price!)} / kg · min. {items[0].minimum} kg
                  </span>
                </a>
              ))}
            </div>
            <div className="line no-print">
              <Link className="link" href="/?tab=riset">
                Riset harga · {research.rows.length - ranked.length} perlu dicek
                →
              </Link>
              <Link className="link" href="/?tab=ml">
                Kelengkapan data ML →
              </Link>
            </div>
            {groups.map(({ type, items }) => (
              <section id={type} key={type} className="market-data">
                <h2>
                  {type} · {items.length}
                </h2>
                <Table
                  head={[
                    "No.",
                    "Supplier",
                    "Harga/kg",
                    "Minimum",
                    "Vektor S",
                    "Vektor V",
                  ]}
                  rows={items.map((r) => [
                    r.position,
                    <div key={r.code}>
                      {r.name}
                      <small>{r.code}</small>
                    </div>,
                    rp(r.price!),
                    `${r.minimum} kg`,
                    r.vectorS!.toPrecision(6),
                    r.score!.toFixed(6),
                  ])}
                />
              </section>
            ))}
          </div>
        )}
        {!canSave && (
          <section className="no-print">
            <h2>Kelayakan · {method}</h2>
            <p>{info}</p>
            <p>
              {assessments.length
                ? "Periksa nilai kriteria aktif pada penilaian terbaru."
                : "Setelah penilaian lengkap tersedia, aplikasi menghitung peringkat kelayakan secara otomatis."}
            </p>
            <Link className="link" href="/?tab=ml">
              Lihat rincian penilaian →
            </Link>
          </section>
        )}
      </>
    );
  }
  return (
    <>
      <section className="official-wp">
        <h2>Weighted Product · {method}</h2>
        <p>{info}</p>
        <div className="line no-print">
          <Link className="link" href="/?tab=ml">
            Model ML →
          </Link>
          <Link className="link" href="/?tab=riset">
            Lihat riset harga →
          </Link>
        </div>
        <p>Hasil ini mengikuti konfigurasi dan penilaian terbaru.</p>
        <Export
          name="peringkat"
          rows={[
            [...head, "Bobot", "Metode"],
            ...rows.map((row) => [...row, info, method]),
          ]}
          print
        />
      </section>
      {coffees
        .filter((t) => rows.some((row) => row[0] === t))
        .map((t) => (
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
  feature_columns: string[];
  precision_score: number;
  recall_score: number;
  expert_agreement_rate: number | null;
  expert_comparison_json:
    { assessment_id: number; actual: string; predicted: string }[] | null;
  confusion_matrix: number[][];
  per_class_metrics: Record<string, Score>;
};
const fmt = (value: number | null) =>
  value === null ? "Belum dievaluasi" : `${(value * 100).toFixed(2)}%`;
type Plan = {
  config_id: number;
  expert: number;
  columns: string[];
  classes: Record<string, number>;
  algorithms: Record<string, string>;
};
export async function Models({
  ctx,
  admin,
  criteria,
}: {
  ctx: Context;
  admin: boolean;
  criteria: Criterion[];
}) {
  const plan: Plan | null = await ml("readiness").catch(() => null);
  const current = plan?.config_id === ctx.version ? plan : null;
  const total = Object.values(current?.classes ?? {}).reduce(
    (a, b) => a + b,
    0,
  );
  const ready =
    !!current &&
    total >= 60 &&
    current.expert >= 10 &&
    Object.keys(current.classes).length > 1;
  const training = current && (
    <Training
      admin={admin}
      ready={ready}
      total={total}
      algorithms={current.algorithms}
    />
  );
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
    "Presisi makro",
    "Recall makro",
    "F1 makro",
    "Kesesuaian",
    "Fitur",
  ];
  const rows = models.map((m) => [
    m.config_id,
    m.algorithm_name,
    m.train_ratio * 100,
    m.random_state,
    m.dataset_size,
    fmt(m.accuracy),
    fmt(m.precision_score),
    fmt(m.recall_score),
    fmt(m.f1_score),
    fmt(m.expert_agreement_rate),
    m.feature_columns.join(" · "),
  ]);
  return (
    <>
      <section className="model-intro no-print">
        <div className="between">
          <h2>Model kelayakan supplier</h2>
          {current && <span className="live">Layanan ML terhubung</span>}
        </div>
        {!current ? (
          <p className="alert error" role="alert">
            {plan
              ? "Konfigurasi telah berubah."
              : "Layanan ML belum merespons."}{" "}
            Muat ulang halaman.
          </p>
        ) : (
          <>
            <p>Fitur: {current.columns.join(" · ")}.</p>
            {admin && ready ? (
              <Action op="train" ctx={ctx}>
                {training}
              </Action>
            ) : (
              training
            )}
            <div className="line">
              <Link className="link" href="/?tab=wp">
                {total} / 60 hasil WP →
              </Link>
              <Link className="link" href="/?tab=validasi">
                {current.expert} / 10 keputusan pemilik →
              </Link>
            </div>
            {total > 0 && (
              <small>
                {labels
                  .map((l) => `${l}: ${current.classes[l] ?? 0}`)
                  .join(" · ")}
              </small>
            )}
            {!ready && (
              <p>
                {total < 60
                  ? "Lengkapi penilaian dan hitung WP untuk membuka pelatihan."
                  : current.expert < 10
                    ? "Catat keputusan pemilik untuk penilaian yang diperingkat."
                    : "Hasil WP hanya satu kelas. Periksa ambang label."}
              </p>
            )}
          </>
        )}
        {ready && models.some((m) => m.config_id === ctx.version) && (
          <Action op="evaluate" ctx={ctx}>
            <Button>Evaluasi ulang keputusan pemilik</Button>
          </Action>
        )}
      </section>
      {!ready && <ModelInputs criteria={criteria} admin={admin} />}
      {rows.length > 0 && (
        <section>
          <div className="line between">
            <h2>Riwayat eksperimen</h2>
            <Export name="evaluasi" rows={[head, ...rows]} print />
          </div>
          <Table head={head} rows={rows} />
        </section>
      )}
      {models.map((m) => (
        <section key={m.model_id}>
          <h2>
            #{m.model_id} · {m.algorithm_name} {m.is_active ? "· Aktif" : ""}
          </h2>
          <p>
            Konfigurasi {m.config_id} · Latih {m.train_ratio * 100}% · Seed{" "}
            {m.random_state} · Akurasi {fmt(m.accuracy)} · F1 makro{" "}
            {fmt(m.f1_score)}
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
          ready &&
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
      {ready && <ModelInputs criteria={criteria} admin={admin} />}
    </>
  );
}
