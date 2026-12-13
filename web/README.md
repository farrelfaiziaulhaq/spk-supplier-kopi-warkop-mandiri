# Web Application (Next.js + TypeScript + MySQL)

Direktori ini berisi aplikasi web utama yang menangani:
- **Autentikasi & RBAC** (`Admin`, `Penilai`, `Pimpinan`)
- **Master Data Dinamis** (`suppliers`, `criteria`, `weight_configs`, `weight_details`, `rating_scales`, Import CSV)
- **Penilaian Supplier & Validasi Manual Narasumber**
- **Mesin Perhitungan SPK Weighted Product** (per segmen jenis kopi Arabika/Robusta, auto-labeling, simulasi bobot)
- **Antarmuka Pelatihan/Evaluasi ML & Mode Pengguna Publik** (terhubung ke `ml-service/` via HTTP REST API)
- **Ekspor Laporan PDF & CSV**

## Rencana Inisialisasi
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir
```
Konfigurasi `.env.local`:
```env
DATABASE_URL="mysql://root:@localhost:3306/spk_supplier_kopi"
ML_SERVICE_URL="http://127.0.0.1:8000"
JWT_SECRET="ganti-dengan-secret-panjang"
```
