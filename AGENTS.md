# AGENTS.md — Guardrails Arsitektur & Integritas untuk AI Coding Agent

Setiap AI coding agent (Antigravity, Claude Code, Codex, Copilot, OpenCode, dll.) yang bekerja di repositori ini **WAJIB** mematuhi seluruh aturan berikut tanpa pengecualian.

---

## 1. Sumber Kebenaran Tunggal (Source of Truth)
- Spesifikasi kebutuhan resmi: `docs/SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx`
- Skema database 3NF resmi (14 entitas): `database/schema.sql`
- Pemodelan diagram resmi: `docs/diagrams/pemodelan-sistem.md`
- Jangan pernah mengubah arsitektur, nama tabel, atau kontrak utama tanpa memperbarui dokumen acuan terkait.

---

## 2. Guardrails Integritas Akademik UAS (LARANGAN KERAS)
Berdasarkan ketentuan resmi UAS Sistem Informasi (Halaman 3):
- **DILARANG** membuat atau menggenerasi dataset supplier sintetis/palsu (≥ 60 data harus berasal dari pengumpulan nyata oleh tim).
- **DILARANG** mengisi `database/seed_baseline.sql` dengan `INSERT INTO suppliers` palsu.
- **DILARANG** menghasilkan perhitungan manual WP tulis tangan, jurnal kerja harian, atau jawaban pertanyaan refleksi atas nama mahasiswa.
- **BOLEH** membantu arsitektur, penulisan kode, unit test, debugging, refactoring, CI/CD, dan perbaikan bahasa dokumen — dan pengguna wajib mencatatnya di tabel deklarasi AI (`docs/panduan-git-tim.md`).

---

## 3. Invarian Arsitektur Wajib (Jangan Dilanggar!)

### A. Tech Stack & Batas Modul
- `web/` → **Next.js (App Router, TypeScript, Tailwind CSS)** untuk UI, Auth/RBAC, Master Data Dinamis, SPK WP, dan Ekspor Laporan.
- `ml-service/` → **Python FastAPI + scikit-learn + pandas + numpy + joblib** khusus untuk pelatihan, evaluasi, validasi narasumber, dan prediksi ML.
- `database/` → **MySQL 8.0+ (InnoDB, utf8mb4)** dengan 14 entitas 3NF.

### B. Aturan Database 3NF & Demo < 10 Menit
- Tabel `rating_scales` **WAJIB** tetap terpisah dari `assessments` dan `assessment_details`.
- Nilai penilaian disimpan secara **vertikal** di `assessment_details (assessment_id, criterion_id, numeric_value, scale_id)` — **JANGAN PERNAH** membuat kolom statis `c1, c2, c3, c4, c5` di tabel penilaian!
- Apabila `scale_id` terisi, `numeric_value` wajib disinkronkan dari `rating_scales.scale_value` di sisi server.
- Penambahan kriteria baru (`C6`, dst.) atau perubahan bobot melalui UI **wajib** langsung terbaca oleh:
  1. Mesin SPK WP,
  2. Pipeline pelatihan ML (`ml-service`), dan
  3. Form Mode Pengguna (dirender dinamis dari `ml_models.feature_schema`).

### C. Aturan Matematis SPK Weighted Product (WP)
- Normalisasi bobot: $w_j = W_j / \sum W_j$; pangkat $+w_j$ untuk `Benefit`, $-w_j$ untuk `Cost`.
- Seluruh kriteria bertipe `Cost` wajib divalidasi `> 0` (khusus `C3 Jarak >= 0.5 km`) sebelum pemangkatan.
- Perhitungan Vektor V, peringkat, dan auto-labeling (`Layak`, `Dipertimbangkan`, `Tidak Layak`) dijalankan **per segmen jenis kopi** (`coffee_type_scope`: `Arabika` terpisah dari `Robusta`).
- Pengurutan menggunakan presisi penuh; tie-break deterministik menggunakan `supplier_id ASC`.

### D. Aturan Machine Learning & Zero Data Leakage
- Algoritma yang dibandingkan: **Decision Tree (`DecisionTreeClassifier`)** vs **Backpropagation Neural Network (`MLPClassifier`)**.
- Fitur pelatihan **HANYA** `coffee_type` (ter-encode numerik) + seluruh nilai kriteria aktif (`criteria.is_active = 1`).
- **DILARANG KERAS** memasukkan `vector_s`, `vector_v`, `rank_position`, atau `eligibility_label` sebagai fitur input ML!
- Preprocessing (`StandardScaler` untuk BPNN) **WAJIB** berada di dalam `sklearn.pipeline.Pipeline` dan di-fit **hanya pada data latih** (`X_train`).
- Kedua algoritma dalam 1 perbandingan **WAJIB** memakai indeks `train_test_split` dan `random_state` yang identik (gunakan `stratify=y` bila memungkinkan).
- Setiap eksperimen wajib menyimpan: `confusion_matrix`, `accuracy`, metrik agregat, **metrik per kelas** (`per_class_metrics`), `feature_columns`, dan perbandingan terhadap `expert_validations` (≥ 10 keputusan manual narasumber).
- **Mode Pengguna Publik** dilarang menampilkan input bobot dan wajib menolak prediksi dengan pesan jelas jika belum ada model aktif (`ml_models.is_active = 1`).

### E. Keamanan & Git Hygiene
- Dilarang commit file `.env`, password plaintext, atau token.
- Semua query MySQL wajib menggunakan *parameterized queries*.
- Setiap perubahan kode wajib mengikuti format **Conventional Commits** (`CONTRIBUTING.md`) dan lulus `python scripts/verify_repo.py`.
