"use client";
import { useState, useSyncExternalStore } from "react";
import { Printer } from "lucide-react";
import { personal } from "../individual";
import {
  Assessment,
  coffees,
  Config,
  Criterion,
  rank,
  validValue,
  labels,
} from "../domain";
import { submit } from "../actions";
import { Button, Export } from "./controls";

export type Run = {
  experiment_id: number;
  algorithm_name: string;
  random_state: number;
  train_ratio: number;
  dataset_size: number;
  accuracy: number;
  f1_score: number;
  confusion_matrix: number[][];
  executed_at: string;
};
type Props = {
  items: Assessment[];
  config: Config;
  criteria: Criterion[];
  runs: Run[];
};
const sessionKey = "wm.individual";
function subscribe() {
  return () => {};
}
export function Individual(props: Props) {
  const initial = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(sessionKey) ?? "",
    () => "",
  );
  const [typed, edit] = useState<string | null>(null);
  const nim = typed ?? initial;
  return (
    <>
      <section className="no-print">
        <h2>Parameter dari NIM</h2>
        <p>
          Gunakan NIM lengkap atau empat digit terakhir, termasuk nol di depan.
          Draf tiap NIM tersimpan di browser ini.
        </p>
        <div className="line">
          <input
            value={nim}
            onChange={(e) => {
              const value = e.target.value.trim();
              edit(value);
              sessionStorage.setItem(sessionKey, value);
            }}
            placeholder="Masukkan NIM"
            inputMode="numeric"
            maxLength={20}
            aria-label="NIM"
          />
          {["0262", "0176", "0048"].map((suffix, i) => (
            <button
              className="secondary"
              key={suffix}
              onClick={() => {
                edit(suffix);
                sessionStorage.setItem(sessionKey, suffix);
              }}
            >
              Anggota {i + 1} · {suffix}
            </button>
          ))}
        </div>
      </section>
      {/^\d{4,20}$/.test(nim) ? (
        <Profile key={nim.slice(-4)} {...props} nim={nim} />
      ) : nim ? (
        <p className="alert error">Masukkan minimal empat digit angka.</p>
      ) : null}
    </>
  );
}

function Profile({
  nim,
  criteria,
  config,
  items,
  runs,
}: Props & { nim: string }) {
  const { weights, seed, split, suffix, module } = personal(nim);
  const storage = `wm.draft.${suffix}`;
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    JSON.parse(localStorage.getItem(storage) ?? "{}"),
  );
  function save(name: string, value: string) {
    const updated = { ...draft, [name]: value };
    setDraft(updated);
    localStorage.setItem(storage, JSON.stringify(updated));
  }
  const group = draft.group ?? "Arabika";
  const fields = weights.flatMap((w, i) => {
    const c = criteria.find((c) => c.criterion_code === `C${i + 1}`);
    return c ? [{ ...c, weight_value: w }] : [];
  });
  const available = items.filter(
    (row) =>
      row.coffee_type === group &&
      fields.every((c) => {
        try {
          validValue(c, row.values[c.criterion_code]);
          return true;
        } catch {
          return false;
        }
      }),
  );
  const key = `${group}.${config.config_id}`;
  const selected = available.filter(
    (row) => draft[key + "." + row.assessment_id] === "1",
  );
  const results =
    fields.length === weights.length && selected.length === 3
      ? rank(selected, fields, config)
      : [];
  const columns = [
    "Kode",
    "Supplier",
    ...fields.map((c) => c.criterion_code),
    "S",
    "V",
    "Peringkat",
  ];
  const rows = results.map((s) => [
    s.supplier_code,
    s.supplier_name,
    ...fields.map((c) => s.values[c.criterion_code]),
    s.vector_s,
    s.vector_v,
    s.rank_position,
  ]);
  const matches = runs.filter(
    (r) => r.random_state === seed && Math.round(r.train_ratio * 100) === split,
  );
  const duplicate = draft.u1?.trim() && draft.u1.trim() === draft.u2?.trim();
  return (
    <>
      <section>
        <div className="line between">
          <h2>
            {nim.length === 4 ? "Akhiran NIM" : "NIM"} {nim} ·{" "}
            {module || "Modul individu"}
          </h2>
          <button className="secondary" onClick={() => window.print()}>
            <Printer />
            Cetak lampiran / PDF
          </button>
        </div>
        <div className="grid-fields stats">
          <div>
            <small>Bobot WP · C1–C5</small>
            <b>({weights.join(", ")})</b>
          </div>
          <div>
            <small>Random state</small>
            <b>{seed}</b>
          </div>
          <div>
            <small>Rasio latih : uji</small>
            <b>
              {split}:{100 - split}
            </b>
          </div>
        </div>
      </section>
      <section>
        <h2>1. Cek hasil WP · {group}</h2>
        <p>
          Gunakan tiga alternatif nyata dari jenis kopi yang sama. Lampirkan
          foto hitungan tangan bertanggal dan jelaskan sendiri jika ada selisih.
          Kriteria tambahan kelompok tidak diberi bobot NIM.
        </p>
        <div className="no-print">
          <div className="line">
            {coffees.map((t) => (
              <button
                key={t}
                type="button"
                className={group === t ? "" : "secondary"}
                onClick={() => save("group", t)}
              >
                {t}
              </button>
            ))}
            {selected.length} / 3 dipilih
          </div>
          {fields.length !== weights.length ? (
            <p className="alert error">
              Aktifkan kembali kriteria C1–C5 untuk pengujian individual.
            </p>
          ) : available.length < 3 ? (
            <p className="empty">
              Belum ada tiga penilaian lengkap untuk {group}.
            </p>
          ) : (
            available.map((r) => {
              const checked = selected.includes(r);
              return (
                <label className="line" key={r.assessment_id}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && selected.length >= 3}
                    onChange={(e) =>
                      save(
                        key + "." + r.assessment_id,
                        e.target.checked ? "1" : "0",
                      )
                    }
                  />
                  {r.supplier_code} · {r.supplier_name}
                </label>
              );
            })
          )}
        </div>
        {rows.length ? (
          <>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Export name={`wp-${suffix}`} rows={[columns, ...rows]} />
          </>
        ) : (
          <p>Hasil aplikasi menunggu pilihan tiga penawaran.</p>
        )}
      </section>
      <section>
        <h2>2. Eksperimen ML · konfigurasi #{config.config_id}</h2>
        <p>
          ML menggunakan label WP kelompok pada dataset gabungan. Parameter NIM
          diterapkan pada pembagian data dan kedua algoritma. Hasil berikut
          cocok dengan seed, rasio, dan konfigurasi ini.
        </p>
        <form action={submit}>
          <input type="hidden" name="op" value="individual" />
          <input type="hidden" name="tab" value="individu" />
          <input type="hidden" name="suffix" value={suffix} />
          <input type="hidden" name="version" value={config.config_id} />
          <Button>
            Latih dua model · {seed} · {split}:{100 - split}
          </Button>
        </form>
        {!matches.length && <p>Belum ada eksperimen yang cocok.</p>}
        {matches.map((m) => (
          <div key={m.experiment_id}>
            <h3>
              #{m.experiment_id} · {m.algorithm_name} · {m.dataset_size} data
            </h3>
            <p>
              {m.executed_at} · Akurasi {(m.accuracy * 100).toFixed(2)}% · F1
              makro {(m.f1_score * 100).toFixed(2)}%
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Aktual / Prediksi</th>
                    {labels.map((l) => (
                      <th key={l}>{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {m.confusion_matrix.map((row, i) => (
                    <tr key={i}>
                      <td>{labels[i]}</td>
                      {row.map((n, j) => (
                        <td key={j}>{n}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
      <section>
        <h2>3. Kontribusi dan dua pengujian UAT</h2>
        <p>
          Catat commit atas nama sendiri dan dua skenario berbeda yang kamu
          tulis dan jalankan. Simpan PDF untuk lampiran terpisah.
        </p>
        {[
          ["git", "Fitur dan tautan commit"],
          ["u1", "UAT 1 · skenario, langkah dan harapan"],
          ["r1", "UAT 1 · hasil aktual dan bukti"],
          ["u2", "UAT 2 · skenario, langkah dan harapan"],
          ["r2", "UAT 2 · hasil aktual dan bukti"],
        ].map(([id, label]) => (
          <label key={id}>
            {label}
            <textarea
              className="no-print"
              value={draft[id] ?? ""}
              onChange={(e) => save(id, e.target.value)}
            />
            <span className="print-only">{draft[id] || "Belum diisi"}</span>
          </label>
        ))}
        {duplicate && (
          <p className="alert error">Kedua skenario harus berbeda.</p>
        )}
      </section>
    </>
  );
}
