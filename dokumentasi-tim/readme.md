# Dokumentasi Analisis Data & Solusi Data Science — Capstone Project A26-CS014

**Nama UMKM:** Capullet Pangan Lumintu (Kuliner / F&B)  
**Tim Capstone:** A26-CS014 — Asah 2026 (Dicoding & GoTo)  
**Judul Proyek:** Pembuatan Sistem Katalog Pemesanan dan Digitalisasi Pencatatan Transaksi Penjualan & Belanja Bahan Baku  

---

## 1. Identifikasi Masalah UMKM dan Peran Data dalam Solusi

### A. Masalah Utama UMKM
Berdasarkan hasil wawancara bersama PIC UMKM Capullet Pangan Lumintu (*Utari Widyastuti*), ditemukan beberapa kendala operasional utama yang menjadi fokus penyelesaian tim:
1. **Pencatatan Transaksi Terakumulasi:** Rekapitulasi penjualan dan belanja bahan baku masih dilakukan secara manual di Excel dan digabungkan menjadi satu total keseluruhan tanpa rincian per item produk (misalnya tidak terpisah antara penjualan *mustofa usus*, *mustofa kulit*, *risol*, *sosis solo*, maupun aneka *es*).
2. **Ketidaktepatan Pengelolaan Bahan Baku:** Karena performa masing-masing produk dan pola musiman (seperti minuman es yang laris di bulan Juli–Oktober atau risol saat musim hujan) tidak tercatat secara spesifik, UMKM sering mengalami pembelian bahan baku berlebih (*overstock*) ketika daya beli sedang menurun.
3. **Ketiadaan Evaluasi Ulasan Pelanggan Secara Terstruktur:** Pemesanan yang sebelumnya tersebar di chat manual (WhatsApp, Instagram, Shopee, TikTok Shop) membuat umpan balik/ulasan pelanggan tidak terdokumentasi dengan baik untuk mengevaluasi kualitas rasa, porsi, atau kemasan produk.

### B. Peran Data dalam Solusi Tim
Data berperan sebagai fondasi utama dalam mengubah operasional manual UMKM menjadi pengambilan keputusan berbasis bukti (*data-driven decision making*):
- **Data Transaksi Terstruktur (Penjualan & Belanja per Produk):** Memisahkan pencatatan per item di database SQL sehingga dashboard admin dapat menampilkan margin, jumlah produk keluar, serta pengeluaran bahan baku secara spesifik per produk.
- **Data Ulasan Pelanggan (Analisis Sentimen):** Karena data primer ulasan dari UMKM belum tersedia secara terstruktur, tim memanfaatkan **dataset ulasan publik berbahasa Indonesia** yang telah melalui proses *data wrangling* untuk melatih model *Machine Learning* klasifikasi sentimen (Positif/Negatif). Model ini diintegrasikan ke dashboard admin agar UMKM dapat memantau kepuasan pelanggan secara otomatis saat ulasan baru masuk.

---

## 2. Perumusan Pertanyaan Bisnis

Untuk memastikan analisis data selaras dengan kebutuhan bisnis Capullet Pangan Lumintu, tim merumuskan pertanyaan bisnis berikut:

1. **Performa & Profitabilitas Produk:** Produk kategori apa (*frozen food*, makanan kering, atau minuman es) yang memiliki volume penjualan tertinggi dan kontribusi pengeluaran bahan baku paling besar?
2. **Pola Sentimen Pelanggan:** Bagaimana proporsi sentimen positif dan negatif pada ulasan kuliner berbahasa Indonesia, serta aspek apa saja (rasa, kemasan, pengiriman, atau harga) yang paling sering memicu keluhan pelanggan?
3. **Kesiapan Data untuk Rekomendasi Operasional:** Bagaimana hasil klasifikasi sentimen ulasan dan rekapitulasi transaksi per produk dapat digabungkan untuk membantu pemilik UMKM menentukan prioritas stok bahan baku?

---

## 3. Pengolahan dan Analisis Data untuk Menjawab Pertanyaan Bisnis

### A. Sumber Dataset
Sebagai bahan pelatihan model analisis sentimen dan simulasi analitik (mengingat data primer UMKM belum tersedia), digunakan dua dataset publik utama:
1. **PRDECT-ID (Indonesian Emotion Classification):** [Kaggle - PRDECT-ID](https://www.kaggle.com/datasets/jocelyndumlao/prdect-id-indonesian-emotion-classification) — Digunakan dengan memfilter kategori terkait makanan/minuman (*Food & Beverage*) dan memanfaatkan label sentimen/emosi.
2. **Dataset Ulasan Kuliner / Produk Indonesia:** [Mendeley Data](https://data.mendeley.com/datasets/gxvc3n42rk/1) — Digunakan untuk memperkaya kosakata ulasan kuliner lokal berbahasa Indonesia.
3. **Data Transaksi Dummy & Katalog Asli UMKM:** Data katalog produk asli dari *company profile* Capullet Pangan Lumintu yang dipadukan dengan simulasi data transaksi harian untuk pengujian fitur laporan dashboard.

### B. Proses Pengolahan & Analisis Data
Tahapan analisis yang dilakukan setelah proses *data wrangling* (pembersihan teks, penghapusan duplikat, normalisasi kata tidak baku/slang, dan penyeragaman label menjadi `Positif` dan `Negatif`):
1. **Exploratory Data Analysis (EDA) Teks Ulasan:**
   - Menghitung distribusi kelas sentimen (Positif vs. Negatif) untuk mendeteksi ketidakseimbangan data (*class imbalance*).
   - Melakukan analisis frekuensi kata (*n-gram* / *WordCloud*) pada ulasan bersentimen negatif dan positif guna mengidentifikasi kata kunci keluhan maupun pujian utama pada produk kuliner.
2. **Analisis Transaksi Terpisah per Produk (Simulasi Dashboard):**
   - Melakukan agregasi data penjualan (kuantitas terjual & omzet) dan belanja bahan baku berdasarkan `product_id` dan periode waktu (harian/bulanan).
   - Menghitung selisih (*net margin* sederhana) per produk untuk mengidentifikasi produk dengan biaya bahan baku tinggi namun perputaran rendah.

### C. Ringkasan Hasil Analisis
- **Jawaban Pertanyaan Bisnis 1 (Performa Produk):** Pemisahan data transaksi per `product_id` berhasil memetakan secara jelas produk mana yang menyumbang perputaran tercepat (*fast-moving*) dan mana yang menyerap biaya bahan baku terbesar. Pada simulasi data, pemisahan kategori memudahkan pemantauan tren musiman (misalnya lonjakan kategori minuman es pada bulan tertentu).
- **Jawaban Pertanyaan Bisnis 2 (Pola Sentimen Kuliner):** Dari hasil analisis dataset ulasan publik kuliner berbahasa Indonesia:
  - **Ulasan Positif** umumnya didominasi oleh kata kunci terkait *rasa enak*, *renyah/gurih*, *pengiriman cepat*, dan *kemasan rapi/aman*.
  - **Ulasan Negatif** paling sering dipicu oleh *produk rusak/basi/melempem saat diterima*, *porsi tidak sesuai*, *kemasan bocor*, serta *keterlambatan respon/pengiriman*.
- **Jawaban Pertanyaan Bisnis 3 (Integrasi Analitik):** Penggabungan label sentimen otomatis dari REST API AI dengan rekapitulasi penjualan di dashboard memberikan pandangan menyeluruh—bukan hanya *berapa banyak* produk yang terjual, tetapi juga *bagaimana persepsi* pelanggan terhadap produk tersebut.

> **Catatan Keterbatasan Data:** Karena analisis sentimen menggunakan dataset publik dan laporan awal menggunakan data transaksi dummy, pola spesifik pelanggan Capullet Pangan Lumintu baru akan tercermin secara akurat 100% setelah UMKM rutin menginput data riil di dashboard.

---

## 4. Temuan dan Rekomendasi Bisnis

Berikut adalah temuan utama beserta rekomendasi praktis yang langsung relevan dengan solusi aplikasi web Capullet Pangan Lumintu:

| No | Temuan Utama | Rekomendasi Bisnis untuk UMKM | Keterkaitan dengan Solusi Aplikasi |
| :--- | :--- | :--- | :--- |
| 1 | Pencatatan akumulatif sebelumnya menyamarkan produk yang mengalami penurunan minat, sehingga memicu *overstock* bahan baku. | Lakukan pencatatan penjualan dan belanja bahan baku **secara harian per item produk** dan evaluasi rekapitulasi setiap akhir minggu sebelum belanja stok baru. | Didukung penuh oleh **Dashboard Admin (Form Input Penjualan & Belanja per Produk)** yang ramah digunakan lewat HP. |
| 2 | Pada ulasan kuliner online, sentimen negatif paling banyak disebabkan oleh kualitas kemasan (bocor/rusak) dan ketahanan produk (melempem/basi). | Prioritaskan pengecekan ulang standar *packaging* terutama untuk produk kering (*mustofa usus/kulit*) dan *frozen food* (*risol/sosis solo*) agar tetap renyah dan aman. | Admin dapat menginput ulasan pelanggan ke fitur **Analisis Sentimen** di dashboard untuk mendeteksi keluhan kualitas secara dini. |
| 3 | Pemesanan manual via chat sering menimbulkan salah catat varian/jumlah yang berujung pada komplain pelanggan. | Arahkan pelanggan dari Instagram/TikTok/WhatsApp untuk memilih menu melalui tautan katalog digital agar detail pesanan seragam. | Didukung oleh fitur **Katalog Produk, Keranjang Belanja, dan Checkout Redirect ke WhatsApp** dengan format pesan terstruktur. |
| 4 | Deskripsi produk yang kurang informatif membuat pelanggan sering bertanya ulang mengenai komposisi/bahan sebelum membeli. | Gunakan deskripsi produk yang jelas, menarik, dan mencantumkan bahan utama pada setiap item katalog. | Didukung oleh fitur **Generator Deskripsi Produk Otomatis (Gen AI)** pada halaman manajemen katalog admin. |