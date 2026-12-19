# Sistem Analisis Sentimen & Rekomendasi Bisnis Kuliner

## 1. Permasalahan yang Diselesaikan
Pelaku usaha kuliner sering kali menerima ulasan pelanggan dalam jumlah besar dengan bahasa informal, singkatan/slang, variasi ejaan (seperti perulangan huruf), ungkapan negasi, serta ulasan campuran (memuat pujian sekaligus keluhan). Membaca dan mengelompokkan ulasan secara manual memakan waktu lama, sementara rekomendasi perbaikan menu atau layanan sering kali belum terstruktur.

Proyek ini membangun sistem klasifikasi sentimen 3 kelas (`positif`, `negatif`, `campuran`) khusus domain kuliner (*Food and Drink*) menggunakan *machine learning* berbasis TF-IDF + kamus normalisasi slang, yang dipadukan dengan **Google Gemini API** untuk audit ulasan ambigu/kontras, ringkasan ulasan, dan rekomendasi perbaikan bisnis secara otomatis.

## 2. Sumber Data, API, dan Library yang Digunakan

### Sumber Dataset
* **PRDECT-ID (Indonesian Emotion Classification Dataset):** [Kaggle - PRDECT-ID Dataset](https://www.kaggle.com/datasets/jocelyndumlao/prdect-id-indonesian-emotion-classification) — Disaring khusus kategori *Food and Drink* dalam `dataset_sentimen_gabungan.csv`.
* **Bittersweet by Najla Customer Reviews Dataset:** [Mendeley Data - Bittersweet by Najla Dataset](https://data.mendeley.com/datasets/gxvc3n42rk/1) — Korpus spesifik ulasan pelanggan pada domain kuliner (*Food and Drink*) dalam `dataset_sentimen_gabungan.csv`.
* **Kamus Normalisasi Slang (`SLANG_DICT` / `slang_dict.json`):** Kamus normalisasi kata tidak baku, singkatan, istilah kuliner, dan variasi kata negasi yang disusun untuk proyek ini.

Total data setelah penyaringan kategori `Food and Drink`, penghapusan nilai kosong, dan deduplikasi teks adalah **1.369 ulasan** dengan distribusi **955 `positif`**, **386 `negatif`**, dan **28 `campuran`**.

### API Eksternal
* **Google Gemini API (`gemini-3.5-flash-lite`):** Digunakan sebagai *guardrail* untuk mengaudit ulasan kontras/*low-confidence* ke dalam 3 kelas (`positif`, `negatif`, `campuran`), merangkum poin ulasan, serta menghasilkan 3 rekomendasi perbaikan bisnis kuliner secara otomatis.

### Library & Framework
* **Pengolahan Data & Penyimpanan Artefak:** `pandas`, `numpy`, `re`, `json`, `joblib`
* **Machine Learning & Evaluasi:** `scikit-learn` (`TfidfVectorizer`, `MultinomialNB`, `LogisticRegression`, `Pipeline`, `train_test_split`, `classification_report`, `accuracy_score`, `precision_recall_fscore_support`)
* **Generative AI SDK:** `google-genai`

## 3. Preprocessing Data & Pemodelan
Tahapan *preprocessing* (`clean_text`) diterapkan sebelum pelatihan maupun *inference*:
1. *Case folding* (mengubah teks menjadi huruf kecil).
2. Menghapus URL, *mention* (`@`), dan *hashtag* (`#`).
3. Menormalisasi frasa negasi ganda bermakna positif (seperti `tidak ada yang zonk` / `gak ada yg zonk` → `sangat bagus`) serta `tanpa berasa karet` → `tidak keras` sebelum tokenisasi.
4. Menormalisasi karakter berulang berlebih (misalnya `enaaak` menjadi `enak`).
5. Menghapus tanda baca dan simbol non-alfanumerik.
6. Menormalisasi kata slang/singkatan menggunakan `SLANG_DICT` / `slang_dict.json` (termasuk pembaruan istilah kuliner seperti `makyuss`, `juarakkk`, `doyan`, `jdi`, `semuaa`) sambil mempertahankan kata negasi.
7. Pelabelan 3 kelas (`campuran`) menggunakan kombinasi regex kata kontras (`KATA_KONTRAS_RE`), kata positif (`POS_RE`), dan kata negatif (`NEG_RE`).

Dataset dibagi menggunakan *stratified split* **80:20** (`test_size=0.2`, `random_state=42`, `stratify=df_food["label"]`) sehingga menghasilkan **274 data uji** (`191 positif`, `77 negatif`, `6 campuran`).

## 4. Perbandingan Model & Pemilihan Model Terbaik

| Model & Konfigurasi | Accuracy | Precision (Macro) | Recall (Macro) | Macro-F1 |
| :--- | :---: | :---: | :---: | :---: |
| Multinomial NB (TF-IDF Bigram, `alpha=0.5`) | 86.50% | 57.65% | 54.54% | 55.54% |
| **Logistic Regression (TF-IDF Trigram, `C=1.5`)** | **92.34%** | **83.99%** | **89.66%** | **86.54%** |

### Performa per Kelas (Logistic Regression — Data Uji `Food and Drink`)

| Kelas | Precision | Recall | F1-Score | Support |
| :--- | :---: | :---: | :---: | :---: |
| `campuran` | 0.7143 | 0.8333 | 0.7692 | 6 |
| `negatif` | 0.8276 | 0.9351 | 0.8780 | 77 |
| `positif` | 0.9778 | 0.9215 | 0.9488 | 191 |

### Alasan Pemilihan Model Terbaik
Model **Logistic Regression (TF-IDF Trigram, `ngram_range=(1, 3)`, `sublinear_tf=True`, `C=1.5`, `class_weight="balanced"`)** dipilih sebagai model terbaik karena:
* Unggul jauh pada seluruh metrik dibandingkan `MultinomialNB`, terutama pada kelas minoritas `campuran` dan `negatif` berkat `class_weight="balanced"` dan fitur *trigram*.
* Mencapai **Accuracy 92.34%** dan **Macro-F1 86.54%** pada subset khusus *Food and Drink* (`F1 campuran` **0.7692**, `F1 negatif` **0.8780**, `F1 positif` **0.9488**).
* Menghasilkan artefak `model_sentimen_kuliner.joblib` yang ringan dan mendukung `predict_proba` untuk mekanisme *threshold confidence* saat diintegrasikan dengan Gemini API.

## 5. Fitur Generatif AI & Serving REST API
* **Fitur Generatif AI (`analisis_ulasan_kuliner`):** Memprediksi ulasan dengan `model_sentimen_kuliner.joblib` ke dalam 3 kelas (`positif`, `negatif`, `campuran`). Ulasan yang mengandung kata kontras, memiliki *confidence* di bawah `0.78`, atau panjang ≤ 3 kata diaudit ulang oleh `gemini-3.5-flash-lite`. Selanjutnya daftar ulasan `negatif` dan `campuran` dikirim ke Gemini untuk menghasilkan ringkasan poin utama dan 3 rekomendasi perbaikan usaha kuliner.
* **Artefak & REST API:** Model terbaik disimpan ke `model_sentimen_kuliner.joblib` dan kamus slang ke `slang_dict.json` agar dapat dimuat oleh layanan *backend* (FastAPI/Flask) untuk melayani prediksi sentimen dan rekomendasi bisnis secara daring.