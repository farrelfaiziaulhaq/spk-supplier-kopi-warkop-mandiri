# Next.js · Warkop Mandiri

## Tampilan gelap dan animasi

Logo tiga biji kopi, ikon Phosphor, foto makro dan kabut: [sumber dan lisensi](public/studio/kredit.txt). Foto makro menggantikan potongan kecil di tengah Beranda. `src/app/csv-upload.tsx` menampilkan hasil pemeriksaan sebelum konfirmasi. `src/import-csv.ts` memvalidasi ulang berkas saat menyimpan dalam transaksi.

`src/app/access.tsx` mengatur tiga slide: **Seleksi Supplier** membuka formulir masuk, **Prediksi Kelayakan** membuka mode publik, dan **Panduan Penilaian** menjelaskan satuan dan peringkat. Gunakan panah, indikator slide, atau geser layar. Tekan Esc untuk menutup dialog. [Motion](https://motion.dev/docs/react-animate-presence) mengatur transisi foto. Pencahayaan tiap slide dan tata letak ponsel ada di `src/app/access.css`.

`src/roast-layout.ts` menyimpan posisi awal, sudut dan ukuran biji. `src/roast-scene.ts` memuat foto transparan sebagai objek pada kamera perspektif [Three.js CSS3DRenderer](https://threejs.org/docs/#CSS3DRenderer). Gerakkan penunjuk di dekat biji untuk melihat responsnya. Gerak berhenti saat dijeda, dialog terbuka, atau tab tersembunyi. Dengan *Reduce Motion*, gambar statis tetap tampil tanpa memuat modul adegan.

`src/app/shell.tsx` memuat navigasi yang bisa diringkas. `src/app/dashboard.tsx` menampilkan progres, filter jenis kopi dan pintasan CSV untuk Admin. `src/app/beans.tsx` menggunakan komposisi `harvest` di Beranda dan `beans` di halaman masuk. Warna bersama ada di `src/app/style.css`. Pada halaman Model ML dan Prediksi, `src/app/coffee-cloud.tsx` menggambar titik dari `src/bean.ts` pada Canvas 2D dengan poster `cloud.webp` sebagai cadangan.

Foto ilustrasi dari Unsplash ([lisensi](https://unsplash.com/license)): [latte](https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5), [kopi dingin](https://images.unsplash.com/photo-1517959105821-eaf2591984ca), [kopi krim](https://images.unsplash.com/photo-1461023058943-07fcbe16d735), [biji di halaman awal](https://images.unsplash.com/photo-1447933601403-0c6688de566e), [biji di Beranda](https://images.unsplash.com/photo-1524350876685-274059332603), [penyangraian](https://images.unsplash.com/photo-1511537190424-bbbab87ac5eb) dan [penyeduhan](https://images.unsplash.com/photo-1442512595331-e89e73853f31). Foto studio dipotong, diwarnai, dan disimpan lokal dalam format WebP. Judul memakai [Inter Italic](public/studio/inter-LICENSE.txt) dari Fontsource. Foto ini bukan dokumentasi wawancara.

Mulai dari `../live.cmd` di Windows. Baca [peta modul](../docs/live-coding.md) untuk berpindah dari menu ke fungsi. `src/app/page.tsx` menentukan tampilan; `src/actions.ts` memeriksa peran sebelum menulis; `src/db.ts` membaca MySQL. `src/domain.ts` dan `src/individual.ts` bisa diuji tanpa database dengan `npm test`.

Pengecekan dari folder ini: `npm ci`, `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`. Untuk konfigurasi mandiri, gunakan variabel `MYSQL_*`, `ML_SERVICE_URL`, `ML_SERVICE_KEY`, `JWT_SECRET` seperti `.env.example`. Jangan gunakan hash placeholder di seed. Launcher menginisialisasi akun lokal sendiri.
