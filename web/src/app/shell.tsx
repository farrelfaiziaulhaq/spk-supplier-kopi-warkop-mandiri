"use client";

import Link from "next/link";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  MapPin,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "./controls";
import { submit } from "../actions";

const icons: Record<string, string> = {
  beranda: "house-line",
  supplier: "storefront",
  riset: "coffee-bean",
  kriteria: "list-checks",
  bobot: "sliders-horizontal",
  nilai: "clipboard-text",
  validasi: "seal-check",
  wp: "chart-bar",
  ml: "brain",
  individu: "student",
  audit: "pulse",
  prediksi: "scan",
};
type Item = { key: string; label: string };

function Guide() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="guide quiet"
        onClick={() => dialog.current?.showModal()}
      >
        <BookOpen />
        Panduan
      </button>
      <dialog ref={dialog} aria-labelledby="guideTitle">
        <div className="line between">
          <h2 id="guideTitle">Panduan singkat</h2>
          <button
            className="quiet"
            aria-label="Tutup panduan"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h3>Menyiapkan penawaran</h3>
        <p>
          Admin mendaftarkan supplier dan mengatur kriteria. Penilai mencatat
          hasil pemeriksaan. Periksa kelengkapannya di Beranda.
        </p>
        <h3>Peringkat dan prediksi</h3>
        <p>
          WP harga membandingkan harga dan minimum pembelian per jenis kopi.
          Untuk kelayakan, catat keputusan pemilik sebelum memperlihatkan hasil.
          Pelatihan perlu 60 hasil WP lengkap, minimal dua kelas dan 10
          keputusan terkait.
        </p>
        <h3>Pindah perangkat</h3>
        <p>
          Admin dapat mengunduh semua draf lewat Riset harga → CSV migrasi.
          Gunakan Impor CSV pada perangkat tujuan dengan kriteria yang sama.
        </p>
        <a
          href="/studio/kredit.txt"
          className="link"
          target="_blank"
          rel="noreferrer"
        >
          Kredit foto dan ikon
        </a>
      </dialog>
    </>
  );
}

export function WorkspaceFrame({
  tab,
  role,
  links,
  children,
}: {
  tab: string;
  role: string;
  links: Item[];
  children: ReactNode;
}) {
  const active = useRef<HTMLAnchorElement>(null);
  const [compact, setCompact] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const item = active.current;
    const nav = item?.parentElement;
    if (item && nav && matchMedia("(max-width: 960px)").matches) {
      const x =
        item.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollBy({
        left: x + (item.offsetWidth - nav.clientWidth) / 2,
        behavior: reduced ? "instant" : "smooth",
      });
    }
  }, [tab, reduced]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="workspace" data-compact={compact}>
        <header>
          <div className="rail-top">
            <Link className="brand" href="/" aria-label="Warkop Mandiri">
              <span>Warkop Mandiri</span>
            </Link>
            <form action={submit}>
              <input type="hidden" name="op" value="logout" />
              <Button>
                <LogOut />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
          <nav aria-label="Menu utama" id="main-nav">
            {links.map(({ key, label }) => {
              return (
                <Link
                  key={key}
                  href={`/?tab=${key}`}
                  title={label}
                  aria-label={label}
                  ref={key === tab ? active : null}
                  aria-current={key === tab ? "page" : undefined}
                >
                  {key === tab && (
                    <motion.span
                      aria-hidden="true"
                      className="selection"
                      layoutId="selection"
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 39 }
                      }
                    />
                  )}
                  <i
                    aria-hidden="true"
                    className="ph-icon"
                    style={{
                      maskImage: `url(/studio/icons/${icons[key]}.svg)`,
                    }}
                  />
                  <span className="nav-label">{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="rail-end">
            <MapPin />
            Malang, Jawa Timur
          </div>
        </header>
        <div className="desk">
          <div className="tools">
            <div className="line">
              <button
                className="quiet rail-switch"
                aria-controls="main-nav"
                aria-expanded={!compact}
                aria-label={compact ? "Perluas menu" : "Ringkas menu"}
                onClick={() => setCompact(!compact)}
              >
                {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
              </button>
              <span>Ruang kerja</span>
              <ChevronRight />
              {links.find((link) => link.key === tab)?.label}
            </div>
            <div className="line">
              <Guide />
              <span className="account">
                <UserRound />
                {role}
              </span>
            </div>
          </div>
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}
