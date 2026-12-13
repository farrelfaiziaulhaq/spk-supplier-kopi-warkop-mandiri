# SPK Weighted Product & Sistem Prediksi Kelayakan Supplier Biji Kopi

**Studi Kasus:** Warkop Mandiri, Kota Malang  
**Mata Kuliah:** UAS Berbasis Project — Sistem Informasi  
**Metode:** Weighted Product (WP) → Klasifikasi Machine Learning (Decision Tree & Backpropagation Neural Network)

---

## Ringkasan Arsitektur

Aplikasi ini menggabungkan dua tahapan sesuai alur artikel acuan `[A1]` Bachriwindi dkk. (2019), `[A3]` Almais dkk. (2023), `[A4]` Kurniawan, Almais dkk. (2023), dan `[A6]` Almais dkk. (2025):

1. **Tahap 1 — SPK Web Weighted Product (WP):**
   - Pengelolaan master supplier, kriteria, bobot, dan skala penilaian secara **dinamis** (siap penyesuaian bobot/penambahan kriteria < 10 menit).
   - Perhitungan normalisasi bobot, Vektor S, Vektor V, peringkat, dan auto-labeling (`Layak`, `Dipertimbangkan`, `Tidak Layak`) dilakukan **per segmen jenis kopi** (`Arabika` vs `Robusta`) agar perbandingan harga per kg tetap adil.
2. **Tahap 2 — Sistem Prediksi Machine Learning (DT & BPNN) + Mode Pengguna:**
   - Hasil SPK dari minimal **60 alternatif supplier** (gabungan Arabika & Robusta) dijadikan dataset berlabel dengan fitur `coffee_type` + seluruh kriteria aktif dinamis (tanpa memasukkan Vektor S/V/rank untuk mencegah *data leakage*).
   - Perbandingan **Decision Tree** vs **Backpropagation Neural Network (`MLPClassifier` + `StandardScaler`)** pada rasio split `70:30` dan `80:20`, dilengkapi evaluasi metrik **per kelas** (*precision, recall, F1*) dan perbandingan terhadap **keputusan manual narasumber (minimal 10 data)**.
   - **Mode Pengguna Publik:** Pemilik warkop cukup menginput jenis kopi dan nilai kriteria (tanpa mengisi bobot) untuk memperoleh prediksi kelayakan langsung dari model aktif.

---

## Tech Stack

| Layer | Teknologi | Folder |
| :--- | :--- | :--- |
| **Web App & API Utama** | Next.js (App Router, TypeScript, Tailwind CSS) | `web/` |
| **Service Machine Learning** | Python FastAPI, scikit-learn, pandas, numpy, joblib | `ml-service/` |
| **Database Relasional (3NF)** | MySQL 8+ (14 entitas, 3NF, skala terpisah dari penilaian) | `database/` |
| **Dokumentasi & Diagram** | SRS v1.1 (`.docx`), Mermaid (Konteks, DFD Lv1, Use Case, ERD), Panduan Lapangan | `docs/` |

---

## Pembagian Modul Tim (3 Anggota)

| Anggota | NIM | Modul Utama | Branch Disarankan |
| :--- | :--- | :--- | :--- |
| Anggota 1 | `...0262` | Mesin SPK Weighted Product, Auto-Labeling, & Laporan PDF/CSV | `feat/spk-wp-report` |
| Anggota 2 | `240605110176` | Autentikasi (RBAC), Master Data Dinamis (Supplier, Kriteria, Bobot, Skala), & Import CSV | `feat/auth-master-data` |
| Anggota 3 | `...0048` | FastAPI ML Service (DT & BPNN), Evaluasi Per Kelas, Validasi Narasumber, & Mode Pengguna | `feat/ml-prediction-ui` |

---

## Struktur Repositori

```text
spk-supplier-kopi-warkop-mandiri/
├── database/
│   ├── schema.sql                             # Skema MySQL 8+ (14 tabel 3NF)
│   └── seed_baseline.sql                      # Data master awal (role, kriteria & skala baseline)
├── docs/
│   ├── SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx
│   ├── diagrams/
│   │   └── pemodelan-sistem.md                # Diagram Konteks, DFD Lv1, Use Case, ERD (Mermaid)
│   ├── panduan-validasi-warkop-mandiri.md     # Panduan wawancara lanjutan & form 10 data narasumber
│   ├── panduan-pengumpulan-data.md            # Pedoman survei 60–90 supplier nyata
│   ├── panduan-git-tim.md                     # Aturan branch, commit 2 minggu, & deklarasi AI
│   └── template-dataset-supplier.csv          # Template header CSV pengumpulan data nyata
├── web/                                       # Aplikasi Next.js (akan diinisialisasi di fase implementasi)
└── ml-service/                                # Microservice Python FastAPI untuk DT & BPNN
```

---

## Langkah Berikutnya
1. Lakukan kunjungan validasi lanjutan ke **Warkop Mandiri** menggunakan [`docs/panduan-validasi-warkop-mandiri.md`](docs/panduan-validasi-warkop-mandiri.md).
2. Kumpulkan **60–90 data supplier nyata** menggunakan [`docs/template-dataset-supplier.csv`](docs/template-dataset-supplier.csv) (lihat [`docs/panduan-pengumpulan-data.md`](docs/panduan-pengumpulan-data.md)).
3. Import [`database/schema.sql`](database/schema.sql) dan [`database/seed_baseline.sql`](database/seed_baseline.sql) ke MySQL lokal.
4. Mulai implementasi modul masing-masing pada branch terpisah sesuai [`docs/panduan-git-tim.md`](docs/panduan-git-tim.md).
