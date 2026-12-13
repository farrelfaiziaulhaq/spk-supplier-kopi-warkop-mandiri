# Panduan Kontribusi (`CONTRIBUTING.md`)

Dokumen ini mengatur tata cara berkontribusi bagi seluruh anggota tim pada repositori **SPK Weighted Product & Prediksi Kelayakan Supplier Biji Kopi (Warkop Mandiri)**.

---

## 1. Aturan Dasar Branch & Pull Request
1. **Dilarang push langsung ke `main`** setelah aturan proteksi branch aktif. Semua perubahan wajib melalui **Pull Request (PR)** dari branch fitur/perbaikan.
2. Konvensi penamaan branch:
   - Fitur modul baru: `feat/<nama-fitur>` (contoh: `feat/auth-master-data`, `feat/spk-wp-report`, `feat/ml-prediction-ui`)
   - Perbaikan bug: `fix/<nama-bug>`
   - Dokumentasi: `docs/<topik>`
   - Pengujian/UAT: `test/<skenario>`
3. Setiap PR wajib:
   - Mengisi seluruh bagian pada `.github/pull_request_template.md`.
   - Lulus seluruh pengecekan otomatis CI (`ci.yml`) berstatus **hijau**.
   - Mendapat minimal **1 persetujuan (Code Review)** dari anggota tim lain sebelum di-merge.

---

## 2. Format Commit (*Conventional Commits*)
Seluruh pesan commit wajib mengikuti standar **Conventional Commits** (digunakan otomatis oleh Release Please untuk membentuk `CHANGELOG.md`):

```text
<type>(<scope>): <ringkasan singkat imperatif>
```

| Type | Kapan Digunakan | Contoh |
| :--- | :--- | :--- |
| `feat` | Menambah fitur/endpoint/halaman baru | `feat(auth): add role-based middleware for admin, penilai, pimpinan` |
| `fix` | Memperbaiki bug atau validasi | `fix(wp): reject cost criterion values <= 0 before vector S` |
| `docs` | Dokumentasi, SRS, diagram, README | `docs(erd): update 14-table 3NF diagram with expert_validations` |
| `refactor` | Merapikan kode tanpa ubah perilaku | `refactor(ml): extract dynamic feature_schema loader` |
| `test` | Menambah unit test, integration test, atau bukti UAT | `test(wp): verify manual weights for NIM 240605110176` |
| `chore` | Konfigurasi build, CI, dependency, tooling | `chore(ci): add ruff linter and gitleaks secret scan` |

Scope yang disarankan: `auth`, `master`, `csv`, `wp`, `report`, `ml`, `predict`, `db`, `ui`, `ci`, `docs`, `uat`.

---

## 3. Standar Penulisan Kode (*Coding Style*)
- **Web (`web/` — Next.js / TypeScript):**
  - Gunakan TypeScript strict mode (`noImplicitAny`), ESLint, dan Prettier.
  - Gunakan parameterized query / ORM pada seluruh query MySQL (dilarang string interpolation SQL).
  - Jangan pernah hardcode jumlah atau nama kriteria (selalu baca dinamis dari tabel `criteria` & `ml_models.feature_schema`).
- **ML Service (`ml-service/` — Python / FastAPI):**
  - Format & lint menggunakan **Ruff** (`ruff check .`, `ruff format --check .`).
  - Wajib membungkus `StandardScaler` di dalam `sklearn.pipeline.Pipeline` agar hanya di-fit pada data latih (*zero data leakage*).
  - Semua eksperimen wajib mencatat `random_state`, rasio split, metrik agregat & **per kelas**, serta `confusion_matrix`.
- **Database (`database/` — MySQL 8+):**
  - Pertahankan normalisasi **3NF** dan pemisahan `rating_scales` dari `assessments`/`assessment_details`.
  - Setiap perubahan struktur tabel wajib disertai pembaruan `database/schema.sql` dan `docs/diagrams/pemodelan-sistem.md`.

---

## 4. Disiplin Commit UAS (2 Minggu)
- Setiap anggota wajib mengatur identitas Git sendiri (`git config user.name` & `git config user.email`).
- Sebarkan minimal **10 commit kecil yang bermakna selama 2 minggu** atas nama masing-masing anggota.
- Pastikan fitur individual masing-masing anggota tercatat jelas pada riwayat commit.

---

## 5. Verifikasi Sebelum Membuka PR
Jalankan skrip verifikasi lokal sebelum push:
```bash
python scripts/verify_repo.py
```
Pastikan tidak ada file `.env`, password asli, atau data rahasia yang ikut ter-stage (`git status`).
