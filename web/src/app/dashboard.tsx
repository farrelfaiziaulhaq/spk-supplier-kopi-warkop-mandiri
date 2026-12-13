"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChartNoAxesColumn,
  ChevronDown,
  ClipboardCheck,
  CircleCheck,
  Pause,
  Play,
  Store,
  Coffee,
  SlidersHorizontal,
} from "lucide-react";
import { coffees, type Role } from "../domain";
import { Export } from "./controls";
import { Table } from "./forms";
import { Beans } from "./beans";

type Summary = {
  drafts: number;
  preview: {
    coffee: string;
    name: string;
    position: number;
    price: number;
    score: number;
  }[];
  role: Role;
  version: number;
  total: number;
  arabika: number;
  complete: number;
  decisions: number | null;
  ranked: number;
  model: string | null;
  template: string[] | null;
  columns: string[];
  rows: {
    coffee: (typeof coffees)[number];
    name: string;
    date: string;
    scores: (number | string)[];
  }[];
};

function nextTask({
  drafts,
  role,
  total,
  complete,
  decisions,
  ranked,
  model,
}: Summary) {
  if (role === "Penilai") return ["nilai", "Buka Penilaian"];
  if (drafts && !complete) return ["wp", "Lihat peringkat"];
  if (role === "Admin") {
    if (total > complete) return ["nilai", "Buka Penilaian"];
    if (total < 60) return ["supplier", "Buka Supplier"];
  }
  if ((decisions ?? 0) < 10 && complete > (decisions ?? 0))
    return ["validasi", "Buka Validasi"];
  if (!ranked || complete < 60 || (decisions ?? 0) < 10)
    return ["wp", "Buka Peringkat"];
  return model ? ["prediksi", "Buka Prediksi"] : ["ml", "Buka Model ML"];
}

function Progress({ data }: { data: Summary }) {
  const { total, arabika, complete, decisions, ranked, role } = data;
  const [open, setOpen] = useState("");
  const reduced = useReducedMotion();
  const indicators = [
    {
      title: "Supplier",
      icon: Store,
      n: total,
      goal: 0,
      info: `${arabika} penawaran Arabika dan ${total - arabika} Robusta terdaftar.`,
      href: role === "Admin" ? "supplier" : null,
    },
    {
      title: "Penilaian lengkap",
      icon: ClipboardCheck,
      n: complete,
      goal: 60,
      info: `${total - complete} penawaran perlu dilengkapi. Pelatihan memerlukan setidaknya 60 hasil WP.`,
      href: role === "Pimpinan" ? null : "nilai",
    },
    ...(decisions === null
      ? []
      : [
          {
            title: "Keputusan pemilik",
            icon: CircleCheck,
            n: decisions,
            goal: 10,
            info: `${complete - decisions} penilaian lengkap menunggu keputusan. Catat keputusan pemilik sebelum memperlihatkan peringkat.`,
            href: "validasi",
          },
          {
            title: data.preview.length ? "WP harga" : "Hasil WP",
            icon: ChartNoAxesColumn,
            n: ranked || data.preview.length,
            goal: 0,
            info: data.preview.length
              ? `${data.preview.length} dari ${data.drafts} penawaran memiliki harga dan minimum pembelian yang bisa dibandingkan.`
              : "Peringkat untuk konfigurasi aktif dihitung terpisah untuk Arabika dan Robusta.",
            href: "wp",
          },
        ]),
  ];
  const selected = indicators.find((item) => item.title === open);
  return (
    <div className="progress-strip">
      <div className="indicators">
        {indicators.map(({ title, n, goal, icon: Icon }) => (
          <button
            key={title}
            className="quiet indicator"
            aria-expanded={open === title}
            aria-controls="summary-detail"
            onClick={() => setOpen(open === title ? "" : title)}
          >
            <span>
              <Icon />
              {title}
              <ChevronDown />
            </span>
            <strong>
              {n}
              {goal > 0 && <small> / {goal}</small>}
            </strong>
            {goal > 0 && (
              <span className="track">
                <motion.i
                  initial={{ scaleX: reduced ? 1 : 0 }}
                  animate={{ scaleX: Math.min(n / goal, 1) }}
                  transition={{ duration: reduced ? 0 : 0.65 }}
                />
              </span>
            )}
          </button>
        ))}
      </div>
      <div id="summary-detail" hidden={!selected}>
        {selected && (
          <div className="summary-note" key={open}>
            <p>{selected.info}</p>
            {selected.href && (
              <Link className="link" href={`/?tab=${selected.href}`}>
                Buka rincian <ArrowRight />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function Dashboard(data: Summary) {
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("Semua");
  const rows = data.rows.filter(
    (r) => filter === "Semua" || r.coffee === filter,
  );
  const [tab, action] = nextTask(data);
  const top = data.preview.filter(
    (r) => r.position <= 3 && (filter === "Semua" || r.coffee === filter),
  );
  return (
    <div className="overview">
      <section className="overview-head" data-paused={paused}>
        <div className="roast-light" aria-hidden="true" />
        <div className="harvest">
          <Beans wide />
        </div>
        <p>
          Konfigurasi #{data.version} <span /> {data.columns.length} kriteria
          aktif
        </p>
        <h1>
          Ringkasan <span>pengadaan</span>
        </h1>
        <div className="overview-actions">
          <Link className="primary" href={`/?tab=${tab}`}>
            {action}
            <ArrowRight />
          </Link>
          {data.role === "Admin" && (
            <Link href="/?tab=bobot" className="link">
              <SlidersHorizontal />
              Simulasi bobot
            </Link>
          )}
        </div>
        <button
          className="quiet playback"
          aria-label={paused ? "Putar animasi" : "Jeda animasi"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </section>
      <Progress data={data} />
      <section className="recent">
        <div className="between">
          <h2>
            {data.preview.length
              ? "Tiga teratas per jenis · WP harga"
              : "Penilaian terbaru"}
          </h2>
          <div
            className="coffee-tabs"
            role="group"
            aria-label="Filter jenis kopi"
          >
            {["Semua", ...coffees].map((name) => (
              <button
                className="quiet"
                key={name}
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
              >
                {filter === name && (
                  <motion.span
                    className="tab-mark"
                    layoutId="coffee-filter"
                    transition={{ type: "spring", stiffness: 380, damping: 35 }}
                  />
                )}
                {name}
              </button>
            ))}
          </div>
        </div>
        <div
          className="recent-results"
          data-ranking={top.length > 0}
          aria-live="polite"
          key={filter}
        >
          {top.length ? (
            <Table
              head={["Jenis", "Posisi", "Supplier", "Harga/kg", "Vektor V"]}
              rows={top.map((r) => [
                r.coffee,
                r.position,
                r.name,
                "Rp" + r.price.toLocaleString("id-ID"),
                r.score.toFixed(6),
              ])}
            />
          ) : rows.length ? (
            <Table
              head={["Supplier", "Jenis kopi", "Tanggal", ...data.columns]}
              rows={rows.map((r) => [r.name, r.coffee, r.date, ...r.scores])}
            />
          ) : (
            <div className="recent-empty">
              <Coffee />
              <p>
                {data.drafts && filter === "Semua" ? (
                  <Link className="link" href="/?tab=riset">
                    {data.drafts} penawaran riset · Lihat perbandingan{" "}
                    <ArrowRight />
                  </Link>
                ) : (
                  `Belum ada penilaian${filter === "Semua" ? "" : ` ${filter}`}.`
                )}
              </p>
            </div>
          )}
        </div>
        {data.template && (
          <div className="csv-actions">
            <Export name="templat" rows={[data.template]} />
            <Link className="link" href="/?tab=supplier&impor=1#impor">
              Impor CSV <ArrowRight />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
