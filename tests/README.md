# Direktori Pengujian (`tests/`)

Seluruh pengujian otomatis dan dokumentasi hasil **User Acceptance Testing (UAT)** disimpan terstruktur di direktori ini sesuai **SRS v1.1 Bagian 6**:

```text
tests/
├── unit/          # Unit test rumus WP (normalisasi, Vektor S/V, validasi Cost > 0) & ML pipeline
├── integration/   # Pengujian kontrak API Next.js <-> MySQL <-> FastAPI ML Service
└── uat/           # Bukti eksekusi 6 skenario UAT individual (UAT-01 s.d. UAT-06) & FT-01..FT-22
```

## Ringkasan Cakupan Uji Wajib
1. **Verifikasi WP Individual (3 NIM):**
   - Anggota 1 (`...0262`): `w = (1, 3, 7, 3, 3)`
   - Anggota 2 (`...0176`): `w = (1, 2, 8, 7, 2)`
   - Anggota 3 (`...0048`): `w = (1, 1, 5, 9, 4)`
2. **Verifikasi Pencegahan Data Leakage ML:** Pastikan `vector_s`, `vector_v`, `rank_position`, dan `eligibility_label` tidak pernah masuk ke `X_train` / `X_test`.
3. **Verifikasi Demo Dinamis < 10 Menit (`FT-22`):** Tambah kriteria baru (`C6`) di UI → hitung ulang WP → retrain & aktifkan model → Mode Pengguna otomatis menampilkan input `C6`.
4. **Verifikasi Keputusan Manual Narasumber (`FT-21`):** Minimal 10 data pembanding dari Warkop Mandiri tercatat di `expert_validations` dan dihitung *agreement rate*-nya.
