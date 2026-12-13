# Panduan Kunjungan & Validasi Narasumber — Warkop Mandiri (Kota Malang)

Dokumen ini dipakai saat wawancara/validasi lapangan ke **Warkop Mandiri** agar seluruh bukti wajib dan parameter yang masih terbuka di **SRS v1.1 (Bagian 7.2)** terkunci secara sah sebelum implementasi.

---

## 1. Checklist Bukti Wajib Lapangan (Syarat Halaman 1 PDF UAS)
- [ ] **Nama lengkap narasumber** (pemilik Warkop Mandiri)
- [ ] **Nomor kontak aktif** (WhatsApp / telepon)
- [ ] **Alamat lengkap UMKM** (Warkop Mandiri, Kota Malang)
- [ ] **Foto kunjungan bersama narasumber** di lokasi Warkop Mandiri (minimal 2 foto jelas)
- [ ] **Surat keterangan atau lembar tanda tangan narasumber** (membuktikan wawancara, konfirmasi bobot, dan pengisian 10 keputusan manual benar-benar dilakukan)

---

## 2. Validasi Kriteria, Justifikasi Bobot, & Pedoman Skala (Poin 2 PDF)

Minta narasumber mengonfirmasi 5 kriteria baseline berikut dan catat **alasan praktisnya** (jangan dikarang tim):

| Kode | Kriteria | Jenis | Bobot Baseline | Satuan | Justifikasi dari Narasumber *(isi saat wawancara)* |
| :--- | :--- | :---: | :---: | :--- | :--- |
| C1 | Harga Biji Kopi per Kg | Cost | 30% | Rupiah | ... |
| C2 | Kualitas & Grade Biji | Benefit | 30% | Skala 1–5 | ... |
| C3 | Jarak / Kemudahan Kulakan | Cost | 15% | Km (min. 0,5 km) | ... |
| C4 | Ketersediaan Stok | Benefit | 15% | Skala 1–5 | ... |
| C5 | Minimal Pembelian (MOQ) | Cost | 10% | Kilogram | ... |

### Pertanyaan Konfirmasi Tambahan:
1. **Rentang Harga Wajar:** Berapa kisaran harga beli per kg yang dianggap murah, normal, dan mahal di Warkop Mandiri untuk **Arabika** vs **Robusta**?
2. **Pedoman Skala C2 (Kualitas 1–5):** Ciri fisik/rasa seperti apa yang membuat pemilik menilai biji kopi bernilai `1`, `2`, `3`, `4`, atau `5`?
3. **Pedoman Skala C4 (Stok 1–5):** Kondisi pasokan seperti apa yang masuk nilai `1` s.d. `5`?
4. **Definisi C3 (Jarak/Kemudahan Kulakan):** Apakah diukur dari jarak Google Maps (km) dari Warkop Mandiri ke lokasi supplier/tengkulak (mis. Dampit/Tirtoyudo/Malang)? *(Untuk supplier dalam jarak sangat dekat < 0,5 km atau kirim lokal, sepakati nilai batas bawah `0,5 km` agar rumus WP tidak error).*
5. **Aturan Kategori Kelayakan (3 Kelas):** Apakah pemilik setuju pembagian hasil peringkat per jenis kopi menjadi **Layak** (mis. 30–35% teratas), **Dipertimbangkan** (30–40% tengah), dan **Tidak Layak** (30–35% terbawah), atau ada ambang batas khusus yang diinginkan?

---

## 3. Lembar Keputusan Manual Narasumber — Minimal 10 Data (Wajib Poin 7 PDF)

Bawa daftar **10–15 profil supplier nyata** (kombinasi supplier eksisting/tengkulak yang dikenal pemilik + kandidat roastery/supplier pasar dengan profil jelas). Minta narasumber memutuskan secara manual **tanpa melihat hasil perhitungan aplikasi**:

| No | Kode Supplier | Jenis Kopi | Harga/kg (Rp) | Kualitas (1–5) | Jarak (km) | Stok (1–5) | MOQ (kg) | Keputusan Manual Narasumber *(Layak / Dipertimbangkan / Tidak Layak)* | Alasan Singkat Narasumber |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| 1 | SUP-001 | | | | | | | | |
| 2 | SUP-002 | | | | | | | | |
| 3 | SUP-003 | | | | | | | | |
| 4 | SUP-004 | | | | | | | | |
| 5 | SUP-005 | | | | | | | | |
| 6 | SUP-006 | | | | | | | | |
| 7 | SUP-007 | | | | | | | | |
| 8 | SUP-008 | | | | | | | | |
| 9 | SUP-009 | | | | | | | | |
| 10 | SUP-010 | | | | | | | | |
| 11 | SUP-011 *(cadangan)* | | | | | | | | |
| 12 | SUP-012 *(cadangan)* | | | | | | | | |

> **Tips untuk Pertanyaan Refleksi Laporan:** Jika nanti 1–2 keputusan manual narasumber berbeda dengan prediksi model ML, **jangan diubah secara paksa**. Catat alasannya secara jujur — kasus tersebut justru bernilai tinggi untuk menjawab pertanyaan refleksi tentang data yang paling sulit diklasifikasikan!

---

## 4. Blok Pengesahan Narasumber (Dapat Dicetak di Lembar Terakhir)

> Dengan ini saya menyatakan bahwa tim mahasiswa telah melakukan wawancara/observasi mengenai proses pemilihan supplier biji kopi pada **Warkop Mandiri, Kota Malang**, serta telah mengonfirmasi kriteria, bobot, dan keputusan pembanding pada lembar ini.
>
> - **Nama Narasumber:** ......................................................
> - **Jabatan / Usaha:** Pemilik Warkop Mandiri, Kota Malang
> - **Kontak (HP/WA):** ......................................................
> - **Tanggal:** ......................................................
> - **Tanda Tangan:** ......................................................
