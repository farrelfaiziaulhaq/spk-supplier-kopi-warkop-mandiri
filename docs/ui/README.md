# Antarmuka Warkop Mandiri

Versi aktif menggunakan Next.js. Jalankan `demo.cmd` atau `live.cmd` di root proyek. Lihat [panduan v1.3](../Panduan-Pengguna-Warkop-Mandiri-v1.3.pdf) dan [peta komponen animasi](../../web/README.md).

[Halaman awal 3D](login-3d.webp) · [Beranda](beranda.webp) · [Ponsel](ponsel.webp) · [Beranda ponsel](beranda-ponsel.webp) · [Riset harga](riset-harga.webp)

[Model ML](model-ml.webp) · [Kelengkapan data](kelengkapan-ml.webp) · [Model ML di ponsel](model-ml-ponsel.webp)

[Peringkat otomatis](peringkat.webp) · [Peringkat di ponsel](peringkat-ponsel.webp) · [Riset di ponsel](riset-ponsel.webp)

## Arsip prototipe visual FR-10

Buka `index.html` langsung di browser, bersama folder `assets/`. Pilih **Usulan tim → Bandingkan**. Porsi kualitas naik 5 poin persentase dan stok turun 5 poin. Coba juga memasukkan bobot yang jumlahnya bukan 100; grafik memperlihatkan hasil normalisasi. Unduh CSV sebelum memuat ulang halaman.

Acuan berasal dari [`seed_baseline.sql`](../../database/seed_baseline.sql). Usulan tim berasal dari bagian 2.3 dokumen diskusi, belum dikonfirmasi pemilik. Kedua susunan bobot disalin ke prototipe agar bisa diuji luring. Angka 1–100 adalah batas kontrol prototipe. Saat integrasi Next.js, ambil kriteria aktif, batas dan konfigurasi dari server; render melalui komponen React. Simulasi tidak menyimpan keputusan narasumber atau menghasilkan peringkat WP.

## Pilihan visual dan interaksi

- **Identitas.** Ilustrasi kebun dan ranting kopi (`ranting.svg`) serta tanda daun (`mark.svg`) dibuat khusus untuk prototipe. Gunakan ilustrasi pada judul ruang kerja, bukan di belakang angka. [Referensi pendekatan ilustrasi kemasan kopi](https://perfectdailygrind.com/2026/08/designing-award-winning-coffee-packaging/).
- **Kontrol.** [React Aria Slider](https://react-spectrum.adobe.com/react-aria/Slider.html) dan [Base UI Slider](https://base-ui.com/react/components/slider) mendukung kontrol bernama dan akses keyboard. Pola yang diambil: geser untuk eksplorasi dan ketik untuk nilai presisi. Prototipe memakai kontrol HTML bawaan.
- **Grafik.** [Arc UI](https://uiarc.dev/components/donut-chart) dan [contoh donat aktif](https://www.shadcn.io/charts/pie-donut-active) menghubungkan bagian grafik dengan nilainya. Di sini, fokus di input ikut menyorot bagian SVG terkait. Di ponsel, persentase juga ada di sebelah label. Semua hasil tetap terbaca sebagai teks.
- **Gerak.** Sorotan 160 ms, perubahan komposisi 230 ms, batang perbandingan 320 ms. Saat menyeret, grafik mengikuti gerak tangan tanpa transisi tertunda. CSS `prefers-reduced-motion` mematikan transisi dan animasi, mengikuti prinsip [aksesibilitas Motion](https://motion.dev/docs/react-accessibility). Tidak diperlukan pustaka animasi saat runtime.

## Penerapan pada alur aplikasi inti

| Tahap | Keputusan untuk implementasi Next.js |
| --- | --- |
| Login dan beranda | Tampilkan tindakan utama sesuai peran. Saat data kosong, arahkan Admin ke impor CSV dan Penilai ke daftar penilaian yang tersedia. |
| Supplier dan impor | Terapkan pola [shadcn/ui + TanStack Table](https://ui.shadcn.com/docs/components/radix/data-table): filter jenis kopi, urutkan harga, tampilkan nomor baris dan alasan penolakan sebelum konfirmasi. |
| Penilaian | Ambil satuan, batas, dan rubrik dari kriteria aktif. Ikuti [W3C WAI](https://www.w3.org/WAI/tutorials/forms/notifications/): pesan koreksi di dekat kolom, ringkasan yang mengarahkan ke kesalahan pertama. |
| WP dan laporan | Pisahkan Arabika dan Robusta. Bandingkan acuan dengan simulasi pada segmen yang sama. Sertakan jenis kopi dan konfigurasi aktif di ekspor. |
| Evaluasi model | Bandingkan metrik per kelas pada split yang sama. Tampilkan hasil pembandingan keputusan narasumber di bagian tersendiri. |
| Prediksi publik | Form sesuai `feature_schema`, tanpa bobot. Jika belum ada model aktif, jelaskan statusnya sebelum pengguna mengisi form. |

## Aset lokal

- [Fraunces](https://fontsource.org/fonts/fraunces) untuk judul, `@fontsource-variable/fraunces@5.3.2`, dan [DM Sans](https://fontsource.org/fonts/dm-sans) untuk kontrol serta angka, `@fontsource-variable/dm-sans@5.3.1`. Keduanya WOFF2 Latin, SIL OFL 1.1.
- [Lucide](https://lucide.dev/license) dari `lucide-static@1.91.0`, ikon SVG (ISC/MIT). Teks lisensi tiap paket ada di `assets/*-LICENSE.txt`.
