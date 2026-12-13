# Demo dan live coding Warkop Mandiri

## Menjalankan dari laptop atau GitHub

1. Windows: masuk folder proyek, klik `live.cmd`. Untuk presentasi tanpa mengedit, klik `demo.cmd` sebagai gantinya. Jika MySQL ada di lokasi lain, set `MYSQL_BIN` ke folder `bin` MySQL. Instalasi pertama perlu internet.
2. Alternatif di GitHub: **Code → Codespaces → Create codespace** di branch aplikasi. Buka port 3000. Jika Codespace sudah ada, lanjutkan Codespace yang sama agar data tetap tersedia. Cek `.demo/live.log` bila gagal memulai.
3. Buka `.demo/akun.env` secara privat. Tiga baris pertama berisi akun. Jangan tampilkan file ini saat berbagi layar. Buka `http://127.0.0.1:3000` di laptop atau tautan port 3000 di Codespaces. Pada **Seleksi Supplier**, pilih **Masuk tim** lalu gunakan akun `admin` untuk semua menu, termasuk **Individu**. Akses **Prediksi publik** tersedia tanpa masuk.
4. Saat edit, `Ctrl+P` di VS Code → ketik nama file → `Ctrl+F` nama fungsi → ubah → `Ctrl+S`. Next.js memperbarui halaman, FastAPI memuat ulang `app/`. Jika perlu, muat ulang browser. Untuk menutup launcher di laptop tekan `Ctrl+C` lalu tunggu MySQL berhenti. Port lokal: 3000 web, 8000 ML, 3317 MySQL.

**GitHub Actions:** workflow `demo.yml` menyiapkan dependensi, membangun web, menguji aturan dan menjalankan tiga layanan serta Chromium. Runner ditutup setelah tes. Bukti: log `Demo Warkop Mandiri`. Codespaces dan Actions mengikuti izin dan kuota akun. Jangan hapus `.demo/` atau `ml-service/artifacts/` tanpa cadangan; kedua folder ini tidak disinkronkan lewat Git.

## Peta kode: mulai dari tugas yang diminta

| Pertanyaan dosen | Buka dan cari | Alur |
| --- | --- | --- |
| Ganti judul atau urutan menu | `web/src/app/page.tsx` → `titles`, `pages` | Nama tab → judul → komponen. Hak tulis juga diperiksa di `actions.ts` → `submit`. |
| Tambah tampilan rekap | `web/src/app/page.tsx` → `Workspace`, `Penilaian terbaru` | Data `items` adalah penilaian terakhir, `complete` sudah lolos validasi. |
| Ubah warna atau layout | `web/src/app/style.css` → `:root`, `.split`, `@media` | Simpan lalu cek layar sempit. |
| Ubah halaman awal | `web/src/app/access.tsx` → `slides`, `web/src/app/access.css` | Judul, foto, warna cahaya dan aksi tiap slide. Coba tombol panah, geser di ponsel, buka menu, lalu tekan Esc. |
| Uji Beranda | `web/src/app/page.tsx` → `Dashboard`, `web/src/app/dashboard.tsx` → `Progress` | Klik indikator, filter tabel Arabika/Robusta, lalu unduh **Templat CSV** dengan akun Admin. Setelah menambah C6, cek kolom baru pada templat. |
| Impor sekali dan lihat hasil | `web/src/import-csv.ts` → `planImport`, `web/src/actions.ts` → `write` | CSV lengkap menghitung WP dan membuka Peringkat. CSV dengan `mode=riset` membuka Riset harga. |
| Tunjukkan simulasi harga | `web/src/research.ts` → `researchData`, `web/src/app/research.tsx` | Admin atau Pimpinan dapat memilih segmen, mencari kode, memeriksa baris tertunda dan mengunduh hasil. Draf tidak masuk `latest`, `wp_results`, validasi atau pelatihan. |
| Cari peringkat | `web/src/app/ranking-list.tsx` → `RankingList` | Di Peringkat, ketik kode, nama atau jenis. Urutan dan V mengikuti kelompok asli. Reset mengembalikan semua hasil. CSV berisi seluruh peringkat, sedangkan Cetak mengikuti tampilan. Klik **perlu dicek** untuk membuka baris yang belum sebanding. |
| Periksa data ML | `web/src/app/model-inputs.tsx` → `web/src/import-csv.ts`, `ml-service/app/main.py` → `readiness` | Buka **Model ML**, cek fitur dan jumlah nilai per kriteria. Admin dapat mengunduh CSV semua supplier yang belum dinilai. Lengkapi nilai terverifikasi serta `narasumber_name`, `manual_label` dan `rationale` untuk keputusan asli pemilik. Impor berkas lengkap melalui **Impor CSV**. |
| Ubah gerakan biji kopi | `web/src/roast-layout.ts` → `beans`, `web/src/roast-scene.ts` → `render` | Koordinat dan ukuran biji, kedalaman kamera Three.js dan respons terhadap penunjuk. Tombol jeda membekukan posisi. |
| Anggota 1: tunjukkan WP | `web/src/domain.ts` → `normalize`, `rank` | Kelompokkan jenis → pangkat ±bobot → urutkan S → V → label. `app/reports.tsx` → `Ranking` mencetak dan mengekspor. |
| Anggota 2: ubah form | `web/src/app/forms.tsx` → `Fields`, `SupplierForm`, `CriterionForm` | `name` pada input → `actions.ts` → `records.ts` → transaksi MySQL di `db.ts`. |
| Tambah pemeriksaan nilai | `web/src/domain.ts` → `validValue` | Dipakai saat isi form, impor, WP, prediksi. Sesuaikan validasi `vector` di Python jika aturannya baru. |
| Isi C6 sekaligus | `web/src/supplement.ts` → `supplement` | Cocokkan kode supplier → isi detail yang kosong → batalkan transaksi bila ada kesalahan. |
| Anggota 3: ubah model | `ml-service/app/main.py` → `algorithms` | Ubah parameter, simpan, tunggu reload, latih ulang kedua algoritma. `train` memakai satu split bersama. |
| Telusuri prediksi | `web/src/app/page.tsx` → `Public` | `feature_schema` model aktif → `Fields` → `api/predict/route.ts` → `predict` di FastAPI. |
| Parameter NIM | `web/src/individual.ts` → `personal` | Rumus parameter → `app/individual.tsx` → `Profile`. Uji `npm --prefix web test`. |

**Latihan kecil:** di `Workspace` sebelum `return` beranda, tambahkan `const belumDinilai = suppliers.length - complete.length;`. Di bawah judul “Kesiapan penawaran” tambahkan `<p>Perlu dilengkapi: {belumDinilai}</p>`. Simpan dan bandingkan dengan jumlah supplier di tabel. Untuk menambah tindakan yang menulis ke database, gunakan `Action` pada form, beri `op` baru dan tambahkan `case` pada `write` di `actions.ts`. Baca izin di `submit` terlebih dahulu.

## Skenario dosen: ubah bobot atau tambah kriteria

**Sebelum demo:** konfirmasi skala dan bobot pemilik. Baseline v1.1 masih menggunakan kualitas 1–5. Usulan tim di halaman Bobot hanya simulasi hingga disimpan. Di **Beranda → Impor CSV**, pilih satu berkas dan periksa jumlah Arabika/Robusta sebelum menyimpan. Katalog atau draf tanpa nilai hanya mendaftarkan supplier. Untuk penilaian awal, gunakan templat terbaru dan isi seluruh kriteria aktif dengan nilai terverifikasi. Pertahankan kode, nama dan jenis. **Validasi** → masukkan minimal 10 jawaban asli pemilik untuk penilaian terakhir. Penilaian baru memiliki ID baru dan perlu keputusan terkait. Siapkan nilai tambahan yang terverifikasi untuk setiap supplier sebelum latihan C6.

1. **Bobot:** ubah satu angka → **Bandingkan** untuk simulasi → **Simpan acuan** jika memang diminta menerapkan. Poin dinormalisasi otomatis. Untuk perubahan bobot saja, langsung ke langkah 3.
2. **Kriteria:** tambah kode baru, tipe, batas, satuan, bobot dalam poin. Untuk `Scale`, daftarkan skornya. Buka **Penilaian → Lengkapi kriteria baru**, unduh CSV dua kolom, isi nilai nyata sesuai kode, unggah kembali. Keputusan yang sudah ada tetap merupakan pembanding awal; jangan mengklaim narasumber sudah menilai kriteria baru. Jika tidak tersedia bukti nilai tambahan, tunjukkan form dan laporkan kekurangannya.
3. **Peringkat** menampilkan WP harga otomatis pada demo baru (`web/src/demo-catalog.ts` → `researchData` → `Ranking`). Klik kartu jenis kopi dan ekspor CSV atau Cetak → Simpan sebagai PDF. Setelah penilaian lengkap, WP kelayakan dihitung otomatis saat nilai atau konfigurasi berubah. Model lama dinonaktifkan. Jika impor Admin memenuhi syarat, buka **Model ML** untuk hasil otomatis; langkah 4 bisa dipakai untuk mengulang eksperimen.
4. **Model ML** → pilih **Keduanya** (70:30 dan 80:20), isi Random state dan klik **Latih Decision Tree dan BPNN**. Tombol muncul untuk Admin jika ada ≥60 hasil WP pada beberapa kelas dan ≥10 keputusan terkait. Sebelumnya, grafik menunjukkan rencana pembagian. Tinjau confusion matrix, metrik per kelas dan kesesuaian pemilik, lalu **Aktifkan model** terpilih → **Prediksi**. Model baru menentukan kolom form publik. Waktu 10 menit harus diukur tim dengan data asli.

## Bagian individu dan berkas UAS

**Individu** → masukkan NIM lengkap (tombol akhiran untuk pilihan cepat) → pilih tiga penawaran dalam satu segmen. Pemeriksaan ini menghitung ulang hanya tiga alternatif tersebut. Mesin kelompok tetap dinamis; personalisasi PDF hanya memberi lima bobot C1–C5. Pelatihan individu memakai label WP kelompok dan parameter split/seed NIM. Catat dua UAT berbeda serta tautan commit sendiri; draf lokal dibedakan berdasarkan empat digit terakhir. Unduh CSV dan cetak lampiran dari browser yang sama. Tombol profil tidak membuat akun Git atau mengubah identitas commit.

Lengkapi sendiri foto hitungan tangan bertanggal, bukti kunjungan, jurnal, refleksi, kontribusi Git sesuai ketentuan dua minggu, deklarasi AI dan laporan 12–15 halaman. Ikuti [panduan Git tim](panduan-git-tim.md). Pengujian otomatis tidak menggantikan UAT tiap anggota.
