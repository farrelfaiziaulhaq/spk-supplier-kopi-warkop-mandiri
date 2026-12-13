"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { Table } from "./forms";

type Item = {
  code: string;
  name: string;
  price: number;
  minimum: number;
  position: number;
  s: number;
  v: number;
};
type Segment = { type: string; items: Item[] };
export function RankingList({ groups }: { groups: Segment[] }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const results = groups.map(({ type, items }) => ({
    type,
    maximum: items[0].v,
    items: items.filter((r) =>
      `${r.code} ${r.name} ${type}`.toLowerCase().includes(term),
    ),
  }));
  const count = results.reduce((sum, g) => sum + g.items.length, 0);
  return (
    <>
      <div className="rank-controls no-print">
        <label>
          <Search aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari peringkat"
            placeholder="Cari supplier, kode, atau jenis"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {query && (
          <button type="button" className="quiet" onClick={() => setQuery("")}>
            <X /> Reset
          </button>
        )}
        <small aria-live="polite">
          {term
            ? `${count} hasil · peringkat asli dipertahankan. CSV memuat semua baris.`
            : "Panjang batang menunjukkan skor V relatif terhadap peringkat pertama per jenis."}
        </small>
      </div>
      {results.map(({ type, items, maximum }) => (
        <section id={type} key={type} className="market-data">
          <h2>
            {type} · {items.length}
          </h2>
          {!items.length ? (
            <p>Tidak ada yang cocok untuk {type}.</p>
          ) : (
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
                <span key="rank" data-top={r.position <= 3} className="rank-no">
                  {r.position}
                </span>,
                <div key={r.code}>
                  {r.name}
                  <small>{r.code}</small>
                </div>,
                "Rp" + r.price.toLocaleString("id-ID"),
                `${r.minimum.toLocaleString("id-ID", { maximumFractionDigits: 4 })} kg`,
                r.s.toPrecision(6),
                <span key="value" className="rank-value">
                  {r.v.toFixed(6)}
                  <i
                    aria-hidden="true"
                    style={{ width: `${(100 * r.v) / maximum}%` }}
                  />
                </span>,
              ])}
            />
          )}
        </section>
      ))}
    </>
  );
}
