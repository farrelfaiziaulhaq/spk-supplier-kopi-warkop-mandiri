-- ============================================================================
-- SKEMA DATABASE 3NF (14 ENTITAS)
-- Sistem Pendukung Keputusan (WP) & Prediksi Kelayakan Supplier Biji Kopi (ML)
-- Studi Kasus : Warkop Mandiri, Kota Malang
-- RDBMS       : MySQL 8.0+ (InnoDB, utf8mb4)
-- Versi       : 1.1 (sesuai SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS spk_supplier_kopi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spk_supplier_kopi;

-- ----------------------------------------------------------------------------
-- 1. roles : Master peran pengguna (RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE roles (
  role_id INT AUTO_INCREMENT PRIMARY KEY,
  role_name VARCHAR(30) NOT NULL UNIQUE,
  description TEXT NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. users : Akun pengguna internal (Admin, Penilai, Pimpinan)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles(role_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. suppliers : Master alternatif supplier biji kopi (Arabika / Robusta)
-- ----------------------------------------------------------------------------
CREATE TABLE suppliers (
  supplier_id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_code VARCHAR(30) NOT NULL UNIQUE,
  supplier_name VARCHAR(150) NOT NULL,
  coffee_type ENUM('Arabika', 'Robusta') NOT NULL,
  address TEXT NULL,
  phone VARCHAR(30) NULL,
  source_url VARCHAR(255) NULL COMMENT 'Sumber verifikasi pasar/katalog jika kandidat eksternal',
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_suppliers_coffee_type (coffee_type)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. criteria : Master kriteria dinamis (siap tambah kriteria < 10 menit)
-- ----------------------------------------------------------------------------
CREATE TABLE criteria (
  criterion_id INT AUTO_INCREMENT PRIMARY KEY,
  criterion_code VARCHAR(10) NOT NULL UNIQUE,
  criterion_name VARCHAR(100) NOT NULL,
  criterion_type ENUM('Benefit', 'Cost') NOT NULL,
  input_mode ENUM('Numeric', 'Scale') NOT NULL DEFAULT 'Numeric',
  unit VARCHAR(30) NULL,
  min_value DECIMAL(15,4) NOT NULL DEFAULT 0.0001 COMMENT 'Menghindari nilai <= 0 pada pangkat negatif WP',
  max_value DECIMAL(15,4) NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. weight_configs : Header konfigurasi bobot & aturan auto-labeling
-- ----------------------------------------------------------------------------
CREATE TABLE weight_configs (
  config_id INT AUTO_INCREMENT PRIMARY KEY,
  config_name VARCHAR(100) NOT NULL,
  config_type ENUM('Baseline', 'Simulation') NOT NULL DEFAULT 'Baseline',
  labeling_method ENUM('Quantile', 'Threshold') NOT NULL DEFAULT 'Quantile',
  threshold_layak DECIMAL(12,6) NULL COMMENT 'Batas bawah Vektor V untuk Layak (jika metode Threshold)',
  threshold_dipertimbangkan DECIMAL(12,6) NULL COMMENT 'Batas bawah Vektor V untuk Dipertimbangkan',
  created_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_weight_configs_user
    FOREIGN KEY (created_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. weight_details : Nilai bobot per kriteria pada tiap konfigurasi
-- ----------------------------------------------------------------------------
CREATE TABLE weight_details (
  weight_detail_id INT AUTO_INCREMENT PRIMARY KEY,
  config_id INT NOT NULL,
  criterion_id INT NOT NULL,
  weight_value DECIMAL(12,6) NOT NULL,
  justification TEXT NULL COMMENT 'Justifikasi bobot dari narasumber Warkop Mandiri',
  CONSTRAINT uq_weight_config_criterion UNIQUE (config_id, criterion_id),
  CONSTRAINT chk_weight_positive CHECK (weight_value > 0),
  CONSTRAINT fk_weight_details_config
    FOREIGN KEY (config_id) REFERENCES weight_configs(config_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_weight_details_criterion
    FOREIGN KEY (criterion_id) REFERENCES criteria(criterion_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. rating_scales : Tabel skala penilaian TERPISAH dari transaksi penilaian
-- ----------------------------------------------------------------------------
CREATE TABLE rating_scales (
  scale_id INT AUTO_INCREMENT PRIMARY KEY,
  criterion_id INT NOT NULL,
  scale_value DECIMAL(10,2) NOT NULL,
  scale_label VARCHAR(100) NOT NULL,
  scale_description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT uq_scale_criterion_value UNIQUE (criterion_id, scale_value),
  CONSTRAINT chk_scale_positive CHECK (scale_value > 0),
  CONSTRAINT fk_rating_scales_criterion
    FOREIGN KEY (criterion_id) REFERENCES criteria(criterion_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. assessments : Header transaksi penilaian supplier
-- ----------------------------------------------------------------------------
CREATE TABLE assessments (
  assessment_id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  assessed_by INT NOT NULL,
  assessment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('Draft', 'Submitted', 'Approved') NOT NULL DEFAULT 'Submitted',
  notes TEXT NULL,
  CONSTRAINT fk_assessments_supplier
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_assessments_user
    FOREIGN KEY (assessed_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_assessments_supplier_date (supplier_id, assessment_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. assessment_details : Nilai tiap kriteria secara vertikal (3NF & dinamis)
-- Catatan 3NF: Jika scale_id diisi, aplikasi wajib menyinkronkan numeric_value
-- dari rating_scales.scale_value agar tidak terjadi anomali pembaruan.
-- ----------------------------------------------------------------------------
CREATE TABLE assessment_details (
  detail_id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT NOT NULL,
  criterion_id INT NOT NULL,
  numeric_value DECIMAL(15,4) NOT NULL,
  scale_id INT NULL,
  CONSTRAINT uq_assessment_criterion UNIQUE (assessment_id, criterion_id),
  CONSTRAINT chk_assessment_value_positive CHECK (numeric_value > 0),
  CONSTRAINT fk_assessment_details_assessment
    FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_assessment_details_criterion
    FOREIGN KEY (criterion_id) REFERENCES criteria(criterion_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_assessment_details_scale
    FOREIGN KEY (scale_id) REFERENCES rating_scales(scale_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. wp_results : Hasil perhitungan Weighted Product per segmen jenis kopi
-- ----------------------------------------------------------------------------
CREATE TABLE wp_results (
  wp_result_id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT NOT NULL,
  config_id INT NOT NULL,
  coffee_type_scope ENUM('Arabika', 'Robusta') NOT NULL COMMENT 'Segmen perhitungan Vektor V & peringkat',
  vector_s DECIMAL(24,12) NOT NULL,
  vector_v DECIMAL(24,12) NOT NULL,
  rank_position INT NOT NULL,
  eligibility_label ENUM('Layak', 'Dipertimbangkan', 'Tidak Layak') NOT NULL,
  calculated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_wp_assessment_config UNIQUE (assessment_id, config_id),
  CONSTRAINT fk_wp_results_assessment
    FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_wp_results_config
    FOREIGN KEY (config_id) REFERENCES weight_configs(config_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_wp_config_scope_rank (config_id, coffee_type_scope, rank_position)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. expert_validations : Keputusan manual narasumber (>= 10 data pembanding ML)
-- ----------------------------------------------------------------------------
CREATE TABLE expert_validations (
  validation_id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT NOT NULL,
  narasumber_name VARCHAR(100) NOT NULL,
  manual_label ENUM('Layak', 'Dipertimbangkan', 'Tidak Layak') NOT NULL,
  rationale TEXT NULL COMMENT 'Alasan praktis keputusan manual pemilik Warkop Mandiri',
  recorded_by INT NOT NULL,
  validated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_expert_assessment UNIQUE (assessment_id),
  CONSTRAINT fk_expert_validations_assessment
    FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_expert_validations_user
    FOREIGN KEY (recorded_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 12. ml_experiments : Rekam konfigurasi & hasil evaluasi ML (DT & BPNN)
-- ----------------------------------------------------------------------------
CREATE TABLE ml_experiments (
  experiment_id INT AUTO_INCREMENT PRIMARY KEY,
  config_id INT NOT NULL COMMENT 'Konfigurasi bobot WP sumber label dataset',
  algorithm_name ENUM('Decision Tree', 'BPNN') NOT NULL,
  random_state INT NOT NULL,
  train_ratio DECIMAL(5,2) NOT NULL,
  test_ratio DECIMAL(5,2) NOT NULL,
  dataset_size INT NOT NULL,
  dataset_version VARCHAR(50) NOT NULL,
  feature_columns JSON NOT NULL COMMENT 'Daftar fitur dinamis: ["coffee_type","C1",...]',
  accuracy DECIMAL(8,6) NOT NULL,
  precision_score DECIMAL(8,6) NOT NULL COMMENT 'Macro average precision',
  recall_score DECIMAL(8,6) NOT NULL COMMENT 'Macro average recall',
  f1_score DECIMAL(8,6) NOT NULL COMMENT 'Macro average F1-Score',
  per_class_metrics JSON NOT NULL COMMENT 'Precision, Recall, F1, Support per kelas',
  confusion_matrix JSON NOT NULL COMMENT 'Matriks 3x3 urutan [Layak, Dipertimbangkan, Tidak Layak]',
  expert_agreement_rate DECIMAL(8,6) NULL COMMENT 'Kesesuaian terhadap >=10 keputusan manual narasumber',
  expert_comparison_json JSON NULL COMMENT 'Detail perbandingan per data uji narasumber',
  executed_by INT NOT NULL,
  executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ml_experiments_config
    FOREIGN KEY (config_id) REFERENCES weight_configs(config_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_ml_experiments_user
    FOREIGN KEY (executed_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_ml_exp_algo_split (algorithm_name, train_ratio, random_state)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 13. ml_models : Metadata & skema fitur artefak model ML terlatih (.joblib)
-- ----------------------------------------------------------------------------
CREATE TABLE ml_models (
  model_id INT AUTO_INCREMENT PRIMARY KEY,
  experiment_id INT NOT NULL,
  model_name VARCHAR(100) NOT NULL,
  algorithm_name ENUM('Decision Tree', 'BPNN') NOT NULL,
  model_path VARCHAR(255) NOT NULL,
  version VARCHAR(30) NOT NULL,
  feature_schema JSON NOT NULL COMMENT 'Skema input dinamis untuk merender form Mode Pengguna',
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ml_models_experiment
    FOREIGN KEY (experiment_id) REFERENCES ml_experiments(experiment_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_ml_models_active (is_active)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 14. audit_logs : Pencatatan aktivitas perubahan sistem
-- ----------------------------------------------------------------------------
CREATE TABLE audit_logs (
  log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(100) NOT NULL,
  entity_name VARCHAR(100) NOT NULL,
  entity_id VARCHAR(50) NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_logs_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_audit_entity_time (entity_name, created_at)
) ENGINE=InnoDB;
