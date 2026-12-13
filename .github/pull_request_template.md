## Ringkasan Perubahan
<!-- Jelaskan singkat apa yang diubah dan mengapa perubahan ini dibutuhkan -->

## Referensi Issue & Modul
- Closes #<!-- nomor issue -->
- **Modul:** `[ ] Auth & Master Data (A2)` · `[ ] SPK WP & Laporan (A1)` · `[ ] ML & Mode Pengguna (A3)` · `[ ] Database / Docs / CI`
- **Tipe Perubahan:** `[ ] feat` · `[ ] fix` · `[ ] docs` · `[ ] refactor` · `[ ] test` · `[ ] chore`

## Checklist Arsitektur & Kualitas (Wajib)
- [ ] Pesan commit mengikuti standar **Conventional Commits** (`CONTRIBUTING.md`)
- [ ] Sudah menjalankan validasi lokal (`python scripts/verify_repo.py` / `.\scripts\check.ps1`)
- [ ] Tidak ada rahasia, `.env`, password plaintext, atau data supplier sintetis/palsu yang ikut ter-commit (`AGENTS.md`)
- [ ] Tidak melanggar normalisasi **3NF** dan tetap memisahkan `rating_scales` dari `assessments`
- [ ] Kriteria/bobot tetap **dinamis** (siap skenario demo < 10 menit tanpa hardcode 5 kriteria)
- [ ] *(Jika menyentuh ML)* Bebas **data leakage** (tidak memakai Vektor S/V/rank/label WP sebagai fitur; scaler di-fit hanya pada data latih)

## Bukti Pengujian / Screenshot
<!-- Lampirkan screenshot UI, output unit test, atau hasil eksekusi UAT -->
