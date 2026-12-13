# Pemodelan Sistem — SPK WP & Prediksi Kelayakan Supplier Biji Kopi

Dokumen ini berisi seluruh diagram standar untuk **SRS v1.1** dan **Laporan UAS (12–15 halaman)** dalam format **Mermaid** (langsung tampil di GitHub, VS Code, atau dapat diekspor ke PNG/SVG via [mermaid.live](https://mermaid.live)).

---

## 1. Diagram Konteks (Context Diagram / DFD Level 0)

```mermaid
flowchart TB
    Admin["Admin"]
    Penilai["Penilai (Pemeriksa Kualitas)"]
    Pimpinan["Pimpinan (Pemilik Warkop Mandiri)"]
    Publik["Pengguna Publik (Mode Pengguna)"]

    Sistem(("0.0<br/>Sistem SPK Weighted Product &<br/>Prediksi Kelayakan Supplier<br/>Biji Kopi"))

    Admin -->|"Data supplier, CSV, kriteria,<br/>bobot, skala, parameter ML,<br/>data validasi narasumber"| Sistem
    Sistem -->|"Status master data, hasil WP,<br/>evaluasi DT vs BPNN, laporan"| Admin

    Penilai -->|"Data pemeriksaan & nilai<br/>kualitas/stok supplier"| Sistem
    Sistem -->|"Daftar supplier, referensi skala,<br/>riwayat penilaian"| Penilai

    Pimpinan -->|"Permintaan dashboard,<br/>peringkat, laporan & validasi"| Sistem
    Sistem -->|"Dashboard peringkat Arabika/Robusta,<br/>label kelayakan, evaluasi ML,<br/>laporan PDF/CSV"| Pimpinan

    Publik -->|"Jenis kopi & nilai kriteria<br/>penawaran baru (tanpa bobot)"| Sistem
    Sistem -->|"Prediksi kelayakan<br/>(Layak / Dipertimbangkan / Tidak Layak)"| Publik
```

---

## 2. Data Flow Diagram (DFD) Level 1

```mermaid
flowchart LR
    %% Entitas Eksternal
    Admin["Admin"]
    Penilai["Penilai"]
    Pimpinan["Pimpinan"]
    Publik["Pengguna Publik"]

    %% Proses (P1 - P7)
    P1(("P1<br/>Autentikasi &<br/>Manajemen Akses"))
    P2(("P2<br/>Manajemen<br/>Master Data & CSV"))
    P3(("P3<br/>Penilaian Supplier<br/>& Validasi Manual"))
    P4(("P4<br/>Perhitungan SPK WP<br/>& Auto-Labeling"))
    P5(("P5<br/>Pelatihan &<br/>Evaluasi ML"))
    P6(("P6<br/>Prediksi<br/>Mode Pengguna"))
    P7(("P7<br/>Pembuatan &<br/>Ekspor Laporan"))

    %% Data Store (D1 - D10)
    D1[("D1: users & roles")]
    D2[("D2: suppliers")]
    D3[("D3: criteria & weights")]
    D4[("D4: rating_scales")]
    D5[("D5: assessments")]
    D6[("D6: wp_results")]
    D7[("D7: ml_experiments")]
    D8[("D8: ml_models")]
    D9[("D9: audit_logs")]
    D10[("D10: expert_validations")]

    %% Aliran P1
    Admin & Penilai & Pimpinan -->|"Kredensial login"| P1
    P1 <-->|"Verifikasi akun & role"| D1

    %% Aliran P2
    Admin -->|"CRUD master & import CSV"| P2
    P2 <--> D2
    P2 <--> D3
    P2 <--> D4
    P2 -->|"Catat perubahan"| D9

    %% Aliran P3
    Penilai -->|"Input nilai pemeriksaan"| P3
    Admin -->|"Input keputusan manual (>=10)"| P3
    D2 & D4 -->|"Daftar supplier & skala"| P3
    P3 <--> D5
    P3 <--> D10
    P3 --> D9

    %% Aliran P4
    Admin -->|"Jalankan hitung WP / simulasi"| P4
    D2 & D3 & D5 -->|"Data supplier, bobot, nilai"| P4
    P4 -->|"Vektor S, V, ranking per jenis kopi & label"| D6
    P4 --> D9

    %% Aliran P5
    Admin -->|"Split 70:30 / 80:20, random_state"| P5
    D2 & D3 & D5 & D6 -->|"Dataset berlabel (fitur dinamis)"| P5
    D10 -->|"Label manual narasumber"| P5
    P5 -->|"Confusion matrix, metrik per kelas, agreement"| D7
    P5 -->|"Artefak model & feature_schema"| D8
    P5 --> D9

    %% Aliran P6
    Publik -->|"Input jenis kopi & kriteria"| P6
    D8 -->|"Model aktif & feature_schema"| P6
    P6 -->|"Label prediksi kelayakan"| Publik

    %% Aliran P7
    Pimpinan & Admin -->|"Permintaan laporan PDF/CSV"| P7
    D2 & D6 & D7 & D10 -->|"Data ranking, evaluasi ML, validasi"| P7
    P7 -->|"Laporan PDF & CSV"| Pimpinan
    P7 -->|"Laporan PDF & CSV"| Admin
```

---

## 3. Use Case Diagram

```mermaid
flowchart LR
    Admin(["Admin"])
    Penilai(["Penilai"])
    Pimpinan(["Pimpinan"])
    Publik(["Pengguna Publik"])

    subgraph Sistem["Sistem SPK WP & Prediksi Kelayakan Supplier Biji Kopi"]
        UC01(["UC-01/02: Login & Logout"])
        UC03(["UC-03/04: Kelola Supplier & Import CSV"])
        UC05(["UC-05/06/07: Kelola Kriteria, Bobot & Skala"])
        UC08(["UC-08: Melakukan Penilaian Supplier"])
        UC09(["UC-09/12: Hitung SPK WP & Simulasi Bobot"])
        UC10(["UC-10/11/19: Lihat Dashboard, Peringkat, Label & Harga"])
        UC13(["UC-13/14/16: Latih DT & BPNN (Split & Random State)"])
        UC15(["UC-15: Evaluasi Model (Confusion Matrix & Per-Kelas)"])
        UC20(["UC-20: Aktifkan Model ML Tervalidasi"])
        UC21(["UC-21: Input & Bandingkan Keputusan Manual Narasumber"])
        UC18(["UC-18: Unduh Laporan PDF / CSV"])
        UC17(["UC-17: Prediksi Supplier Baru (Mode Pengguna)"])
    end

    Admin --> UC01
    Admin --> UC03
    Admin --> UC05
    Admin --> UC09
    Admin --> UC13
    Admin --> UC15
    Admin --> UC20
    Admin --> UC21
    Admin --> UC18

    Penilai --> UC01
    Penilai --> UC08

    Pimpinan --> UC01
    Pimpinan --> UC10
    Pimpinan --> UC15
    Pimpinan --> UC21
    Pimpinan --> UC18

    Publik --> UC17
```

---

## 4. Entity Relationship Diagram (ERD) — 14 Entitas (3NF)

```mermaid
erDiagram
    ROLES ||--o{ USERS : "memiliki"
    USERS ||--o{ WEIGHT_CONFIGS : "membuat"
    USERS ||--o{ ASSESSMENTS : "menilai"
    USERS ||--o{ EXPERT_VALIDATIONS : "mencatat"
    USERS ||--o{ ML_EXPERIMENTS : "menjalankan"
    USERS ||--o{ AUDIT_LOGS : "menghasilkan"

    SUPPLIERS ||--o{ ASSESSMENTS : "dievaluasi_pada"
    CRITERIA ||--o{ WEIGHT_DETAILS : "dibobotkan_di"
    WEIGHT_CONFIGS ||--o{ WEIGHT_DETAILS : "berisi"
    CRITERIA ||--o{ RATING_SCALES : "memiliki_skala"

    ASSESSMENTS ||--o{ ASSESSMENT_DETAILS : "memiliki_detail"
    CRITERIA ||--o{ ASSESSMENT_DETAILS : "dinilai_pada"
    RATING_SCALES |o--o{ ASSESSMENT_DETAILS : "merujuk_skala"

    ASSESSMENTS ||--o{ WP_RESULTS : "menghasilkan"
    WEIGHT_CONFIGS ||--o{ WP_RESULTS : "digunakan_pada"
    ASSESSMENTS ||--o| EXPERT_VALIDATIONS : "divalidasi_manual"

    WEIGHT_CONFIGS ||--o{ ML_EXPERIMENTS : "sumber_label"
    ML_EXPERIMENTS ||--o{ ML_MODELS : "menghasilkan_model"

    ROLES {
        int role_id PK
        varchar role_name UK
        text description
    }

    USERS {
        int user_id PK
        int role_id FK
        varchar full_name
        varchar username UK
        varchar email UK
        varchar password_hash
        boolean is_active
        datetime created_at
    }

    SUPPLIERS {
        int supplier_id PK
        varchar supplier_code UK
        varchar supplier_name
        enum coffee_type
        text address
        varchar phone
        varchar source_url
        text description
        datetime created_at
    }

    CRITERIA {
        int criterion_id PK
        varchar criterion_code UK
        varchar criterion_name
        enum criterion_type
        enum input_mode
        varchar unit
        decimal min_value
        decimal max_value
        boolean is_active
    }

    WEIGHT_CONFIGS {
        int config_id PK
        varchar config_name
        enum config_type
        enum labeling_method
        decimal threshold_layak
        decimal threshold_dipertimbangkan
        int created_by FK
        boolean is_active
        datetime created_at
    }

    WEIGHT_DETAILS {
        int weight_detail_id PK
        int config_id FK
        int criterion_id FK
        decimal weight_value
        text justification
    }

    RATING_SCALES {
        int scale_id PK
        int criterion_id FK
        decimal scale_value
        varchar scale_label
        text scale_description
        boolean is_active
    }

    ASSESSMENTS {
        int assessment_id PK
        int supplier_id FK
        int assessed_by FK
        datetime assessment_date
        enum status
        text notes
    }

    ASSESSMENT_DETAILS {
        int detail_id PK
        int assessment_id FK
        int criterion_id FK
        decimal numeric_value
        int scale_id FK
    }

    WP_RESULTS {
        int wp_result_id PK
        int assessment_id FK
        int config_id FK
        enum coffee_type_scope
        decimal vector_s
        decimal vector_v
        int rank_position
        enum eligibility_label
        datetime calculated_at
    }

    EXPERT_VALIDATIONS {
        int validation_id PK
        int assessment_id FK
        varchar narasumber_name
        enum manual_label
        text rationale
        int recorded_by FK
        datetime validated_at
    }

    ML_EXPERIMENTS {
        int experiment_id PK
        int config_id FK
        enum algorithm_name
        int random_state
        decimal train_ratio
        decimal test_ratio
        int dataset_size
        varchar dataset_version
        json feature_columns
        decimal accuracy
        decimal precision_score
        decimal recall_score
        decimal f1_score
        json per_class_metrics
        json confusion_matrix
        decimal expert_agreement_rate
        json expert_comparison_json
        int executed_by FK
        datetime executed_at
    }

    ML_MODELS {
        int model_id PK
        int experiment_id FK
        varchar model_name
        enum algorithm_name
        varchar model_path
        varchar version
        json feature_schema
        boolean is_active
        datetime created_at
    }

    AUDIT_LOGS {
        bigint log_id PK
        int user_id FK
        varchar action
        varchar entity_name
        varchar entity_id
        json details
        datetime created_at
    }
```

### Ringkasan Bukti Normalisasi 3NF
- **1NF:** Tidak ada kolom majemuk/berulang (`c1, c2, ..., c5`); setiap nilai kriteria disimpan sebagai baris atomik di `assessment_details`.
- **2NF:** Tidak ada ketergantungan parsial; atribut deskriptif supplier (`suppliers`), kriteria (`criteria`), dan konfigurasi bobot (`weight_configs`) terpisah dari tabel relasi transaksi (`assessment_details`, `weight_details`).
- **3NF:** Tidak ada ketergantungan transitif; nama peran dipisah ke `roles`, referensi skala dipisah ke `rating_scales` (sesuai syarat wajib UAS), keputusan manual narasumber dipisah ke `expert_validations`, dan artefak model dipisah dari log eksperimen ke `ml_models`.
