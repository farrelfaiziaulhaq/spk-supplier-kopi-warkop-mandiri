# Kebijakan Keamanan (`SECURITY.md`)

Dokumen ini menjelaskan standar keamanan sistem dan prosedur pelaporan celah keamanan untuk aplikasi **SPK Weighted Product & Prediksi Kelayakan Supplier Biji Kopi (Warkop Mandiri)**.

---

## 1. Standar Keamanan Wajib pada Aplikasi
1. **Autentikasi & Password Hygiene:**
   - Seluruh password pengguna wajib di-hash menggunakan **Argon2id** atau **bcrypt** (cost ≥ 12).
   - Dilarang keras menyimpan password plaintext, API key, JWT secret, atau kredensial database di dalam repositori. Gunakan `.env` / `.env.local` (sudah dikecualikan di `.gitignore`).
2. **Role-Based Access Control (RBAC):**
   - Seluruh endpoint administratif (`Admin`, `Penilai`, `Pimpinan`) wajib memverifikasi token sesi dan peran pengguna di sisi server (*server-side enforcement*).
   - **Mode Pengguna Publik** hanya boleh mengakses endpoint inferensi prediksi dan tidak boleh membaca data supplier internal, konfigurasi bobot, maupun endpoint CRUD/training.
3. **Perlindungan Input & Endpoint:**
   - Seluruh query MySQL wajib menggunakan *parameterized queries* / ORM untuk mencegah SQL Injection.
   - Validasi input ketat (tipe data, rentang nilai, menolak nilai `<= 0` untuk kriteria Cost, sanitasi XSS, dan proteksi CSRF).
   - Terapkan *rate limiting* pada endpoint publik Mode Pengguna (`POST /api/predict`).
4. **Audit Logging:**
   - Perubahan kriteria, bobot, konfigurasi eksperimen, dan aktivasi model ML wajib dicatat ke tabel `audit_logs`.
5. **Pemindaian Rahasia & Dependensi Otomatis:**
   - CI menjalankan **Gitleaks** pada setiap push & Pull Request untuk mendeteksi kebocoran rahasia.
   - **Dependabot** memantau kerentanan pustaka pada `web/`, `ml-service/`, dan GitHub Actions setiap minggu.

---

## 2. Pelaporan Celah Keamanan
Jika Anda menemukan celah keamanan, kebocoran kredensial, atau potensi bypass RBAC:
1. **Jangan** membuka Issue publik yang membeberkan detail eksploitasi atau kredensial.
2. Laporkan langsung melalui fitur **GitHub Security Advisories** (tab *Security → Advisories → New draft security advisory*) atau hubungi langsung maintainer repositori (`@farrelfaiziaulhaq`).
3. Jika kredensial tidak sengaja ter-commit:
   - Segera rotasi/cabut kredensial tersebut.
   - Bersihkan dari riwayat commit sebelum melakukan merge ke `main`.
