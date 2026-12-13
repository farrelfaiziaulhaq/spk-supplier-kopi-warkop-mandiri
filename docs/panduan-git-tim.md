# Panduan Kolaborasi Git Tim, Jurnal Harian, & Deklarasi AI

Dokumen ini memastikan kelompok memenuhi seluruh syarat proses pada **PDF UAS Sistem Informasi (Halaman 2–3)**:
- Minimal **10 commit tersebar selama 2 minggu**, **atas nama masing-masing anggota**.
- **Satu modul/fitur individual** tercatat atas nama sendiri di riwayat commit.
- **Jurnal kerja harian singkat** (3–5 baris per hari) ditulis langsung oleh mahasiswa.
- **Deklarasi penggunaan AI** di lampiran laporan (alat, tujuan, contoh prompt).

---

## 1. Pengaturan Identitas Git Tiap Anggota (Wajib Sebelum Commit Pertama)
Setiap anggota wajib mengatur nama & email GitHub miliknya sendiri agar kontribusi tercatat di riwayat commit:
```bash
git config user.name "Nama Lengkap Anggota"
git config user.email "email-terdaftar-di-github@example.com"
```

---

## 2. Pembagian Branch & Modul Utama

| Anggota | NIM | Branch Fitur | Modul & File Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| **Anggota 1** | `...0262` | `feat/spk-wp-report` | Mesin SPK WP per segmen jenis kopi, normalisasi bobot, Vektor S/V, auto-labeling, simulasi bobot, ekspor laporan PDF & CSV |
| **Anggota 2** | `240605110176` | `feat/auth-master-data` | Autentikasi & RBAC (3 role), CRUD Supplier + Import CSV, CRUD Kriteria/Bobot/Skala dinamis, Form Penilaian |
| **Anggota 3** | `...0048` | `feat/ml-prediction-ui` | FastAPI ML Service (`DecisionTreeClassifier`, `MLPClassifier` + `StandardScaler`), evaluasi per kelas, validasi 10 data narasumber, Mode Pengguna dinamis |

Alur kerja aman:
1. Selalu `git pull origin main` sebelum mulai bekerja.
2. Kerjakan fitur di branch masing-masing (`git checkout -b feat/...`).
3. Buat **commit kecil yang bermakna** setiap kali satu sub-tugas selesai (jangan menumpuk semua perubahan di 1 commit raksasa di hari terakhir!).
4. Buat Pull Request ke `main` setelah diuji.

---

## 3. Contoh Sebaran Commit 2 Minggu (Target >= 10 Commit / Anggota)

| Hari | Contoh Commit Kecil per Anggota |
| :--- | :--- |
| Hari 1–2 | Setup repo, revisi SRS v1.1, skema SQL 3NF, panduan validasi lapangan |
| Hari 3–4 | Inisialisasi Next.js / FastAPI, koneksi MySQL, seed data baseline |
| Hari 5–6 | Implementasi Auth/RBAC (A2), fungsi normalisasi & Vektor S/V (A1), endpoint `/train` DT (A3) |
| Hari 7–8 | CRUD Kriteria/Bobot/Skala (A2), auto-labeling & ranking per jenis kopi (A1), endpoint BPNN + `StandardScaler` (A3) |
| Hari 9–10 | Import CSV 60+ data nyata & form penilaian (A2), simulasi bobot NIM & UI hasil WP (A1), evaluasi per kelas & validasi 10 data narasumber (A3) |
| Hari 11–12 | Audit log & validasi input (A2), ekspor laporan PDF/CSV (A1), Mode Pengguna dinamis (A3) |
| Hari 13–14 | Integrasi penuh, simulasi demo ubah bobot/tambah kriteria < 10 menit, eksekusi UAT 6 skenario & perbaikan bug |

Format pesan commit yang disarankan (*Conventional Commits*):
- `docs: ...` (dokumentasi, SRS, diagram)
- `feat(auth): ...` / `feat(wp): ...` / `feat(ml): ...`
- `fix(...): ...`
- `test(uat): ...`

---

## 4. Template Jurnal Kerja Harian (Ditulis Sendiri oleh Mahasiswa, 3–5 Baris/Hari)
*(Dilarang dibuat oleh AI — catat sendiri di catatan pribadi/Google Docs untuk dilampirkan di laporan)*:
- **Tanggal:** ...
- **Yang dikerjakan:** ...
- **Kendala yang ditemui:** ...
- **Keputusan / solusi yang diambil:** ...

---

## 5. Template Tabel Deklarasi Penggunaan AI (Wajib di Lampiran Laporan)
Sesuai aturan halaman 3 PDF, setiap bantuan AI untuk memahami konsep, perancangan, debugging, atau perbaikan bahasa wajib dicatat:

| No | Tanggal | Alat AI | Tujuan Pemakaian | Ringkasan / Contoh Prompt | Bagian yang Tetap Dikerjakan Manual |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | 13-12-2026 | ... | Audit kesesuaian SRS terhadap ketentuan UAS, revisi struktur 3NF & diagram | *"Review SRS terhadap PDF UAS dan bantu susun skema SQL 3NF & panduan validasi"* | Wawancara Warkop Mandiri, pengumpulan 60+ data nyata, perhitungan manual tulis tangan, jurnal harian, refleksi |
