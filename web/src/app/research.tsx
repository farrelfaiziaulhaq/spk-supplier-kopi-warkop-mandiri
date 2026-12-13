"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { coffees } from "../domain";
import type { researchData } from "../research";
import { Export } from "./controls";
import { Table } from "./forms";

type Report = Pick<
  Awaited<ReturnType<typeof researchData>>,
  "rows" | "weights"
>;
const rupiah = (n: number) =>
  "Rp" + n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
export function Research({
  rows,
  weights,
  admin,
}: Report & { admin: boolean }) {
  const [active, setActive] = useState<string>(coffees[0]);
  const [query, setQuery] = useState("");
  const ranked = rows
    .filter((r) => r.position !== null)
    .sort((a, b) => a.position! - b.position!);
  const gaps = rows.filter((r) => r.position === null);
  const groups = coffees.map((type) => ({
    type,
    items: ranked.filter((r) => r.type === type),
  }));
  const selected = groups.find((group) => group.type === active)?.items ?? gaps;
  const visible = selected.filter((r) =>
    `${r.code} ${r.name}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const upload = admin && (
    <Link className="link" href="/?tab=supplier&impor=1#impor">
      Impor CSV <ArrowUpRight />
    </Link>
  );
  if (!rows.length)
    return (
      <section>
        <h2>Bandingkan harga dan minimum pembelian</h2>
        <p>
          Unggah CSV dengan kolom mode berisi riset, harga per kg (C1) dan
          minimum pembelian (C5). Hasil langsung dikelompokkan menurut jenis
          kopi.
        </p>
        {upload}
      </section>
    );
  const head = [
    "Jenis",
    "Urutan",
    "Kode",
    "Supplier",
    "Rp/kg",
    "MOQ (kg)",
    "Biaya minimum (Rp)",
    "V simulasi",
    "Catatan",
    "Sumber",
  ];
  return (
    <div className="market">
      <div className="between">
        <h2>
          {ranked.length} dari {rows.length} penawaran bisa dibandingkan
        </h2>
        {upload}
      </div>
      <p>
        {weights
          ? `Simulasi WP dua kriteria · ${weights}. Urutan dihitung per jenis kopi. Biaya minimum belum termasuk ongkir.`
          : "Aktifkan harga (C1) dan minimum pembelian (C5) sebagai biaya numerik untuk membandingkan penawaran."}{" "}
        Hasil riset tidak menentukan kelayakan.
      </p>
      <div className="market-leaders">
        {groups.map(({ type, items }) => {
          const best = items[0];
          return (
            <button
              key={type}
              className="quiet"
              aria-pressed={active === type}
              onClick={() => {
                setActive(type);
                setQuery("");
              }}
            >
              <span>
                {type} · {items.length} penawaran
              </span>
              <strong>{best ? best.name : "Belum ada data"}</strong>
              {best && (
                <span>
                  {rupiah(best.price!)} / kg · min. {best.minimum} kg
                </span>
              )}
            </button>
          );
        })}
      </div>
      <section>
        <div className="between">
          <div
            className="coffee-tabs"
            role="group"
            aria-label="Tampilkan hasil"
          >
            {[...coffees, "Perlu dicek"].map((t) => (
              <button
                className="quiet"
                key={t}
                aria-pressed={t === active}
                onClick={() => {
                  setActive(t);
                  setQuery("");
                }}
              >
                {t === "Perlu dicek" ? `${t} (${gaps.length})` : t}
              </button>
            ))}
          </div>
          <input
            type="search"
            aria-label="Cari penawaran"
            placeholder="Cari nama atau kode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="market-data" key={active}>
          <Table
            head={
              active === "Perlu dicek"
                ? ["Kode", "Supplier", "Jenis", "Catatan riset"]
                : [
                    "No.",
                    "Supplier",
                    "Harga/kg",
                    "Minimum",
                    "Biaya minimum",
                    "V simulasi",
                  ]
            }
            rows={visible.map((r) => {
              const name = r.url ? (
                <a
                  href={r.url}
                  className="link"
                  target="_blank"
                  rel="noreferrer"
                >
                  {r.name}
                  <ArrowUpRight />
                </a>
              ) : (
                r.name
              );
              if (r.position === null)
                return [
                  r.code,
                  name,
                  r.type,
                  r.notes || "Cek kembali C1 dan C5.",
                ];
              return [
                r.position,
                <div key={r.code}>
                  {name}
                  <small>{r.code}</small>
                </div>,
                rupiah(r.price!),
                `${r.minimum} kg`,
                rupiah(r.minimum! * r.price!),
                r.score!.toFixed(5),
              ];
            })}
          />
        </div>
        <div className="between">
          <p>
            {visible.length} dari {selected.length} baris · {active}
          </p>
          <Export
            name="simulasi-riset-harga"
            rows={[
              head,
              ...[...ranked, ...gaps].map((r) => [
                r.type,
                r.position ?? "Perlu dicek",
                r.code,
                r.name,
                r.price ?? "",
                r.minimum ?? "",
                r.position ? r.price! * r.minimum! : "",
                r.score ?? "",
                r.notes,
                r.url ?? "",
              ]),
            ]}
          />
        </div>
      </section>
    </div>
  );
}
