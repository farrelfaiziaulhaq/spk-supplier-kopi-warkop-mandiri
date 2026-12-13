import { submit } from "../actions";
import {
  coffees,
  Criterion,
  csvHeader,
  csvKey,
  Feature,
  Supplier,
} from "../domain";
import { Button, Export } from "./controls";
import type { ReactNode } from "react";
export type Context = { tab: string; version: number };
export function Action({
  op,
  ctx,
  children,
  id,
}: {
  op: string;
  ctx: Context;
  children: ReactNode;
  id?: number;
}) {
  return (
    <form action={submit}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="version" value={ctx.version} />
      <input type="hidden" name="tab" value={ctx.tab} />
      {id !== undefined && <input type="hidden" name="id" value={id} />}
      {children}
    </form>
  );
}
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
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
  ) : (
    <p className="empty">Belum ada data untuk ditampilkan.</p>
  );
}
export function Coffee({ value }: { value?: string }) {
  return (
    <label>
      Jenis kopi
      <select name="coffee_type" defaultValue={value ?? ""} required>
        <option value="" disabled>
          Pilih jenis
        </option>
        {coffees.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </label>
  );
}
export function Fields({ fields }: { fields: Feature[] }) {
  return (
    <div className="grid-fields">
      {fields.map((c) => (
        <label key={c.criterion_code}>
          {c.criterion_name} {c.unit && `(${c.unit})`}
          {c.input_mode === "Scale" ? (
            <select name={csvKey(c)} required defaultValue="">
              <option value="" disabled>
                {c.scales.length ? "Pilih skor" : "Skala belum tersedia"}
              </option>
              {c.scales.map((s) => (
                <option key={s.scale_value} value={s.scale_value}>
                  {s.scale_value} · {s.scale_label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              required
              step="0.0001"
              min={c.min_value}
              max={c.max_value ?? undefined}
              placeholder={`Min. ${c.min_value}`}
              name={csvKey(c)}
            />
          )}
        </label>
      ))}
    </div>
  );
}
function SupplierForm({ ctx, s }: { ctx: Context; s?: Supplier }) {
  return (
    <Action ctx={ctx} op="supplier" id={s?.supplier_id}>
      <div className="grid-fields">
        <label>
          Kode
          <input
            required
            name="supplier_code"
            maxLength={30}
            defaultValue={s?.supplier_code}
          />
        </label>
        <label>
          Nama supplier
          <input
            required
            name="supplier_name"
            maxLength={150}
            defaultValue={s?.supplier_name}
          />
        </label>
        <Coffee value={s?.coffee_type} />
        <label>
          Alamat
          <input name="address" defaultValue={s?.address ?? ""} />
        </label>
        <label>
          Telepon
          <input name="phone" maxLength={30} defaultValue={s?.phone ?? ""} />
        </label>
        <label>
          Sumber data
          <input
            name="source_url"
            maxLength={255}
            defaultValue={s?.source_url ?? ""}
          />
        </label>
        <label>
          Catatan
          <input name="description" defaultValue={s?.description ?? ""} />
        </label>
      </div>
      <Button>Simpan supplier</Button>
    </Action>
  );
}
export function Suppliers({
  ctx,
  criteria,
  items,
  filter,
  showImport,
}: {
  ctx: Context;
  criteria: Criterion[];
  items: Supplier[];
  filter: string;
  showImport: boolean;
}) {
  return (
    <>
      <section>
        <h2>Data penawaran</h2>
        <details>
          <summary>Tambah supplier</summary>
          <SupplierForm ctx={ctx} />
        </details>
        <details id="impor" open={showImport || !items.length}>
          <summary>Impor penawaran beserta penilaian</summary>
          <p>
            Isi satu baris per supplier dan jenis kopi. Gunakan titik desimal,
            skor sesuai skala, dan data nyata. Seluruh berkas dibatalkan jika
            ada baris yang tidak valid.
          </p>
          <Action ctx={ctx} op="csv">
            <div className="line">
              <input type="file" accept=".csv" name="csv" required />
              <Button>Impor CSV</Button>
              <Export name="templat" rows={[csvHeader(criteria)]} />
            </div>
          </Action>
          <p>
            {criteria
              .map((c) => `${csvKey(c)}: ${c.criterion_name}`)
              .join(" · ")}
          </p>
        </details>
      </section>
      <section>
        <div className="line between">
          <h2>Supplier ({items.length})</h2>
          <form method="get" className="line">
            <input type="hidden" name="tab" value="supplier" />
            <input
              name="filter"
              type="search"
              aria-label="Cari supplier"
              placeholder="Nama, kode atau jenis"
              defaultValue={filter}
            />
            <button>Cari</button>
          </form>
        </div>
        {items
          .filter((s) =>
            `${s.supplier_code} ${s.supplier_name} ${s.coffee_type}`
              .toLowerCase()
              .includes(filter.toLowerCase()),
          )
          .map((s) => (
            <details key={s.supplier_id}>
              <summary>
                {s.supplier_code} · {s.supplier_name} — {s.coffee_type}
              </summary>
              <SupplierForm ctx={ctx} s={s} />
              <Action ctx={ctx} op="remove" id={s.supplier_id}>
                <Button confirm="Hapus supplier tanpa penilaian ini?">
                  Hapus supplier
                </Button>
              </Action>
            </details>
          ))}
      </section>
    </>
  );
}
function CriterionForm({ ctx, c }: { ctx: Context; c?: Criterion }) {
  return (
    <Action op="criterion" id={c?.criterion_id} ctx={ctx}>
      <div className="grid-fields">
        {!c && (
          <>
            <label>
              Kode
              <input
                name="code"
                required
                pattern="[Cc][1-9][0-9]*"
                placeholder="C…"
              />
            </label>
            <label>
              Input
              <select name="mode">
                <option>Numeric</option>
                <option>Scale</option>
              </select>
            </label>
            <label>
              Bobot awal
              <input
                name="weight"
                type="number"
                step="0.0001"
                min="0.0001"
                required
              />
            </label>
          </>
        )}
        <label>
          Nama
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={c?.criterion_name}
          />
        </label>
        <label>
          Tipe
          <select name="type" defaultValue={c?.criterion_type}>
            <option>Cost</option>
            <option>Benefit</option>
          </select>
        </label>
        <label>
          Satuan
          <input name="unit" defaultValue={c?.unit ?? ""} />
        </label>
        <label>
          Minimum
          <input
            name="min"
            type="number"
            required
            min="0.0001"
            step="0.0001"
            defaultValue={c?.min_value}
          />
        </label>
        <label>
          Maksimum (opsional)
          <input
            name="max"
            type="number"
            min="0.0001"
            step="0.0001"
            defaultValue={c?.max_value ?? ""}
          />
        </label>
      </div>
      <Button>Simpan kriteria</Button>
    </Action>
  );
}
export function Criteria({
  ctx,
  criteria,
  inactive,
}: {
  ctx: Context;
  criteria: Criterion[];
  inactive: Criterion[];
}) {
  return (
    <section>
      <h2>{criteria.length} kriteria aktif</h2>
      <p>
        Cost: makin rendah makin baik. Benefit: makin tinggi makin baik. Setelah
        perubahan, lengkapi penilaian dan hitung ulang WP.
      </p>
      <details>
        <summary>Tambah kriteria</summary>
        <CriterionForm ctx={ctx} />
      </details>
      {criteria.map((c) => (
        <details key={c.criterion_id}>
          <summary>
            {c.criterion_code} · {c.criterion_name} — {c.criterion_type}
          </summary>
          <CriterionForm ctx={ctx} c={c} />
          {c.input_mode === "Scale" && (
            <>
              <h3>Skala penilaian</h3>
              {c.scales.map((s) => (
                <div className="line between" key={s.scale_id}>
                  <span>
                    {s.scale_value} · {s.scale_label}
                    <small>{s.scale_description}</small>
                  </span>
                  <Action op="deleteScale" ctx={ctx} id={s.scale_id}>
                    <Button confirm="Hapus skor ini?">Hapus</Button>
                  </Action>
                </div>
              ))}
              <Action ctx={ctx} op="scale" id={c.criterion_id}>
                <p>
                  Masukkan skor yang sama untuk mengganti label dan
                  deskripsinya.
                </p>
                <div className="grid-fields">
                  <label>
                    Skor
                    <input
                      name="score"
                      type="number"
                      step="0.01"
                      min={c.min_value}
                      max={c.max_value ?? undefined}
                      required
                    />
                  </label>
                  <label>
                    Label
                    <input name="label" required />
                  </label>
                  <label>
                    Deskripsi
                    <input name="details" />
                  </label>
                </div>
                <Button>Simpan skala</Button>
              </Action>
            </>
          )}
          <Action ctx={ctx} op="archive" id={c.criterion_id}>
            <Button confirm="Nonaktifkan kriteria ini? Riwayat dipertahankan.">
              Nonaktifkan
            </Button>
          </Action>
        </details>
      ))}
      {inactive.map((c) => (
        <Action key={c.criterion_id} op="restore" id={c.criterion_id} ctx={ctx}>
          <Button>
            Aktifkan {c.criterion_code} · {c.criterion_name}
          </Button>
        </Action>
      ))}
    </section>
  );
}
