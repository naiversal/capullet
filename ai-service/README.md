# Sistem Analisis Sentimen & Rekomendasi Bisnis Kuliner

## 1. Permasalahan yang Diselesaikan
Pelaku usaha kuliner sering kali menerima ulasan pelanggan dalam jumlah besar dengan bahasa informal, singkatan/slang, variasi ejaan (seperti perulangan huruf), serta ungkapan negasi yang memengaruhi makna sentimen. Membaca dan mengelompokkan ulasan secara manual memakan waktu lama, sementara rekomendasi perbaikan menu atau layanan sering kali belum terstruktur.

Proyek ini membangun sistem klasifikasi sentimen ulasan pelanggan berbahasa Indonesia (dengan fokus evaluasi pada domain kuliner / *Food and Drink*) menggunakan *machine learning* berbasis TF-IDF + kamus normalisasi slang, yang dipadukan dengan **Google Gemini API** untuk menghasilkan ringkasan ulasan dan rekomendasi perbaikan bisnis secara otomatis.

## 2. Sumber Data, API, dan Library yang Digunakan

### Sumber Dataset
* **PRDECT-ID (Indonesian Emotion Classification Dataset):** [Kaggle - PRDECT-ID Dataset](https://www.kaggle.com/datasets/jocelyndumlao/prdect-id-indonesian-emotion-classification) — Digunakan sebagai korpus ulasan produk berbahasa Indonesia lintas kategori (termasuk kategori *Food and Drink*) dalam `dataset_sentimen_gabungan.csv`.
* **Bittersweet by Najla Customer Reviews Dataset:** [Mendeley Data - Bittersweet by Najla Dataset](https://data.mendeley.com/datasets/gxvc3n42rk/1) — Digunakan sebagai korpus spesifik ulasan pelanggan pada domain kuliner (*Food and Drink*) dalam `dataset_sentimen_gabungan.csv`.
* **Kamus Normalisasi Slang (`SLANG_DICT` / `slang_dict.json`):** Kamus normalisasi kata tidak baku, singkatan, istilah kuliner, dan variasi kata negasi yang disusun untuk proyek ini.

### API Eksternal
* **Google Gemini API (`gemini-3.5-flash-lite`):** Digunakan untuk merangkum poin ulasan positif/negatif dan menghasilkan 3 rekomendasi perbaikan bisnis kuliner secara otomatis berdasarkan hasil klasifikasi sentimen.

### Library & Framework
* **Pengolahan Data & Penyimpanan Artefak:** `pandas`, `re`, `json`, `joblib`
* **Machine Learning & Evaluasi:** `scikit-learn` (`TfidfVectorizer`, `MultinomialNB`, `LinearSVC`, `LogisticRegression`, `Pipeline`, `train_test_split`, `classification_report`, `accuracy_score`, `precision_recall_fscore_support`)
* **Generative AI SDK:** `google-genai`

## 3. Preprocessing Data & Pemodelan
Tahapan *preprocessing* (`clean_text`) diterapkan sebelum pelatihan maupun *inference*:
1. *Case folding* (mengubah teks menjadi huruf kecil).
2. Menghapus URL, *mention* (`@`), dan *hashtag* (`#`).
3. Menormalisasi karakter berulang berlebih (misalnya `enaaak` menjadi `enak`).
4. Menghapus tanda baca dan simbol non-alfanumerik.
5. Menormalisasi kata slang/singkatan menggunakan `SLANG_DICT` sambil mempertahankan kata negasi (seperti `tidak`, `bukan`, `belum`).

Dataset dibagi menggunakan *stratified split* **80:20** (`test_size=0.2`, `random_state=42`) berdasarkan kombinasi `sumber` dan `label`, lalu dievaluasi pada keseluruhan data uji maupun khusus kategori `Food and Drink`.

## 4. Perbandingan Model & Pemilihan Model Terbaik

| Model & Konfigurasi | Accuracy (Semua) | Precision (Macro) | Recall (Macro) | Macro-F1 (Semua) | Acc Kuliner | F1 Kuliner |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Multinomial NB (TF-IDF Unigram, `alpha=1.0`) | 92.50% | 92.46% | 92.50% | 92.48% | 91.34% | 89.21% |
| **Multinomial NB (TF-IDF Bigram, `alpha=0.5`)** | **94.67%** | **94.62%** | **94.77%** | **94.66%** | **93.14%** | **91.56%** |
| LinearSVC (TF-IDF Bigram, `C=0.5`) | 94.67% | 94.62% | 94.77% | 94.66% | 92.06% | 90.54% |
| Logistic Regression (TF-IDF Bigram, `C=1.5`) | 94.28% | 94.26% | 94.42% | 94.27% | 92.06% | 90.54% |

### Alasan Pemilihan Model Terbaik
Model **Multinomial Naive Bayes (TF-IDF Bigram, `ngram_range=(1, 2)`, `sublinear_tf=True`, `alpha=0.5`)** dipilih sebagai model terbaik karena:
* Mencapai performa tertinggi pada kategori kuliner (`Food and Drink`) dengan **Acc Kuliner 93.14%** dan **F1 Kuliner 91.56%**, melampaui `LinearSVC` dan `Logistic Regression` (92.06% / 90.54%).
* Memperoleh skor tertinggi secara keseluruhan (`Accuracy` **94.67%**, `Macro-F1` **94.66%**) serta menangkap konteks frasa/negasi *bigram* lebih baik dibandingkan konfigurasi *unigram* (`Macro-F1` 92.48%).
* Ringan, cepat dalam pelatihan maupun *inference*, dan menghasilkan artefak `model_sentimen_kuliner.joblib` yang siap dipakai untuk *serving* REST API.

## 5. Fitur Generatif AI & Serving REST API
* **Fitur Generatif AI (`analisis_ulasan_kuliner`):** Mengelompokkan ulasan hasil prediksi `model_sentimen_kuliner.joblib` menjadi sentimen positif dan negatif, lalu mengirim ringkasan serta daftar keluhan ke `gemini-3.5-flash-lite` untuk menghasilkan ringkasan ulasan dan 3 rekomendasi perbaikan usaha kuliner.
* **Artefak & REST API:** Model terbaik disimpan ke `model_sentimen_kuliner.joblib` dan kamus slang ke `slang_dict.json` agar dapat dimuat oleh layanan *backend* untuk melayani prediksi sentimen dan rekomendasi bisnis secara daring.
## 6. Menjalankan Layanan & Endpoint
```bash
cd ai-service
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt                   # scikit-learn dikunci 1.6.1 (versi saat model dilatih)
uvicorn api.main:app --host 127.0.0.1 --port 8000
```

**Keamanan (wajib sebelum online):**
- Isi environment `AI_SERVICE_KEY` dengan string acak panjang, dan isi **nilai yang sama** di `backend/.env`. Setiap request ke `/api/*` tanpa header `X-AI-Key` yang cocok ditolak (401), sehingga kuota Gemini tidak bisa dipakai orang lain.
- Biarkan `--host 127.0.0.1` agar port 8000 hanya bisa diakses dari server itu sendiri (backend), bukan dari internet.
- Layanan ini dipanggil backend (server ke server), jadi CORS tidak dibuka. Isi `AI_CORS_ORIGINS` hanya bila memang perlu dipanggil dari browser.

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| GET | `/health` | Cek layanan & nama model sentimen |
| POST | `/api/sentiment` | Body `{ "texts": ["...", "..."] }` (1–500 teks) → `{ model, results: [{ label, score, confidence }] }`. `score` = P(positif) − P(negatif) |
| POST | `/api/generate-description` | Generator deskripsi produk (butuh `GEMINI_API_KEY`; model bisa diganti lewat `GEMINI_MODEL`, bawaan `gemini-3.5-flash-lite`). Error Gemini dikembalikan sebagai pesan yang mudah dipahami: **429** kuota gratis habis, **503** kunci API tidak valid / layanan sibuk / belum dikonfigurasi, **502** jawaban AI tidak sesuai format. |

Backend (`backend/controllers/reviewController.js`) memanggil `/api/sentiment` setiap ada ulasan baru dan saat admin menekan tombol analisis. Bila keyakinan model < 0,6 (ulasan campuran) dan ulasan memiliki rating, label mengikuti rating. Bila layanan ini mati, backend otomatis memakai analisis leksikon cadangan (`leksikon-id-v1`).
