# Capullet

![Status](https://img.shields.io/badge/Status-In%20Development-yellow)

**Capullet** adalah website toko online untuk UMKM **Capullet Pangan Lumintu** di Samarinda. Pelanggan dapat melihat katalog keripik, risol, dan minuman, lalu memesannya melalui keranjang belanja yang otomatis terkirim ke WhatsApp. Di sisi lain, admin dapat mengelola produk, pesanan, kegiatan, serta konten informasi usaha secara terpusat melalui panel admin.

> **Catatan:** Proyek ini masih dalam tahap pengembangan aktif (*Work in Progress*). Beberapa fitur masih dalam proses penyempurnaan dan struktur kode dapat berubah sewaktu-waktu.

## Fitur Utama

### Pelanggan
* **Katalog Produk:** Menampilkan daftar produk makanan ringan (keripik, risol) dan minuman lengkap dengan detail harga serta deskripsi.
* **Keranjang & Pemesanan WhatsApp:** Memudahkan pelanggan memilih beberapa produk sekaligus dan mengirimkan rekap pesanan langsung ke WhatsApp penjual.
* **Informasi Usaha & Kegiatan:** Menyajikan profil UMKM dan pembaruan kegiatan usaha.

### Admin
* **Manajemen Produk & Konten:** Menambah, mengubah, dan menghapus data produk maupun konten halaman secara terpusat.
* **Deskripsi Produk dengan AI:** Saat menambah/mengubah produk, admin bisa memilih menulis deskripsi sendiri atau membuatnya otomatis dengan AI (Google Gemini) dari nama, kategori, harga, dan bahan utama produk.
* **Pencatatan Pesanan:** Mengelola dan memantau data pesanan masuk dengan lebih rapi.
* **Ulasan & Sentimen:** Melihat ulasan pelanggan beserta hasil analisis sentimennya.

## Teknologi yang Digunakan

* **Frontend:** React, Vite, Tailwind CSS
* **Backend:** Node.js, Express
* **Database:** MySQL
* **AI Service:** Python, FastAPI, Google Gemini API

## Struktur Folder

```
capullet/
├── frontend/     # Website (React + Vite)          → http://localhost:5173
├── backend/      # REST API (Express + MySQL)      → http://localhost:5000/api
├── ai-service/   # Layanan AI (FastAPI + Gemini)   → http://localhost:8000
├── database/     # capullet.sql (struktur + data awal)
└── docs/         # Dokumentasi API
```

Ketiga bagian (frontend, backend, ai-service) berjalan **bersamaan di tiga terminal terpisah**.

---

## Prasyarat

Pastikan perangkat lunak berikut sudah terpasang:

| Perangkat lunak | Keterangan | Cek versi |
| :--- | :--- | :--- |
| **Node.js** 18 atau lebih baru (disarankan versi LTS) | Untuk frontend & backend | `node -v` |
| **Python** 3.10 atau lebih baru | Untuk ai-service. Saat instalasi di Windows, centang **"Add python.exe to PATH"** | `python --version` |
| **MySQL** | Bisa lewat XAMPP / Laragon | – |
| **Git** | Untuk clone & pull repositori | `git --version` |

Selain itu, siapkan **API key Google Gemini** (gratis) di [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Setiap anggota tim sebaiknya memakai API key masing-masing.

> Perintah di bawah ditulis untuk **PowerShell** (terminal bawaan VS Code di Windows). Pengguna macOS/Linux: lihat catatan di setiap langkah.

---

## Instalasi (cukup sekali)

### 1. Clone repositori

```powershell
git clone https://github.com/wahyuadttt/capullet.git
cd capullet
```

Sudah pernah clone sebelumnya? Cukup jalankan `git pull` di folder `capullet`, lalu lanjutkan langkah yang belum pernah kamu lakukan (biasanya langkah 4 dan 5).

### 2. Siapkan database MySQL

1. Nyalakan MySQL (di XAMPP: klik **Start** pada MySQL).
2. Buka phpMyAdmin (`http://localhost/phpmyadmin`) → tab **Import** → pilih file `database/capullet.sql` → **Go**.

File ini otomatis membuat database bernama `capullet` beserta tabel dan data awalnya.

> ⚠️ `capullet.sql` diawali `DROP DATABASE IF EXISTS capullet`, jadi meng-import ulang akan **menghapus semua data lama** di database `capullet`.

### 3. Siapkan backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
cd ..
```

*(macOS/Linux: ganti `Copy-Item` dengan `cp`)*

Buka file `backend/.env` yang baru dibuat, lalu sesuaikan:

| Variabel | Isi |
| :--- | :--- |
| `DB_USER` / `DB_PASSWORD` | Akun MySQL kamu (XAMPP bawaan: `root` dengan password kosong) |
| `JWT_SECRET` | Ganti dengan teks acak yang panjang |
| `AI_SERVICE_URL` | `http://127.0.0.1:8000` — tulis `127.0.0.1`, **bukan** `localhost` (lihat bagian *Mengatasi Masalah*) |

> File `.env` berisi data rahasia dan **tidak ikut di-push** ke GitHub. Setiap anggota tim membuat `.env` sendiri.

### 4. Siapkan frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
cd ..
```

Nilai bawaan di `frontend/.env` sudah bisa langsung dipakai untuk development.

### 5. Siapkan AI service

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

*(macOS/Linux: ganti baris aktivasi dengan `source .venv/bin/activate`, dan gunakan `python3` bila `python` tidak dikenali)*

Folder `.venv` berisi library Python milik laptopmu sendiri dan **tidak ikut di-push** (sudah ada di `.gitignore`). Setiap anggota tim membuatnya sendiri dengan langkah di atas.

> Jika muncul error *"running scripts is disabled on this system"* saat aktivasi, jalankan sekali:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
> lalu ulangi perintah `.\.venv\Scripts\Activate.ps1`.

---

## Menjalankan Aplikasi (setiap kali)

Pastikan MySQL sudah menyala, lalu buka **tiga terminal** di VS Code (tombol **+** di panel Terminal). Semua perintah dijalankan dari folder utama `capullet`.

**Terminal 1 – AI service**

```powershell
cd ai-service
.\.venv\Scripts\Activate.ps1
$env:GEMINI_API_KEY="ISI_API_KEY_KAMU"
uvicorn api.main:app --reload --port 8000
```

*(macOS/Linux: `source .venv/bin/activate` lalu `export GEMINI_API_KEY="ISI_API_KEY_KAMU"`)*

Berhasil bila muncul `Uvicorn running on http://127.0.0.1:8000`. Dokumentasi & uji coba endpoint ada di http://localhost:8000/docs.

> `$env:GEMINI_API_KEY` hanya berlaku selama terminal itu terbuka. Agar tidak perlu mengetik ulang, simpan permanen dengan `setx GEMINI_API_KEY "ISI_API_KEY_KAMU"`, lalu tutup dan buka ulang VS Code. **Jangan pernah menulis API key di file yang di-commit.**

**Terminal 2 – Backend**

```powershell
cd backend
npm run dev
```

Berhasil bila muncul `✅ Capullet API berjalan di http://localhost:5000/api`.

**Terminal 3 – Frontend**

```powershell
cd frontend
npm run dev
```

Buka http://localhost:5173 di browser. Panel admin ada di http://localhost:5173/admin/login (akun admin sudah tersedia di `capullet.sql`; tanyakan kata sandinya ke tim).

### Mencoba fitur deskripsi AI

1. Login ke panel admin → **Produk** → tambah atau ubah produk.
2. Isi **Nama produk**, **Kategori**, **Harga**, dan (sebaiknya) **Bahan utama**.
3. Pada **Cara mengisi deskripsi**, pilih **Buat dengan AI** → klik **Buat deskripsi**.
4. Periksa/sunting hasilnya, lalu klik **Simpan**. Pilih **Tulis manual** bila ingin mengetik sendiri.

---

## Mengatasi Masalah

| Gejala | Penyebab & solusi |
| :--- | :--- |
| Terminal backend menampilkan `[ai-service] fetch failed`, atau muncul pesan *"Layanan AI tidak dapat dihubungi"* | AI service belum berjalan (jalankan Terminal 1), atau `AI_SERVICE_URL` di `backend/.env` masih `localhost`. Ganti menjadi `http://127.0.0.1:8000`, lalu restart backend (ketik `rs` di terminal nodemon). |
| Muncul pesan *"GEMINI_API_KEY belum dikonfigurasi di server"* | API key belum diisi di terminal AI service. Hentikan uvicorn (`Ctrl + C`), jalankan `$env:GEMINI_API_KEY="..."`, lalu jalankan uvicorn lagi. |
| Error dari Gemini (API key tidak valid, kuota habis, dsb.) | Lihat baris `ERROR GEMINI:` di terminal AI service untuk detailnya. |
| `python` tidak dikenali | Python belum terpasang / belum masuk PATH. Instal ulang Python dan centang **"Add python.exe to PATH"**, atau coba perintah `py`. |
| `uvicorn` tidak dikenali | Virtual environment belum aktif. Jalankan `.\.venv\Scripts\Activate.ps1` (pastikan berada di folder `ai-service`). |
| `❌ Gagal terhubung ke MySQL` | MySQL belum menyala, `capullet.sql` belum di-import, atau `DB_USER`/`DB_PASSWORD` di `backend/.env` salah. |
| Peringatan `JWT_SECRET belum diisi` | File `backend/.env` belum dibuat atau `JWT_SECRET` belum diisi (lihat langkah 3). |
| `git pull` gagal: *"Your local changes ... would be overwritten"* | Commit dulu perubahanmu (`git add .` → `git commit -m "..."`), lalu `git pull` lagi. |

---

Dikembangkan oleh **Tim Capstone A26-CS014**