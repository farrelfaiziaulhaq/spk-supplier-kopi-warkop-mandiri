# Panduan Pengumpulan Dataset Nyata (Target 75–90 Supplier Biji Kopi)

> **Peringatan Integritas Akademik (Halaman 3 PDF UAS):** Dataset **tidak boleh** dibuat/digenerasi oleh AI. Seluruh baris data harus merupakan supplier atau penawaran biji kopi nyata yang dapat diverifikasi sumbernya.

---

## 1. Target Komposisi Data
- **Syarat minimal UAS:** 60 data alternatif.
- **Target ideal tim (3 orang):** **75–90 data alternatif nyata** (masing-masing anggota cukup mengumpulkan **25–30 data**), dibagi seimbang antara:
  - **Arabika:** ~40–45 supplier nyata
  - **Robusta:** ~40–45 supplier nyata
- **Kenapa target 75–90 dan seimbang?** Supaya pada split `80:20` (15–18 data uji) dan `70:30` (23–27 data uji), ketiga kelas (`Layak`, `Dipertimbangkan`, `Tidak Layak`) masing-masing punya sampel cukup di data uji sehingga *precision, recall, F1 per kelas* tidak bernilai nol.

---

## 2. Sumber Data Nyata yang Direkomendasikan
1. **Supplier Eksisting & Riwayat Warkop Mandiri (10–15 data):**
   - Tengkulak / supplier biji kopi dari Dampit, Tirtoyudo, atau roastery lokal Malang yang pernah/sedang digunakan atau dipertimbangkan oleh pemilik Warkop Mandiri.
2. **Roastery & Distributor Lokal Malang Raya & Jawa Timur (25–35 data):**
   - Cari melalui Google Maps, Instagram roastery Malang/Batu/Surabaya/Pasuruan/Jember/Dampit, dan katalog WhatsApp/pricelist resmi mereka.
3. **Toko Grosir Biji Kopi di Marketplace Resmi (35–45 data):**
   - Tokopedia / Shopee / Blibli (cari *roasted bean Arabika 1 kg* dan *roasted bean Robusta 1 kg* dari toko berbeda).
   - Catat tautan produk di kolom `source_url` sebagai bukti keaslian data!

---

## 3. Aturan Pengisian Kolom `template-dataset-supplier.csv`

| Kolom | Tipe & Aturan Wajib | Cara Pengukuran Objektif |
| :--- | :--- | :--- |
| `supplier_code` | Unik (`SUP-001`, `SUP-002`, ...) | Anggota 1: `SUP-001`–`SUP-030`, Anggota 2: `SUP-031`–`SUP-060`, Anggota 3: `SUP-061`–`SUP-090` |
| `supplier_name` | Teks unik | Nama roastery / tengkulak / toko supplier nyata (jangan duplikasi toko + jenis kopi yang sama) |
| `coffee_type` | `Arabika` atau `Robusta` | Wajib persis salah satu dari dua nilai ini |
| `address` | Teks | Kota / Kecamatan asal supplier |
| `phone` | Teks (opsional jika toko online) | Nomor WA/telepon atau isi `-` jika dari marketplace |
| `source_url` | Teks | Link toko marketplace / IG / Google Maps / `"Wawancara Warkop Mandiri"` |
| `c1_harga_per_kg` | Angka `> 0` (Rupiah) | Harga nyata per **1 kg** (jika kemasan 500 g, konversi × 2; jika 250 g, konversi × 4) |
| `c2_kualitas_1_5` | Bilangan bulat `1`–`5` | Sesuai rubrik `rating_scales` C2 (grade biji, ulasan pembeli/uji narasumber, konsistensi roast) |
| `c3_jarak_km` | Angka `>= 0.5` (km) | Jarak riil Google Maps dari Warkop Mandiri Kota Malang ke lokasi supplier (minimal `0.5`, **dilarang 0**) |
| `c4_stok_1_5` | Bilangan bulat `1`–`5` | Sesuai rubrik `rating_scales` C4 (status ready stock, jumlah stok tertera, kontinuitas) |
| `c5_moq_kg` | Angka `>= 0.5` (kg) | Minimal pembelian nyata dalam kg (mis. `1`, `2`, `5`, `10`; **dilarang 0**) |
| `notes` | Teks opsional | Catatan tambahan (asal single origin, proses wash/natural, dll.) |

---

## 4. Pengecekan Kualitas Sebelum Import CSV
- Pastikan tidak ada sel kosong di kolom numerik `c1` s.d. `c5`.
- Pastikan tidak ada nilai `<= 0` pada `c1`, `c3`, atau `c5`.
- Pastikan ada variasi profil supplier (ada yang murah tapi jauh/kualitas biasa, ada yang mahal tapi grade tinggi & dekat, ada yang MOQ tinggi) agar ketiga kelas `Layak`, `Dipertimbangkan`, `Tidak Layak` terwakili secara alami.
