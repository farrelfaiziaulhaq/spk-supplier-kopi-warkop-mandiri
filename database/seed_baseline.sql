-- ============================================================================
-- SEED DATA MASTER BASELINE (TANPA DATA SUPPLIER SINTETIS)
-- Catatan: Data >= 60 alternatif supplier harus berasal dari pengumpulan data
-- nyata melalui fitur Import CSV (lihat docs/template-dataset-supplier.csv).
-- ============================================================================

USE spk_supplier_kopi;

-- 1. Roles (3 peran internal sesuai RBAC)
INSERT INTO roles (role_id, role_name, description) VALUES
  (1, 'Admin', 'Mengelola master data supplier, kriteria, bobot, skala, pelatihan ML, dan model aktif.'),
  (2, 'Penilai', 'Melakukan pemeriksaan dan menginput penilaian kualitas serta stok supplier biji kopi.'),
  (3, 'Pimpinan', 'Pemilik Warkop Mandiri; memantau dashboard, peringkat WP, evaluasi ML, dan ekspor laporan.');

-- 2. Akun pengembang awal (GANTI password_hash menggunakan bcrypt/Argon2 saat setup aplikasi!)
INSERT INTO users (user_id, role_id, full_name, username, email, password_hash, is_active) VALUES
  (1, 1, 'Admin Sistem', 'admin', 'admin@warkopmandiri.local', '$2b$12$REPLACE_WITH_REAL_BCRYPT_HASH_ADMIN', 1),
  (2, 2, 'Penilai Kualitas', 'penilai', 'penilai@warkopmandiri.local', '$2b$12$REPLACE_WITH_REAL_BCRYPT_HASH_PENILAI', 1),
  (3, 3, 'Pemilik Warkop Mandiri', 'pimpinan', 'pimpinan@warkopmandiri.local', '$2b$12$REPLACE_WITH_REAL_BCRYPT_HASH_PIMPINAN', 1);

-- 3. Lima Kriteria Baseline (SRS v1.1 Bagian 3.2.1)
INSERT INTO criteria (criterion_id, criterion_code, criterion_name, criterion_type, input_mode, unit, min_value, max_value, description, is_active) VALUES
  (1, 'C1', 'Harga Biji Kopi per Kg', 'Cost', 'Numeric', 'Rupiah', 1000.0000, NULL, 'Harga penawaran biji kopi per kilogram dalam Rupiah (semakin rendah semakin baik).', 1),
  (2, 'C2', 'Kualitas dan Grade Biji', 'Benefit', 'Scale', 'Skala 1-5', 1.0000, 5.0000, 'Penilaian mutu fisik, aroma, defect, dan konsistensi roasting biji kopi.', 1),
  (3, 'C3', 'Jarak / Kemudahan Kulakan', 'Cost', 'Numeric', 'Kilometer', 0.5000, NULL, 'Jarak lokasi supplier ke Warkop Mandiri di Kota Malang (minimal 0,5 km agar pangkat negatif WP valid).', 1),
  (4, 'C4', 'Ketersediaan Stok', 'Benefit', 'Scale', 'Skala 1-5', 1.0000, 5.0000, 'Kontinuitas dan kesiapan stok biji kopi saat dibutuhkan.', 1),
  (5, 'C5', 'Minimal Pembelian (MOQ)', 'Cost', 'Numeric', 'Kilogram', 0.5000, NULL, 'Jumlah pembelian minimum dalam kilogram (semakin kecil semakin fleksibel bagi UMKM).', 1);

-- 4. Skala Penilaian Terpisah (untuk kriteria berbasis skala: C2 dan C4)
-- Catatan: Pedoman deskriptif di bawah wajib dikonfirmasi ulang bersama narasumber Warkop Mandiri.
INSERT INTO rating_scales (criterion_id, scale_value, scale_label, scale_description, is_active) VALUES
  (2, 1.00, 'Sangat Kurang', 'Banyak biji pecah/cacat berat, aroma lemah/tengik, hasil seduh tidak konsisten.', 1),
  (2, 2.00, 'Kurang', 'Defect cukup banyak, ukuran biji tidak seragam, kualitas di bawah standar warkop.', 1),
  (2, 3.00, 'Cukup', 'Kualitas komersial standar, defect wajar, layak untuk menu harian.', 1),
  (2, 4.00, 'Baik', 'Biji bersih & seragam, aroma kuat, konsistensi roast stabil.', 1),
  (2, 5.00, 'Sangat Baik', 'Grade premium/specialty, defect minimal, aroma & rasa sangat konsisten.', 1),

  (4, 1.00, 'Sangat Sulit', 'Stok sering kosong dan pengiriman sering tertunda tanpa kepastian.', 1),
  (4, 2.00, 'Terbatas', 'Stok musiman, perlu pre-order lama atau sering kehabisan varian.', 1),
  (4, 3.00, 'Cukup Tersedia', 'Stok umumnya ada, sesekali butuh waktu tunggu 2-3 hari.', 1),
  (4, 4.00, 'Tersedia Stabil', 'Stok rutin tersedia sepanjang bulan dengan waktu tunggu singkat.', 1),
  (4, 5.00, 'Sangat Stabil', 'Stok selalu ready stock kapan pun dibutuhkan untuk restock mendadak.', 1);

-- 5. Konfigurasi Bobot Baseline Warkop Mandiri (30%, 30%, 15%, 15%, 10%)
INSERT INTO weight_configs (config_id, config_name, config_type, labeling_method, threshold_layak, threshold_dipertimbangkan, created_by, is_active) VALUES
  (1, 'Baseline Warkop Mandiri v1', 'Baseline', 'Quantile', NULL, NULL, 1, 1);

INSERT INTO weight_details (config_id, criterion_id, weight_value, justification) VALUES
  (1, 1, 0.300000, '[Isi justifikasi hasil wawancara narasumber Warkop Mandiri untuk bobot C1 Harga 30%]'),
  (1, 2, 0.300000, '[Isi justifikasi hasil wawancara narasumber Warkop Mandiri untuk bobot C2 Kualitas 30%]'),
  (1, 3, 0.150000, '[Isi justifikasi hasil wawancara narasumber Warkop Mandiri untuk bobot C3 Jarak 15%]'),
  (1, 4, 0.150000, '[Isi justifikasi hasil wawancara narasumber Warkop Mandiri untuk bobot C4 Stok 15%]'),
  (1, 5, 0.100000, '[Isi justifikasi hasil wawancara narasumber Warkop Mandiri untuk bobot C5 MOQ 10%]');
