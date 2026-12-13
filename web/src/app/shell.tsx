"use client";

import Link from "next/link";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Eye,
  EyeOff,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  LogOut,
  MapPin,
  Network,
  Pause,
  Play,
  ScanLine,
  SlidersHorizontal,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "./controls";
import { submit } from "../actions";
import { CoffeeCloud } from "./coffee-cloud";

const slides = [
  { image: "data", title: "Dari biji kopi", emphasis: "ke keputusan." },
  { image: "roaster", title: "Di balik setiap", emphasis: "cangkir kopi." },
  { image: "brew", title: "Dari sangrai", emphasis: "hingga seduhan." },
];

function Brand() {
  return (
    <Link href="/" className="brand">
      Warkop Mandiri
    </Link>
  );
}

function Gallery() {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const playing = !paused && !reduced;
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 65, damping: 21 });
  const springY = useSpring(y, { stiffness: 65, damping: 21 });
  const current = slides[slide];
  function move(by: number) {
    setSlide((n) => (n + by + slides.length) % slides.length);
  }
  return (
    <aside
      className="gallery"
      aria-label="Galeri kopi"
      data-playing={!paused}
      onPointerMove={(event) => {
        if (reduced || paused || event.pointerType !== "mouse") return;
        const r = event.currentTarget.getBoundingClientRect();
        x.set((0.5 - (event.clientX - r.left) / r.width) * 21);
        y.set((0.5 - (event.clientY - r.top) / r.height) * 16);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}
    >
      <motion.div className="scenery" style={{ x: springX, y: springY }}>
        <AnimatePresence initial={false}>
          <motion.div
            className="film"
            key={current.image}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.9 }}
          >
            {current.image === "data" ? (
              <div className="data-scene" />
            ) : (
              <Image
                src={`/${current.image}.webp`}
                alt=""
                fill
                unoptimized
                loading="eager"
                fetchPriority="high"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
      {slide === 0 && <CoffeeCloud paused={paused} />}
      <div className="cinders" aria-hidden="true">
        {Array.from({ length: 37 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 47) % 100}%`,
              top: `${(i * 73) % 100}%`,
              animationDelay: `-${i * 2.3}s`,
              animationDuration: `${6 + (i % 9)}s`,
            }}
          />
        ))}
      </div>
      <Brand />
      <div className="story">
        <div className="location">
          <MapPin size={15} /> Malang, Jawa Timur
        </div>
        <div className="headline" key={slide}>
          <span>{current.title}</span>
          <em>{current.emphasis}</em>
        </div>
        <div className="line between gallery-controls">
          <div className="reel">
            <span>0{slide + 1}</span>
            <div className="timeline">
              <i
                key={slide}
                onAnimationEnd={(e) => {
                  if (playing && e.animationName === "elapsed") move(1);
                }}
              />
            </div>
            <span>0{slides.length}</span>
          </div>
          <div className="line">
            <button
              aria-label={paused ? "Putar galeri" : "Jeda galeri"}
              aria-pressed={paused}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button aria-label="Foto sebelumnya" onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <button aria-label="Foto berikutnya" onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Guide({ tab }: { tab: string }) {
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
        {tab === "login" || tab === "prediksi" ? (
          <>
            <h3>Akses tim</h3>
            <p>
              Gunakan nama pengguna dan kata sandi dari pengelola untuk masuk
              sebagai Admin, Penilai atau Pimpinan.
            </p>
            <h3>Prediksi publik</h3>
            <p>
              Buka Prediksi publik tanpa akun. Setelah model aktif, pilih jenis
              kopi dan isi nilai penawaran untuk melihat kelayakan supplier.
            </p>
          </>
        ) : (
          <>
            <h3>Menyiapkan penawaran</h3>
            <p>
              Admin mendaftarkan supplier dan mengatur kriteria. Penilai
              mencatat hasil pemeriksaan. Periksa kelengkapannya di Beranda.
            </p>
            <h3>Peringkat dan prediksi</h3>
            <p>
              Catat keputusan pemilik di Validasi sebelum memperlihatkan
              peringkat. Latih model setelah tersedia 60 hasil WP dan 10
              keputusan terkait. Admin dapat mengaktifkan model terpilih.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}

function Login() {
  const [show, setShow] = useState(false);
  return (
    <>
      <div className="eyebrow">Akses tim</div>
      <h1>
        Selamat datang<span>.</span>
      </h1>
      <p>Masuk untuk mengelola pengadaan biji kopi.</p>
      <form action={submit} className="sign-in">
        <input type="hidden" name="op" value="login" />
        <input type="hidden" name="tab" value="login" />
        <label htmlFor="username">Nama pengguna</label>
        <div className="field">
          <UserRound />
          <input
            id="username"
            name="username"
            autoComplete="username"
            placeholder="Masukkan nama pengguna"
            required
          />
        </div>
        <label htmlFor="password">Kata sandi</label>
        <div className="field">
          <LockKeyhole />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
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
      <div className="divider">atau</div>
      <Link className="public-link" href="/?tab=prediksi">
        <ScanLine />
        <span>
          Prediksi publik<small>Cek kelayakan supplier tanpa akun</small>
        </span>
        <ArrowUpRight />
      </Link>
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
  return (
    <MotionConfig reducedMotion="user">
      <main className="access">
        <Gallery />
        <div className="access-panel">
          <div className="help-line">
            <Guide tab={publicMode ? "prediksi" : "login"} />
          </div>
          <div className="entry" key={String(publicMode)}>
            {message}
            {publicMode ? (
              <>
                <div className="eyebrow">Mode pengguna</div>
                <h1>Prediksi kelayakan</h1>
                {children}
                <Link className="link" href="/">
                  <ArrowLeft />
                  Masuk tim
                </Link>
              </>
            ) : (
              <Login />
            )}
          </div>
          <footer>
            Warkop Mandiri <span>/</span> Sistem pengadaan kopi
          </footer>
        </div>
      </main>
    </MotionConfig>
  );
}

const icons: Record<string, typeof Store> = {
  beranda: LayoutDashboard,
  supplier: Store,
  kriteria: ListChecks,
  bobot: SlidersHorizontal,
  nilai: ClipboardList,
  validasi: CircleCheck,
  wp: ChartNoAxesColumn,
  ml: Network,
  individu: GraduationCap,
  audit: Activity,
  prediksi: ScanLine,
};
type Item = { key: string; label: string };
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
  const reduced = useReducedMotion();
  useEffect(() => {
    if (matchMedia("(max-width: 960px)").matches)
      active.current?.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: reduced ? "instant" : "smooth",
      });
  }, [tab, reduced]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="workspace">
        <header>
          <div className="rail-top">
            <Brand />
            <form action={submit}>
              <input type="hidden" name="op" value="logout" />
              <Button>
                <LogOut />
                Keluar
              </Button>
            </form>
          </div>
          <nav aria-label="Menu utama">
            {links.map(({ key, label }) => {
              const Icon = icons[key];
              return (
                <Link
                  key={key}
                  href={`/?tab=${key}`}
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
                  <Icon />
                  {label}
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
              <span>Ruang kerja</span>
              <ChevronRight />
              {links.find((link) => link.key === tab)?.label}
            </div>
            <div className="line">
              <Guide tab={tab} />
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
