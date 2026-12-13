"use client";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  Download,
  Printer,
  RotateCcw,
  Scale,
  Tag,
  Sprout,
  MapPin,
  PackageOpen,
  SlidersHorizontal,
} from "lucide-react";
import { Assessment, Config, Criterion, normalize, rank } from "../domain";

export function Button({
  children,
  confirm,
}: {
  children: ReactNode;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? "Memproses…" : children}
    </button>
  );
}
export function Export({
  rows,
  name,
  print = false,
  caption,
}: {
  rows: (string | number)[][];
  name: string;
  print?: boolean;
  caption?: string;
}) {
  function download() {
    const data = rows
      .map((row) =>
        row
          .map((value) => {
            const s = String(value);
            return (
              '"' +
              (/^[=+@\-\t\r]/.test(s) ? "'" : "") +
              s.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.download = name + ".csv";
    link.href = URL.createObjectURL(
      new Blob(["\ufeff", data], { type: "text/csv;charset=utf-8" }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <div className="line no-print">
      <button type="button" className="secondary" onClick={download}>
        <Download />
        {caption ??
          (print ? "CSV" : name === "templat" ? "Templat CSV" : "Unduh CSV")}
      </button>
      {print && (
        <button
          type="button"
          className="secondary"
          onClick={() => window.print()}
        >
          <Printer />
          Cetak / PDF
        </button>
      )}
    </div>
  );
}
export function Predict({ children }: { children: ReactNode }) {
  const [answer, setAnswer] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        setAnswer("Memproses…");
        try {
          const r = await fetch("/api/predict", { method: "POST", body });
          setAnswer((await r.json()).message);
        } catch {
          setAnswer("Periksa koneksi layanan.");
        }
      }}
    >
      {children}
      <button disabled={answer === "Memproses…"}>
        Prediksi kelayakan <ArrowRight />
      </button>
      {answer && (
        <p className="alert" role="status">
          {answer}
        </p>
      )}
    </form>
  );
}
const palette = [
  "#ffb670",
  "#90c4ad",
  "#b5a0e3",
  "#e78068",
  "#e9cd86",
  "#80bde8",
  "#e693b5",
];
const icons = [Tag, Sprout, MapPin, PackageOpen, Scale];
const pct = (n: number) =>
  n.toLocaleString("id-ID", { style: "percent", maximumFractionDigits: 2 });
export function Weights({
  criteria,
  config,
  items,
  research,
}: {
  criteria: Criterion[];
  config: Config;
  items: Assessment[];
  research: Assessment[];
}) {
  const source = criteria.map((c) => c.weight_value),
    acuan = normalize(source);
  const base =
    source.reduce((a, b) => a + b, 0) <= 1.000001
      ? source.map((v) => Number((v * 100).toFixed(4)))
      : source;
  const [weights, set] = useState(base),
    [focus, select] = useState(-1),
    [comparing, toggle] = useState(false);
  const shares = normalize(weights);
  const proposal: Record<string, number> = {
    C1: 30,
    C2: 35,
    C3: 15,
    C4: 10,
    C5: 10,
  };
  const canPropose =
    criteria.length === Object.keys(proposal).length &&
    criteria.every((c) => c.criterion_code in proposal);
  function change(i: number, n: number) {
    if (Number.isFinite(n) && n >= 0.0001 && n < 1000000)
      set(weights.map((w, j) => (j === i ? n : w)));
  }
  const preview = !items.length && research.length > 0;
  const fields = criteria
    .map((c, i) => ({ ...c, weight_value: weights[i] }))
    .filter((c) => !preview || ["C1", "C5"].includes(c.criterion_code));
  const trial = comparing
    ? rank(preview ? research : items, fields, config)
    : [];
  return (
    <>
      <div className="split">
        <section>
          <div className="line between">
            <h2>Bobot kriteria</h2>
            <button
              className="quiet"
              type="button"
              onClick={() => {
                set(base);
                toggle(false);
              }}
            >
              <RotateCcw />
              Atur ulang
            </button>
          </div>
          {criteria.map((c, i) => {
            const Icon = icons[i] ?? SlidersHorizontal;
            return (
              <div
                className="slider"
                key={c.criterion_id}
                onMouseEnter={() => select(i)}
                onMouseLeave={() => select(-1)}
                onFocus={() => select(i)}
                onBlur={() => select(-1)}
              >
                <span
                  className="stamp"
                  style={{
                    color: palette[i % palette.length],
                    background: palette[i % palette.length] + "16",
                  }}
                >
                  <Icon />
                </span>
                <label htmlFor={c.criterion_code}>
                  {c.criterion_name}
                  <small>
                    {c.criterion_code} · {c.criterion_type} · {pct(shares[i])}
                  </small>
                </label>
                <input
                  id={c.criterion_code}
                  type="range"
                  style={{ accentColor: palette[i % palette.length] }}
                  min={1}
                  step="1"
                  max={Math.max(100, ...base, ...weights)}
                  value={weights[i]}
                  onChange={(e) => change(i, e.target.valueAsNumber)}
                />
                <input
                  name={c.criterion_code}
                  type="number"
                  aria-label={`Bobot ${c.criterion_code}`}
                  required
                  step="0.0001"
                  min="0.0001"
                  max="999999.9999"
                  value={weights[i]}
                  onChange={(e) => change(i, e.target.valueAsNumber)}
                  onFocus={(e) => e.target.select()}
                />
              </div>
            );
          })}
          <div className="line between">
            {canPropose && (
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  set(criteria.map((c) => proposal[c.criterion_code]))
                }
              >
                Usulan tim
              </button>
            )}
            <button
              type="button"
              aria-expanded={comparing}
              onClick={() => toggle(!comparing)}
            >
              {comparing ? "Tutup perbandingan" : "Bandingkan"} <ArrowRight />
            </button>
          </div>
        </section>
        <section>
          <div className="line between">
            <h2>Komposisi</h2>
            <Export
              name="bobot"
              rows={[
                ["Kriteria", "Acuan", "Simulasi", "Normalisasi"],
                ...criteria.map((c, i) => [
                  c.criterion_code,
                  base[i],
                  weights[i],
                  shares[i],
                ]),
              ]}
            />
          </div>
          <div className="donut">
            <svg viewBox="0 0 220 220" aria-hidden="true">
              {shares.map((s, i) => {
                const gap = Math.min(s * 0.25, 0.006);
                return (
                  <circle
                    key={i}
                    cx="110"
                    cy="110"
                    r="88"
                    fill="none"
                    stroke={palette[i % palette.length]}
                    strokeWidth={focus === i ? 35 : 27}
                    pathLength={100}
                    strokeDasharray={`${(s - gap) * 100} 100`}
                    strokeDashoffset={
                      -(
                        shares.slice(0, i).reduce((a, b) => a + b, 0) +
                        gap / 2
                      ) * 100
                    }
                    onMouseEnter={() => select(i)}
                    onMouseLeave={() => select(-1)}
                  />
                );
              })}
            </svg>
            <strong>
              {focus < 0 ? "100%" : pct(shares[focus])}
              <small>
                {focus < 0 ? "Total bobot" : criteria[focus].criterion_code}
              </small>
            </strong>
          </div>
          {criteria.map((c, i) => (
            <div
              className="legend"
              key={i}
              onMouseEnter={() => select(i)}
              onMouseLeave={() => select(-1)}
            >
              <i style={{ background: palette[i % palette.length] }} />
              {c.criterion_name}
              <b>
                {comparing ? `${pct(acuan[i])} → ` : ""}
                {pct(shares[i])}
              </b>
            </div>
          ))}
        </section>
      </div>
      {comparing && (
        <section>
          <h2>
            Simulasi ·{" "}
            {preview
              ? `${research.length} penawaran riset`
              : `${items.length} penilaian lengkap`}
          </h2>
          <p>
            {preview
              ? "Harga (C1) dan minimum pembelian (C5) dinormalisasi ulang. Ubah kedua bobot untuk melihat pengaruhnya."
              : "Perbandingan menggunakan aturan label aktif. Hasil simulasi tidak disimpan."}
          </p>
          {trial.length > 0 && (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Jenis",
                      "Posisi",
                      "Supplier",
                      "S",
                      "V",
                      ...(preview ? [] : ["Keputusan"]),
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trial.map((r) => (
                    <tr key={r.assessment_id}>
                      <td>{r.coffee_type}</td>
                      <td>{r.rank_position}</td>
                      <td>{r.supplier_name}</td>
                      <td>{r.vector_s.toPrecision(6)}</td>
                      <td>{r.vector_v.toPrecision(6)}</td>
                      {!preview && <td>{r.eligibility_label}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <section>
        <h2>Simpan sebagai acuan baru</h2>
        <p>
          Usulan tim belum disahkan. Simpan hanya bobot yang disetujui pemilik.
          WP dihitung ulang otomatis untuk penilaian lengkap.
        </p>
        <div className="grid-fields">
          <label>
            Metode label
            <select name="method" defaultValue={config.labeling_method}>
              <option value="Quantile">Tiga kelompok peringkat</option>
              <option value="Threshold">Ambang V</option>
            </select>
          </label>
          <label>
            Ambang layak
            <input
              type="number"
              name="high"
              min="0"
              max="1"
              step="0.000001"
              defaultValue={config.threshold_layak ?? ""}
            />
          </label>
          <label>
            Ambang dipertimbangkan
            <input
              type="number"
              name="low"
              min="0"
              max="1"
              step="0.000001"
              defaultValue={config.threshold_dipertimbangkan ?? ""}
            />
          </label>
        </div>
        <details>
          <summary>Justifikasi narasumber</summary>
          {criteria.map((c) => (
            <label key={c.criterion_id}>
              {c.criterion_name}
              <input
                name={"reason" + c.criterion_id}
                defaultValue={
                  c.justification?.startsWith("[Isi")
                    ? ""
                    : (c.justification ?? "")
                }
              />
            </label>
          ))}
        </details>
        <Button confirm="Terapkan sebagai acuan dan nonaktifkan hasil WP serta model lama?">
          Simpan acuan
        </Button>
      </section>
    </>
  );
}
