# Next.js · Warkop Mandiri

Mulai dari `../live.cmd` di Windows. Baca [peta modul](../docs/live-coding.md) untuk berpindah dari menu ke fungsi. `src/app/page.tsx` menentukan tampilan; `src/actions.ts` memeriksa peran sebelum menulis; `src/db.ts` membaca MySQL. `src/domain.ts` dan `src/individual.ts` bisa diuji tanpa database dengan `npm test`.

Pengecekan dari folder ini: `npm ci`, `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`. Untuk konfigurasi mandiri, gunakan variabel `MYSQL_*`, `ML_SERVICE_URL`, `ML_SERVICE_KEY`, `JWT_SECRET` seperti `.env.example`. Jangan gunakan hash placeholder di seed. Launcher menginisialisasi akun lokal sendiri.
