<div align="center">

# SPK Weighted Product & Sistem Prediksi Kelayakan Supplier Biji Kopi

[**▶ Buka aplikasi di GitHub Codespaces**](https://codespaces.new/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri?ref=feat%2Faplikasi-demo) · [**Runner otomatis**](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/actions/workflows/demo.yml) · [**Peta live coding**](docs/live-coding.md)

**Studi Kasus: Warkop Mandiri — Kota Malang**  
*Sistem Pendukung Keputusan Multi-Kriteria (Weighted Product) yang Naik Kelas Menjadi Sistem Prediksi Berbasis Machine Learning (Decision Tree & Backpropagation Neural Network)*

[![CI Pipeline](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/actions/workflows/ci.yml/badge.svg)](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-v0.1.0-blue)
![Next.js](https://img.shields.io/badge/Web-Next.js%20%7C%20TypeScript-000000?logo=nextdotjs)
![FastAPI](https://img.shields.io/badge/ML%20Service-Python%20FastAPI%20%7C%20scikit--learn-009688?logo=fastapi)
![MySQL](https://img.shields.io/badge/Database-MySQL%208%2B%20(14%20Tables%20%7C%203NF)-4479A1?logo=mysql&logoColor=white)
![Conventional Commits](https://img.shields.io/badge/Commits-Conventional%20Commits-FE5196?logo=conventionalcommits)

</div>

---

## Ringkasan Proyek

Proyek **UAS Berbasis Project — Sistem Informasi** ini mengintegrasikan dua tahap utama yang mengadaptasi artikel acuan `[A1]` Bachriwindi dkk. (2019), `[A3]` Almais dkk. (2023 — SASSD), `[A4]` Kurniawan, Almais dkk. (2023), dan `[A6]` Almais dkk. (2025):

| Tahap | Metode / Komponen | Peran Utama dalam Sistem |
| :--- | :--- | :--- |
| **Tahap 1 — SPK Web** | **Weighted Product (WP)** | Evaluasi & pemeringkatan ≥ 60 alternatif supplier biji kopi **per segmen jenis kopi** (`Arabika` vs `Robusta`), menghasilkan Vektor S, Vektor V, peringkat, dan auto-labeling (`Layak`, `Dipertimbangkan`, `Tidak Layak`). |
| **Tahap 2 — Prediksi ML** | **Decision Tree** vs **BPNN (`MLPClassifier`)** | Melatih & membandingkan 2 model klasifikasi pada rasio split `70:30` dan `80:20` dengan fitur `coffee_type` + seluruh kriteria aktif dinamis (bebas *data leakage*), dievaluasi dengan *Confusion Matrix*, metrik **per kelas**, dan perbandingan terhadap **≥ 10 keputusan manual narasumber**. |
| **Mode Pengguna Publik** | **Dynamic Form + Active Model** | Pemilik warkop cukup menginput jenis kopi & nilai kriteria penawaran baru **tanpa mengisi bobot**; form otomatis menyesuaikan perubahan kriteria (< 10 menit saat demo). |

---

## Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Client["Presentation Layer"]
        UI["Next.js Web App<br/>(Admin, Penilai, Pimpinan & Mode Pengguna Publik)"]
    end

    subgraph App["Application Layer"]
        WebAPI["Next.js App Router API<br/>(Auth RBAC, Master Data Dinamis,<br/>WP Engine, Export PDF/CSV)"]
        MLAPI["Python FastAPI ML Service<br/>(DT & BPNN Pipeline, Evaluasi Per Kelas,<br/>Validasi Narasumber, Inferensi)"]
    end

    subgraph Data["Data & Model Layer"]
        DB[("MySQL 8+ (3NF)<br/>14 Entitas")]
        Artifacts[("Model Artifacts<br/>.joblib + feature_schema")]
    end

    UI <-->|"HTTPS / JSON"| WebAPI
    WebAPI <-->|"SQL (InnoDB)"| DB
    WebAPI <-->|"REST API (/api/ml/*)"| MLAPI
    MLAPI <-->|"Read Dataset / Save Metrics"| DB
    MLAPI <-->|"Save / Load Model"| Artifacts
```

> Diagram lengkap (**Diagram Konteks**, **DFD Level 1**, **Use Case Diagram**, dan **ERD Crow's Foot 14 Entitas**) tersedia di [`docs/diagrams/pemodelan-sistem.md`](docs/diagrams/pemodelan-sistem.md).

---

## Struktur Direktori

```text
spk-supplier-kopi-warkop-mandiri/
├── .github/
│   ├── CODEOWNERS                             # Pemilik review otomatis per modul
│   ├── dependabot.yml                         # Pemindaian pembaruan & kerentanan dependensi
│   ├── pull_request_template.md               # Template standar Pull Request
│   ├── ISSUE_TEMPLATE/                        # Form tiket Bug, Fitur, dan Skenario UAT
│   └── workflows/
│       ├── ci.yml                             # CI: validasi repo/SQL, Gitleaks secret scan, lint & test
│       └── release-please.yml                 # Otomasi Semantic Versioning & CHANGELOG.md
├── database/
│   ├── schema.sql                             # Skema MySQL 8+ (14 entitas 3NF)
│   └── seed_baseline.sql                      # Seed role, 5 kriteria baseline, & skala penilaian
├── docs/
│   ├── SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx
│   ├── diagrams/pemodelan-sistem.md           # Diagram Konteks, DFD Lv1, Use Case, ERD (Mermaid)
│   ├── panduan-validasi-warkop-mandiri.md     # Panduan wawancara & lembar 10 keputusan manual
│   ├── panduan-pengumpulan-data.md            # Pedoman survei 75–90 supplier nyata
│   ├── panduan-git-tim.md                     # Alur Git, sebaran commit 2 minggu, & deklarasi AI
│   └── template-dataset-supplier.csv          # Header CSV untuk import data supplier nyata
├── web/                                       # Aplikasi Next.js (TypeScript + Tailwind CSS)
├── ml-service/                                # Microservice Python FastAPI (scikit-learn)
├── tests/                                     # Pengujian integrasi & verifikasi kontrak
├── scripts/                                   # Skrip validasi lokal & otomasi dev
├── AGENTS.md                                  # Guardrails arsitektur & integritas untuk AI coding agent
├── CONTRIBUTING.md                            # Standar kontribusi, coding style, & Conventional Commits
├── CHANGELOG.md                               # Riwayat versi otomatis (Release Please)
├── SECURITY.md                                # Kebijakan keamanan, RBAC, & hygiene kredensial
├── compose.yaml                               # Docker Compose (MySQL 8+ auto-init & Adminer)
└── .gitattributes                             # Konsistensi line ending & linguist stats
```

---

## Pembagian Modul & Kepemilikan Tim (3 Anggota)

| Anggota | NIM | Modul Utama | Branch Fitur | Parameter Individual (WP / ML) |
| :--- | :--- | :--- | :--- | :--- |
| **Anggota 1** | `...0262` | Mesin SPK WP (per segmen kopi), Auto-Labeling, Laporan PDF/CSV | `feat/spk-wp-report` | `w=(1,3,7,3,3)` · `rs=262` · `70:30` |
| **Anggota 2** | `240605110176` | Autentikasi (RBAC), Master Data Dinamis, Skala, Import CSV | `feat/auth-master-data` | `w=(1,2,8,7,2)` · `rs=176` · `70:30` |
| **Anggota 3** | `...0048` | FastAPI ML Service (DT & BPNN), Evaluasi Per Kelas, Mode Pengguna | `feat/ml-prediction-ui` | `w=(1,1,5,9,4)` · `rs=48` · `70:30` |

---

## Quick Start

**Pindah perangkat:** unduh [CSV berisi 60 penawaran riset](web/src/riset-60.csv) atau pilih **Admin → Riset harga → CSV migrasi** untuk seluruh draf terkini, termasuk yang tidak terlihat karena filter. Di perangkat tujuan dengan kriteria yang sama: **Impor CSV → pilih berkas → Impor & lihat hasil**. Gunakan CSV migrasi untuk mengembalikan draf serta menghitung kembali WP harga. Nilai yang belum tersedia tetap kosong. Berkas laporan peringkat hanya untuk dibaca.

**Bukti riset:** buka nama toko untuk sumber, atau **Bukti riset** untuk klaim mutu, jumlah petikan ulasan, wilayah pengiriman dan stok etalase per 14 Desember 2026 WIB. Acuan wawancara: harga jual kopi sangrai Rp120.000–130.000/kg. Perbandingan harga belum mencakup penyusutan, pengolahan dan ongkir. Titik awal kulakan: Tjap Barokah, Merjosari. Grade A–C pada dokumen tim tidak dapat langsung dipetakan ke skala C2 1–5; C4 memerlukan bukti kontinuitas pasokan.

**Demo langsung:** jalankan `demo.cmd`, masuk sebagai Admin atau Pimpinan dan buka [Peringkat](docs/ui/peringkat.webp). Saat pertama kali dijalankan pada database demo kosong dengan konfigurasi awal, aplikasi memuat [60 draf katalog Tokopedia](web/src/riset-60.csv) beserta URL dan catatan pengamatan. 12 Arabika dan 38 Robusta memiliki pasangan harga dan minimum pembelian yang sebanding. Peringkat harga memakai C1 dan C5, tanpa label kelayakan. Tidak perlu impor ulang. Set `WM_DEMO_CATALOG=0` sebelum menjalankan demo pertama untuk mulai tanpa katalog.

WP kelayakan diperbarui otomatis saat penilaian atau konfigurasi berubah dan semua kriteria terisi. Setelah impor Admin memenuhi syarat ML, aplikasi menjalankan kedua rasio otomatis. Pelatihan manual di bawah dapat dipakai untuk mengulang. Aktivasi publik tetap memerlukan pemilihan model oleh Admin.

**Panduan pengguna bergambar v1.3** · [Baca PDF](docs/Panduan-Pengguna-Warkop-Mandiri-v1.3.pdf) · [Edit di Word](docs/Panduan-Pengguna-Warkop-Mandiri.docx). Lihat halaman 2 untuk daftar isi, halaman 9 untuk riset harga, 11–15 untuk validasi dan ML, serta 18 untuk penambahan kriteria.

**Pratinjau aplikasi** · [Halaman awal 3D](docs/ui/login-3d.webp) · [Beranda](docs/ui/beranda.webp) · [Ponsel](docs/ui/ponsel.webp) · [Beranda ponsel](docs/ui/beranda-ponsel.webp) · [Model ML](docs/ui/model-ml.webp) · [Kelengkapan data](docs/ui/kelengkapan-ml.webp)

**Sekali impor:** di Beranda Admin, pilih **Impor CSV** dan periksa pratinjau. Katalog tanpa nilai hanya mendaftarkan identitas. Untuk [Riset harga](docs/ui/riset-harga.webp), gunakan templat dengan kolom tambahan `mode` berisi `riset` di semua baris, kemudian klik **Impor & lihat hasil**. Simulasi memakai harga/kg dan MOQ dengan bobot aktif yang dinormalisasi ulang. Baris yang tidak dapat dibandingkan muncul di **Perlu dicek**. Unggah ulang untuk memperbarui draf yang sama.

**Penilaian lengkap:** gunakan templat tanpa kolom `mode`, pertahankan kode, nama dan jenis, lalu isi seluruh kriteria aktif dari pemeriksaan nyata. **Simpan … penilaian & hitung WP** membuka Peringkat secara otomatis. Draf riset tidak dihitung sebagai penilaian atau data latih. Catat keputusan pemilik secara independen sebelum menunjukkan hasil.

**Model ML:** cek koneksi, fitur, dan nilai yang kurang per supplier. Admin dapat mengunduh CSV berisi identitas serta nilai riset yang sudah tersedia untuk semua supplier yang belum dinilai. Periksa setiap nilai. Isi `narasumber_name`, `manual_label` (`Layak`, `Dipertimbangkan`, `Tidak Layak`) dan `rationale` hanya untuk keputusan asli pemilik. Sisakan ketiganya kosong pada baris lain. Impor sekali dan konfirmasi keaslian keputusan. Bila ≥60 hasil WP mencakup beberapa kelas dan ≥10 keputusan terkait, pilih **Keduanya → Latih Decision Tree dan BPNN** untuk menjalankan empat eksperimen dengan seed yang sama. Pilih model setelah meninjau evaluasi.

**VM kelompok:** lihat [deployment privat via VPN](deploy/README.md). Akun dan data di VM terpisah dari laptop.

Pada **Seleksi Supplier**, klik **Masuk tim**. Untuk memeriksa penawaran tanpa akun, pilih **Prediksi publik**. Gunakan tombol panah atau geser ke slide ketiga untuk membuka **Panduan penilaian**.

**Windows:** setelah clone, klik `demo.cmd` untuk presentasi atau `live.cmd` untuk edit langsung. Gunakan Python 3.12/3.13, Node.js 22/24 + npm dan MySQL Server 8.0. Skrip membuat database privat di port 3317, memasang dependensi dan menjalankan tiga layanan. Buka [aplikasi lokal](http://127.0.0.1:3000) setelah pesan siap. Gunakan akun lokal `admin`, `penilai`, `pimpinan` di `.demo/akun.env`. Tekan Ctrl+C untuk berhenti.

**GitHub:** buka Codespaces lewat tombol di atas, konfirmasi pembuatan dan tunggu port 3000. Pilih **Ports → 3000 → Open in Browser** jika tab tidak terbuka. Setiap Codespace punya database dan akun sendiri. Di GitHub Actions, **Demo Warkop Mandiri** menjalankan pengujian di runner sementara saat PR. Setelah workflow masuk ke branch default, bisa juga lewat **Run workflow**. [Instruksi tim dan pemetaan fitur UAS](docs/live-coding.md).

Langkah manual di bawah bersifat opsional. Docker memakai database berbeda dari peluncur demo.

### 1. Clone Repositori & Cek Validasi Lokal
```bash
git clone https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri.git
cd spk-supplier-kopi-warkop-mandiri
python scripts/verify_repo.py
```

### 2. Jalankan Database MySQL 8+ (Opsi Docker Compose — Paling Cepat)
```bash
docker compose up -d mysql adminer
```
- Skema [`database/schema.sql`](database/schema.sql) dan seed [`database/seed_baseline.sql`](database/seed_baseline.sql) akan otomatis ter-import saat container pertama kali berjalan.
- Adminer UI tersedia di `http://localhost:8080`.
- *(Tanpa Docker)* Import `database/schema.sql` lalu `database/seed_baseline.sql` melalui Laragon/XAMPP/MySQL Workbench.

### 3. Kontrak API FastAPI ML Service (`ml-service/`)
| Endpoint | Method | Fungsi |
| :--- | :---: | :--- |
| `/api/ml/health` | `GET` | Status layanan & metadata model aktif |
| `/api/ml/train` | `POST` | Latih DT & BPNN (`StandardScaler` Pipeline) dengan split `70:30` atau `80:20` dan `random_state` |
| `/api/ml/evaluate-expert` | `POST` | Bandingkan prediksi model terhadap ≥ 10 keputusan manual narasumber (`expert_validations`) |
| `/api/ml/predict` | `POST` | Prediksi cepat untuk Mode Pengguna Publik menggunakan `feature_schema` model aktif |
| `/api/ml/readiness` | `GET` | Diagnostik internal algoritma, fitur aktif, jumlah label WP dan keputusan terkait |

---

## Tata Kelola & Standar Proyek
- Baca [`CONTRIBUTING.md`](CONTRIBUTING.md) sebelum membuat branch atau Pull Request.
- Baca [`AGENTS.md`](AGENTS.md) sebelum menggunakan AI coding assistant agar tetap patuh pada arsitektur 3NF, larangan *data leakage*, dan aturan integritas UAS.
- Baca [`SECURITY.md`](SECURITY.md) untuk standar keamanan RBAC, validasi input, dan larangan commit rahasia.
