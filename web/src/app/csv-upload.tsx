"use client";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  CircleCheck,
  CircleAlert,
  LoaderCircle,
} from "lucide-react";
import { previewCsv } from "../actions";
import { Export } from "./controls";

type Preview = Awaited<ReturnType<typeof previewCsv>>;
export function CsvUpload({
  template,
  fields,
}: {
  template: string[];
  fields: string[];
}) {
  const [name, setName] = useState("");
  const [result, setResult] = useState<Preview | null>(null);
  const current = useRef(0);
  const { pending } = useFormStatus();
  const report = result?.summary;
  const ready =
    report && (report.added > 0 || report.scored || report.research);
  async function inspect(file?: File) {
    const id = ++current.current;
    setName(file?.name ?? "");
    setResult(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") || file.size >= 900000) {
      setResult({ error: "Pilih CSV UTF-8 berukuran kurang dari 900 KB." });
      return;
    }
    try {
      const response = await previewCsv(file);
      if (id === current.current) setResult(response);
    } catch {
      if (id === current.current)
        setResult({
          error: "Pemeriksaan gagal. Periksa koneksi, lalu pilih berkas lagi.",
        });
    }
  }
  return (
    <div className="csv-import">
      <label className="file-drop">
        <input
          type="file"
          accept=".csv"
          name="csv"
          required
          aria-label="Pilih berkas CSV"
          onChange={(e) => inspect(e.currentTarget.files?.[0])}
        />
        <i
          className="ph-icon"
          aria-hidden="true"
          style={{
            maskImage: `url(/studio/icons/${name ? "file-csv" : "cloud-arrow-up"}.svg)`,
          }}
        />
        <span>
          <b>{name || "Pilih atau seret berkas CSV"}</b>
          <small>
            {name
              ? "Klik untuk mengganti berkas"
              : "CSV UTF-8 · hingga 1.000 baris · di bawah 900 KB"}
          </small>
        </span>
      </label>
      <div aria-live="polite">
        {!name && (
          <p>
            Pilih CSV riset untuk membandingkan penawaran atau CSV penilaian
            lengkap untuk langsung menghitung peringkat WP. Katalog tanpa nilai
            hanya mendaftarkan supplier.
          </p>
        )}
        {name && !result && (
          <p className="line">
            <LoaderCircle className="checking" />
            Memeriksa berkas…
          </p>
        )}
        {result?.error && (
          <p className="alert error" role="alert">
            <CircleAlert />
            {result.error}
          </p>
        )}
        {report && (
          <div className="csv-report">
            <div className="between">
              <strong>
                <CircleCheck />
                {report.total} baris diperiksa
              </strong>
              <span>
                {report.arabika} Arabika · {report.total - report.arabika}{" "}
                Robusta
              </span>
            </div>
            <ul>
              {report.sample.map((row) => (
                <li key={row.code}>
                  <span>{row.code}</span>
                  {row.name}
                  <span>{row.type}</span>
                </li>
              ))}
            </ul>
            <p>
              {report.research
                ? `Riset harga: ${report.comparable} dari ${report.total} penawaran bisa dibandingkan. Impor ulang memperbarui draf untuk kode yang sama. Nilai riset tidak dipakai untuk melatih model.`
                : report.scored
                  ? `${report.added} supplier baru dan ${report.total} penilaian lengkap akan disimpan. Peringkat WP dihitung otomatis. ${report.decisions ? "Periksa keputusan pemilik sebelum menyimpan." : "Catat keputusan pemilik sebelum memperlihatkan hasil."}`
                  : report.added
                    ? `${report.added} supplier baru. Hanya identitas yang akan disimpan. Lengkapi nilai melalui menu Penilaian atau unggah CSV lengkap dengan kode yang sama.`
                    : "Semua supplier sudah terdaftar. Buka Penilaian atau unggah CSV lengkap dengan kode yang sama."}
            </p>
            {report.decisions > 0 && (
              <label className="line owner-confirm">
                <input
                  type="checkbox"
                  required
                  name="confirmOwner"
                  value="yes"
                />
                Saya memastikan {report.decisions} keputusan ini berasal dari
                pemilik sebelum melihat hasil WP.
              </label>
            )}
          </div>
        )}
      </div>
      <div className="between">
        <Export name="templat" rows={[template]} />
        {ready && (
          <button disabled={pending}>
            {pending
              ? "Menyimpan…"
              : report.research
                ? "Impor & lihat hasil"
                : report.scored
                  ? `Simpan ${report.total} penilaian & hitung WP`
                  : `Impor ${report.added} supplier`}
            {!pending && <ArrowRight />}
          </button>
        )}
      </div>
      <small className="csv-fields">{fields.join("　")}</small>
    </div>
  );
}
