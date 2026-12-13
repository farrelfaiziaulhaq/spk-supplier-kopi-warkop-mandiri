# Next.js · Warkop Mandiri

## Tampilan gelap dan animasi

`src/app/shell.tsx` memakai [Motion](https://motion.dev/docs/react-animate-presence) untuk pergantian gambar, paralaks dan indikator menu aktif. Referensi interaksi: [Aceternity Images Slider](https://ui.aceternity.com/components/images-slider), [Magic UI Particles](https://magicui.design/docs/components/particles) dan [navigasi Linear](https://linear.app/now/how-we-redesigned-the-linear-ui). Warna utama ada di `style.css`. `access.css` mengatur galeri dan layar akses publik.

`src/bean.ts` membentuk biji kopi dari titik parametrik. [Three.js](https://threejs.org/) menghitung koordinat, rotasi dan pencahayaan. `coffee-cloud.tsx` memproyeksikannya ke Canvas 2D tanpa mewajibkan WebGL. Opsi sistem *Reduce Motion* memakai poster lokal `cloud.webp`. Galeri dapat dijeda atau digeser dengan tombol panah saat fokus berada di galeri.

Foto ilustrasi lokal dari Unsplash ([lisensi](https://unsplash.com/license)): [penyangraian](https://images.unsplash.com/photo-1511537190424-bbbab87ac5eb), [biji kopi](https://images.unsplash.com/photo-1524350876685-274059332603), [penyeduhan](https://images.unsplash.com/photo-1442512595331-e89e73853f31). Foto ini bukan dokumentasi wawancara.

Mulai dari `../live.cmd` di Windows. Baca [peta modul](../docs/live-coding.md) untuk berpindah dari menu ke fungsi. `src/app/page.tsx` menentukan tampilan; `src/actions.ts` memeriksa peran sebelum menulis; `src/db.ts` membaca MySQL. `src/domain.ts` dan `src/individual.ts` bisa diuji tanpa database dengan `npm test`.

Pengecekan dari folder ini: `npm ci`, `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`. Untuk konfigurasi mandiri, gunakan variabel `MYSQL_*`, `ML_SERVICE_URL`, `ML_SERVICE_KEY`, `JWT_SECRET` seperti `.env.example`. Jangan gunakan hash placeholder di seed. Launcher menginisialisasi akun lokal sendiri.
