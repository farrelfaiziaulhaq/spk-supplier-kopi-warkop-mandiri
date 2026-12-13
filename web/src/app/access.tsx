"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { beans } from "../roast-layout";
import { Button } from "./controls";
import { submit } from "../actions";

const slides = [
  {
    art: "latte",
    label: "Weighted Product",
    title: ["Seleksi", "Supplier"],
    description:
      "Bandingkan harga, mutu, jarak, stok, dan minimum pembelian biji kopi Arabika dan Robusta.",
    cta: "Masuk tim",
    action: "login",
  },
  {
    art: "cold",
    label: "Machine Learning",
    title: ["Prediksi", "Kelayakan"],
    description:
      "Masukkan jenis kopi dan rincian penawaran baru untuk melihat prediksi kelayakan tanpa akun.",
    cta: "Cek penawaran",
    action: "predict",
  },
  {
    art: "cream",
    label: "Arabika & Robusta",
    title: ["Panduan", "Penilaian"],
    description:
      "Periksa satuan harga, cara membaca skala mutu, dan aturan peringkat untuk setiap jenis kopi.",
    cta: "Buka panduan",
    action: "guide",
  },
] as const;
type Panel = "menu" | "guide" | "login" | "predict";

function Beans({ moving }: { moving: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = holder.current,
      stage = host?.closest<HTMLElement>(".stage");
    if (!host || !stage || !moving) return;
    let dispose: (() => void) | undefined;
    let stale = false;
    import("../roast-scene")
      .then(({ startRoastScene }) => {
        if (stale) return;
        dispose = startRoastScene(host, stage);
      })
      .catch(() => {
        /* Image layers remain visible on slow or offline connections. */
      });
    return () => {
      stale = true;
      dispose?.();
    };
  }, [moving]);
  return (
    <div className="beans-layer" aria-hidden="true">
      <div className="bean-space" ref={holder} />
      <div className="still-beans">
        {beans.map(({ asset, x, y, width, angle, blur }, i) => (
          <i
            key={i}
            style={{
              backgroundImage: `url(/studio/bean-${asset}.webp)`,
              width: `${width / 10}%`,
              left: `${50 + x / 10}%`,
              top: `${50 - y / 10}%`,
              transform: `translate(-50%,-50%) rotate(${angle}deg)`,
              filter: `blur(${blur * 0.65}px)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Login({ message }: { message: ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <h2 id="panel-title">Masuk tim</h2>
      {message}
      <form action={submit} className="sign-in">
        <input type="hidden" name="op" value="login" />
        <input type="hidden" name="tab" value="login" />
        <label>
          Nama pengguna
          <input name="username" autoComplete="username" required />
        </label>
        <label htmlFor="password">Kata sandi</label>
        <div className="password-field">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="quiet"
            aria-label={
              show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <Button>
          Masuk <ArrowRight />
        </Button>
      </form>
    </>
  );
}

function Guide() {
  return (
    <>
      <h2 id="panel-title">Panduan penilaian</h2>
      <h3>Harga dan jumlah</h3>
      <p>
        Catat harga beli biji mentah dalam rupiah per kilogram dan jumlah
        pembelian minimum dalam kilogram.
      </p>
      <h3>Mutu dan stok</h3>
      <p>
        Pilih skor sesuai hasil pemeriksaan biji dan ketersediaan barang.
        Gunakan skala yang ditetapkan pengelola.
      </p>
      <h3>Jarak kulakan</h3>
      <p>
        Gunakan jarak dari kedai ke tempat pengambilan barang. Nilai minimum 0,5
        km.
      </p>
      <h3>Hasil seleksi</h3>
      <p>
        Arabika dan Robusta memiliki peringkat terpisah. Di tiap kelompok, skor
        V tertinggi menempati peringkat pertama.
      </p>
    </>
  );
}

export function Access({
  publicMode,
  children,
  message,
}: {
  publicMode: boolean;
  children: ReactNode;
  message: ReactNode;
}) {
  const [slide, setSlide] = useState(publicMode ? 1 : 0);
  const router = useRouter();
  const [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(
    publicMode ? "predict" : message ? "login" : null,
  );
  const reduce = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const origin = useRef<number | null>(null);
  const current = slides[slide];
  const move = (by: number) =>
    setSlide((n) => (n + by + slides.length) % slides.length);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      dialog.current
        ?.querySelector<HTMLInputElement>("input:not([type=hidden])")
        ?.focus();
    } else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    function arrows(event: KeyboardEvent) {
      if (panel || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    }
    window.addEventListener("keydown", arrows);
    return () => window.removeEventListener("keydown", arrows);
  }, [panel]);
  function close() {
    setPanel(null);
    if (publicMode || message) router.replace("/", { scroll: false });
  }
  const predict = (
    <Link
      className="prediction-entry"
      href="/?tab=prediksi"
      onClick={() => {
        if (publicMode) setPanel("predict");
      }}
    >
      Prediksi publik <ArrowUpRight />
    </Link>
  );
  return (
    <MotionConfig reducedMotion="user">
      <main className="access" data-art={current.art}>
        <div
          className="stage"
          data-paused={paused || !!panel}
          onTouchStart={(e) => {
            origin.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (origin.current === null) return;
            const dx = e.changedTouches[0].clientX - origin.current;
            if (Math.abs(dx) > 55) move(dx < 0 ? 1 : -1);
            origin.current = null;
          }}
        >
          <div className="atmosphere" aria-hidden="true" />
          <header className="masthead">
            <Link href="/" className="brand" onClick={() => setSlide(0)}>
              Warkop Mandiri
            </Link>
            {predict}
            <button
              className="quiet menu-toggle"
              onClick={() => setPanel("menu")}
              aria-label="Buka menu"
              aria-haspopup="dialog"
            >
              <i />
              <i />
            </button>
          </header>
          <div className="display" aria-hidden="true">
            <div className="shadow-ground" />
            <AnimatePresence initial={false}>
              <motion.div
                className="drink"
                key={current.art}
                initial={{ opacity: 0, y: 22, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -18, scale: 0.97 }}
                transition={{
                  duration: reduce ? 0 : 0.48,
                  ease: [0.2, 0.8, 0.3, 1],
                }}
              >
                <Image
                  src={`/studio/${current.art}.webp`}
                  alt=""
                  fill
                  unoptimized
                  priority
                  draggable={false}
                />
              </motion.div>
            </AnimatePresence>
            <Beans moving={!reduce} />
          </div>
          <div className="billboard" aria-live="polite">
            <div key={slide} className="wording">
              <p>{current.label}</p>
              <h1>
                <span>{current.title[0]}</span> <span>{current.title[1]}</span>
              </h1>
            </div>
            {current.action === "predict" ? (
              <Link
                className="outline-cta"
                href="/?tab=prediksi"
                onClick={() => {
                  if (publicMode) setPanel("predict");
                }}
              >
                {current.cta} <ArrowRight />
              </Link>
            ) : (
              <button
                className="quiet outline-cta"
                onClick={() => setPanel(current.action)}
              >
                {current.cta}
                <ArrowRight />
              </button>
            )}
          </div>
          <div className="deck">
            <div className="slide-count">
              <b key={slide}>0{slide + 1}</b>
              <span>/</span>0{slides.length}
            </div>
            <p key={slide}>{current.description}</p>
            <div className="control-pair">
              <button
                className="quiet"
                aria-label="Slide sebelumnya"
                onClick={() => move(-1)}
              >
                <ArrowLeft />
              </button>
              <button
                className="quiet"
                aria-label="Slide berikutnya"
                onClick={() => move(1)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
          <div className="stage-bottom">
            <div className="slide-nav">
              {slides.map((s, i) => (
                <button
                  className="quiet"
                  key={s.art}
                  aria-label={s.title.join(" ")}
                  aria-pressed={i === slide}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
            <button
              className="quiet play-control"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? "Putar animasi" : "Jeda animasi"}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </div>
        <dialog
          ref={dialog}
          className="access-dialog"
          aria-labelledby="panel-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          <div className="sheet" key={panel}>
            <button className="quiet close" aria-label="Tutup" onClick={close}>
              <X />
            </button>
            {panel === "login" && <Login message={message} />}
            {panel === "predict" && (
              <>
                <h2 id="panel-title">Prediksi kelayakan</h2>
                {children}
                <button className="quiet" onClick={() => setPanel("login")}>
                  <ArrowLeft />
                  Masuk tim
                </button>
              </>
            )}
            {panel === "menu" && (
              <>
                <h2 id="panel-title">Menu</h2>
                <div className="menu-actions">
                  <button className="quiet" onClick={() => setPanel("login")}>
                    Masuk tim <ArrowRight />
                  </button>
                  {predict}
                  <button className="quiet" onClick={() => setPanel("guide")}>
                    Panduan penilaian <ArrowRight />
                  </button>
                </div>
              </>
            )}
            {panel === "guide" && <Guide />}
          </div>
        </dialog>
      </main>
    </MotionConfig>
  );
}
