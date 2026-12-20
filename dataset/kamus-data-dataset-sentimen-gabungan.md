# Kamus Data: `dataset_sentimen_gabungan.csv`

## 1. Informasi Umum Dataset

* **Nama File:** `dataset_sentimen_gabungan.csv`
* **Jumlah Baris (Observasi):** 6.470 baris
* **Jumlah Kolom (Variabel):** 5 kolom
* **Missing Values:** 0 (tidak ada nilai kosong pada seluruh kolom)
* **Duplikasi:** Seluruh `id` dan `text` bersifat unik (6.470 nilai unik)

---

## 2. Deskripsi Kolom

| Nama Kolom | Tipe Data | Nilai Kosong | Jumlah Unik | Deskripsi | Format / Nilai yang Mungkin |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `string` (`object`) | 0 | 6.470 | Pengenal unik (*primary key*) untuk setiap baris ulasan. Prefiks kode menunjukkan asal dataset. | `BS0001`–`BS1274` (Bittersweet by Najla, 1.172 baris); `PR0001`–`PR5298` (PRDECT-ID, 5.298 baris) |
| `text` | `string` (`object`) | 0 | 6.470 | Teks ulasan pelanggan dalam bahasa Indonesia. | Teks bebas (panjang 3–2.284 karakter; rata-rata 99,92 karakter; median 71 karakter) |
| `label` | `string` (`object`) / Kategorikal | 0 | 2 | Label kelas sentimen dari teks ulasan. | `positif`, `negatif` |
| `sumber` | `string` (`object`) / Kategorikal | 0 | 2 | Nama dataset atau sumber asal ulasan. | `PRDECT-ID`, `Bittersweet by Najla` |
| `kategori` | `string` (`object`) / Kategorikal | 0 | 29 | Kategori produk atau layanan dari ulasan yang diberikan. | 29 kategori produk (lihat rincian di bawah) |

---

## 3. Distribusi Nilai Kategorikal

### A. `label`

| Nilai | Jumlah | Persentase |
| :--- | :---: | :---: |
| `positif` | 3.436 | 53,11% |
| `negatif` | 3.034 | 46,89% |

### B. `sumber`

| Nilai | Jumlah | Persentase | Rentang `id` |
| :--- | :---: | :---: | :--- |
| `PRDECT-ID` | 5.298 | 81,89% | `PR0001` – `PR5298` |
| `Bittersweet by Najla` | 1.172 | 18,11% | `BS0001` – `BS1274` |

### C. `kategori` (29 Kategori)

| Kategori | Jumlah | Kategori | Jumlah |
| :--- | :---: | :--- | :---: |
| `Food and Drink` | 1.369 | `Body Care` | 196 |
| `Kids and Baby Fashion` | 200 | `Mother and Baby` | 196 |
| `Camera` | 200 | `Computers and Laptops` | 195 |
| `Phones and Tablets` | 200 | `Party Supplies and Craft` | 195 |
| `Women's Fashion` | 200 | `Kitchen` | 193 |
| `Men's Fashion` | 200 | `Automotive` | 192 |
| `Household` | 200 | `Sport` | 192 |
| `Books` | 199 | `Toys and Hobbies` | 191 |
| `Electronics` | 199 | `Office & Stationery` | 189 |
| `Health` | 199 | `Other Products` | 189 |
| `Beauty` | 199 | `Animal Care` | 188 |
| `Gaming` | 198 | `Tour and Travel` | 80 |
| `Movies and Music` | 198 | `Precious Metal` | 77 |
| `Carpentry` | 198 | `Property` | 40 |
| `Muslim Fashion` | 198 |  |  |

---

## 4. Contoh Data

| `id` | `text` | `label` | `sumber` | `kategori` |
| :--- | :--- | :--- | :--- | :--- |
| `BS0001` | Enak bangeet teksturnya krenyes | `positif` | Bittersweet by Najla | Food and Drink |
| `BS0002` | akhirnya sampe, coklat lebih dari satu hari dari jadwal pengirimannya. belum dicoba, lagi masuk kulkas dulu, semoga tidak mengecewakan, thank u seller | `positif` | Bittersweet by Najla | Food and Drink |
| `BS0003` | super crunchy kataifi nya, dan ga terlalu manis! Best | `positif` | Bittersweet by Najla | Food and Drink |

---

## 5. Statistik Panjang Teks (`text`)

* **Minimum:** 3 karakter
* **Kuartil 1 (25%):** 39 karakter
* **Median (50%):** 71 karakter
* **Kuartil 3 (75%):** 121 karakter
* **Maksimum:** 2.284 karakter
* **Rata-rata (Mean):** 99,92 karakter
* **Standar Deviasi:** 110,66 karakter