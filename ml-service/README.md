# Machine Learning Microservice (Python FastAPI + scikit-learn)

Direktori ini berisi layanan khusus Machine Learning yang dipanggil oleh aplikasi Next.js (`web/`):
- `POST /api/ml/train` — Melatih dan membandingkan **Decision Tree** dan **Backpropagation Neural Network (`MLPClassifier` + `StandardScaler` Pipeline)** menggunakan fitur dinamis (`coffee_type` + kriteria aktif) pada rasio split `70:30` atau `80:20` dengan `random_state` yang dapat dikonfigurasi.
- `POST /api/ml/evaluate-expert` — Membandingkan hasil prediksi model terhadap minimal **10 keputusan manual narasumber** (`expert_validations`).
- `POST /api/ml/predict` — Inferensi cepat untuk **Mode Pengguna Publik** menggunakan model aktif dan validasi `feature_schema`.
- `GET /api/ml/readiness` — Diagnostik internal: konfigurasi, fitur aktif, nama estimator, populasi kelas WP dan jumlah keputusan terkait. Tidak memanggil `fit`.
- Dengan `both_ratios: true` pada `/api/ml/train`, `comparisons` menyiapkan dua pembagian, masing-masing untuk dua estimator baru. Keempat eksperimen, evaluasi pemilik dan referensi artefak disimpan dalam satu transaksi. Tanpa opsi ini, `train_percent` tetap berlaku untuk percobaan satu rasio dan NIM.
- `GET /api/ml/health` — Cek status layanan dan model aktif.

## Instalasi lokal

`demo.cmd` dan `live.cmd` mengatur lingkungan otomatis. Untuk menjalankan terpisah, atur `MYSQL_*` dan `ML_SERVICE_KEY` (acak minimal 32 karakter, sama dengan server Next.js) di `.env` root. Hanya kesehatan layanan yang dapat dibaca tanpa header internal. `app/main.py` memuat `schema`, `vector`, `dataset`, `algorithms`, `train`, `evaluate`, `predict`. Lihat [alur demo](../docs/live-coding.md).
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
