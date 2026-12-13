# Machine Learning Microservice (Python FastAPI + scikit-learn)

Direktori ini berisi layanan khusus Machine Learning yang dipanggil oleh aplikasi Next.js (`web/`):
- `POST /api/ml/train` — Melatih dan membandingkan **Decision Tree** dan **Backpropagation Neural Network (`MLPClassifier` + `StandardScaler` Pipeline)** menggunakan fitur dinamis (`coffee_type` + kriteria aktif) pada rasio split `70:30` atau `80:20` dengan `random_state` yang dapat dikonfigurasi.
- `POST /api/ml/evaluate-expert` — Membandingkan hasil prediksi model terhadap minimal **10 keputusan manual narasumber** (`expert_validations`).
- `POST /api/ml/predict` — Inferensi cepat untuk **Mode Pengguna Publik** menggunakan model aktif dan validasi `feature_schema`.
- `GET /api/ml/health` — Cek status layanan dan model aktif.

## Rencana Instalasi Lokal
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
