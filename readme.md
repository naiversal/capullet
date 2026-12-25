# Capullet

![Status](https://img.shields.io/badge/Status-Ready%20for%20Deployment-blue)

**Capullet** adalah website toko online untuk UMKM **Capullet Pangan Lumintu** di Samarinda. Pelanggan dapat melihat katalog keripik, risol, dan minuman, lalu memesannya melalui keranjang belanja yang otomatis terkirim ke WhatsApp. Di sisi lain, admin dapat mengelola produk, pesanan, penjualan, belanja bahan, ulasan, serta konten informasi usaha secara terpusat melalui panel admin. Ulasan pelanggan dianalisis sentimennya secara otomatis dengan model *machine learning* (Logistic Regression 3 kelas: positif, negatif, campuran).

> **Catatan:** Versi 1.0 sudah lengkap, teruji, dan **siap di-deploy** ke hosting milik UMKM. Susunan yang sudah diuji tim adalah frontend di **Vercel** serta backend, MySQL, dan AI service di **Railway**; langkah dan pengaturannya ada di bagian [Keamanan & Deploy](#keamanan--deploy). Database awal tidak berisi data contoh, jadi penjualan, belanja, dan pesanan mulai dari kosong.

## Fitur Utama

### Pelanggan
* **Katalog Produk:** Menampilkan daftar produk makanan ringan (keripik, risol) dan minuman lengkap dengan detail harga serta deskripsi.
* **Keranjang & Pemesanan WhatsApp:** Memudahkan pelanggan memilih beberapa produk sekaligus dan mengirimkan rekap pesanan langsung ke WhatsApp penjual.
* **Produk Terlaris:** Beranda menampilkan produk yang ditandai *Terlaris* oleh admin.
* **Ulasan Pembeli:** Beranda menampilkan 5 ulasan terbaik (positif, bintang 5, minimal 40 karakter) dengan tombol menuju semua ulasan Capullet di Google Maps. Pelanggan juga bisa menulis ulasan lewat website; ulasan itu tampil setelah ditinjau admin.
* **Informasi Usaha:** Halaman Tentang, Kontak (peta, jam buka, WhatsApp/Instagram), dan FAQ.
* **Kebijakan Privasi:** Halaman `/kebijakan-privasi` yang menjelaskan data apa yang dikumpulkan, tujuannya, dan cara meminta penghapusan data. Form checkout dan form ulasan menampilkan pemberitahuan singkat beserta tautannya. Isinya dapat diedit admin di **Konten toko → Privasi**.

### Admin
* **Dashboard:** Ringkasan penjualan & belanja (kartunya sekaligus menjadi pintasan), pesanan terbaru dengan tombol *Tambah pesanan*, stok menipis, dan grafik omzet 7 hari.
* **Manajemen Produk & Konten:** Menambah, mengubah, dan menghapus data produk maupun konten halaman secara terpusat, termasuk Info toko, Tentang, FAQ, dan isi Kebijakan Privasi.
* **Deskripsi Produk dengan AI:** Saat menambah/mengubah produk, admin bisa mengetik deskripsi sendiri atau menekan tombol **Buat dengan AI** di dalam kolom deskripsi untuk membuatnya otomatis (Google Gemini) dari nama, kategori, harga, dan bahan utama produk. Hasil AI diberi keterangan kecil dan bisa dibatalkan.
* **Pencatatan Pesanan:** Mengelola dan memantau data pesanan masuk dengan lebih rapi. Pesanan berstatus *selesai* otomatis tercatat sebagai penjualan.
* **Penjualan, Belanja Bahan & Laporan:** Mencatat penjualan langsung dan belanja bahan (format buku kas UMKM), lengkap dengan laporan penjualan, laporan belanja, dan grafik.
* **Ulasan & Sentimen:** Melihat ulasan pelanggan (dari website dan Google Maps) beserta hasil analisis sentimennya (**positif, negatif, atau campuran**) dari model Logistic Regression 3 kelas, dengan filter dan *pagination*.
* **Akun & Keamanan:** Halaman **Akun** untuk mengganti kata sandi (muncul peringatan selama kata sandi masih bawaan), serta **Log aktivitas** yang mencatat login, logout, dan setiap perubahan data oleh admin.
* **Riwayat AI:** Setiap pemakaian deskripsi AI dan analisis sentimen (berhasil maupun gagal) tersimpan di database beserta data yang dikirim, hasil, model, dan lama prosesnya, lengkap dengan ringkasan 30 hari terakhir.

## Teknologi yang Digunakan

* **Frontend:** React, Vite, Tailwind CSS, Axios (request ke API)
* **Backend:** Node.js, Express, Joi (validasi data)
* **Database:** MySQL
* **AI Service:** Python, FastAPI, scikit-learn (Logistic Regression TF-IDF 3 kelas, untuk analisis sentimen), Google Gemini API (untuk deskripsi produk)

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
| **Node.js** 20.9 atau lebih baru (disarankan versi LTS terbaru) | Untuk frontend & backend | `node -v` |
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

File ini otomatis membuat database bernama `capullet` beserta tabel, data awal, dan 30 ulasan Google Maps. Tidak perlu membuat database secara manual.

File ini **aman di-import berkali-kali**:
* Database & tabel hanya dibuat bila belum ada, jadi data yang sudah ada **tidak terhapus**.
* Data awal (admin, kategori, produk, FAQ, Tentang Kami, info toko) hanya diisi bila tabelnya masih kosong. Tidak ada data contoh; penjualan, belanja, dan pesanan mulai dari kosong.
* Database versi lama otomatis disesuaikan, dan ulasan Google tidak akan dobel.

> Ingin mengulang database dari nol? Hapus tanda `--` di depan baris `DROP DATABASE IF EXISTS capullet;` di bagian atas `capullet.sql`, import, lalu kembalikan tanda `--`-nya. ⚠️ Cara ini **menghapus semua data**.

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
| `JWT_SECRET` | Teks acak **minimal 32 karakter**. Buat dengan perintah di bawah tabel ini |
| `AI_SERVICE_URL` | `http://127.0.0.1:8000` — tulis `127.0.0.1`, **bukan** `localhost` (lihat bagian *Mengatasi Masalah*) |
| `AI_SERVICE_KEY` | Kunci rahasia antara backend & AI service (buat dengan cara yang sama). Simpan nilainya, karena **nilai yang sama** dipakai saat menjalankan AI service |

Membuat teks acak untuk `JWT_SECRET` dan `AI_SERVICE_KEY` (jalankan dua kali, satu untuk masing-masing):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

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
$env:AI_SERVICE_KEY="SAMA_DENGAN_AI_SERVICE_KEY_DI_BACKEND_ENV"
uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

*(macOS/Linux: `source .venv/bin/activate`, lalu `export GEMINI_API_KEY="..."` dan `export AI_SERVICE_KEY="..."`)*

AI service melayani dua fitur: **analisis sentimen ulasan** (model Logistic Regression 3 kelas `model_sentimen_kuliner.joblib`: positif, negatif, campuran) dan **generator deskripsi produk** (Gemini). Bila AI service mati, analisis sentimen otomatis memakai kamus kata cadangan, sedangkan generator deskripsi tidak bisa dipakai.

Berhasil bila muncul `Uvicorn running on http://127.0.0.1:8000`. Dokumentasi & uji coba endpoint ada di http://localhost:8000/docs.

> `$env:...` hanya berlaku selama terminal itu terbuka. Agar tidak perlu mengetik ulang, simpan permanen dengan `setx GEMINI_API_KEY "..."` dan `setx AI_SERVICE_KEY "..."`, lalu tutup dan buka ulang VS Code. **Jangan pernah menulis API key di file yang di-commit.**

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

Buka http://localhost:5173 di browser. Panel admin ada di http://localhost:5173/admin/login, atau lewat tautan **Masuk admin** di bagian bawah footer (akun admin sudah tersedia di `capullet.sql`; tanyakan kata sandinya ke tim).

> Setelah `git pull`, jalankan lagi `npm install` di folder `backend` dan `frontend` bila ada paket baru (mis. muncul error *Cannot find module*).

### Menganalisis sentimen ulasan

Ulasan baru dari website langsung dianalisis saat dikirim. Untuk ulasan lama atau ulasan Google Maps (sentimennya masih kosong setelah import database):

1. Pastikan AI service berjalan (Terminal 1) dengan `AI_SERVICE_KEY` yang sama seperti di `backend/.env`.
2. Login ke panel admin → **Ulasan** → tekan tombol **analisis**.
3. Kolom *model* pada ulasan berisi `logreg-tfidf-trigram-food-3cls-v1` bila dinilai model AI service, atau `leksikon-id-v1` bila AI service tidak bisa dihubungi.
4. Label **Campuran** berarti ulasan memuat pujian sekaligus keluhan. Label ini hanya dipakai bila model cukup yakin (≥ 0,6); bila ragu, label mengikuti rating bintang.

> Database lama yang dibuat sebelum ada label campuran otomatis disesuaikan saat `database/capullet.sql` dijalankan ulang. Tanpa itu, ulasan bernada campuran gagal disimpan (*"Data tidak valid atau terlalu panjang"*).
>
> Bila masih gagal setelah import ulang, aturan lama kemungkinan bernama otomatis (mis. `testimoni_chk_2`) sehingga tidak terdeteksi. Cek dan perbaiki manual:
> ```sql
> SELECT tc.CONSTRAINT_NAME, cc.CHECK_CLAUSE FROM information_schema.TABLE_CONSTRAINTS tc
>   JOIN information_schema.CHECK_CONSTRAINTS cc ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
>   WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'testimoni';
> -- hapus setiap aturan sentimen yang belum memuat 'campuran', lalu pasang yang baru:
> ALTER TABLE testimoni DROP CHECK `testimoni_chk_2`;
> ALTER TABLE testimoni ADD CONSTRAINT chk_testimoni_sentimen CHECK (sentimen IS NULL OR sentimen IN ('positif','negatif','campuran'));
> ```

### Mencoba fitur deskripsi AI

1. Login ke panel admin → **Produk** → tambah atau ubah produk.
2. Isi **Nama produk**, **Kategori**, **Harga**, dan (sebaiknya) **Bahan utama**.
3. Klik tombol **Buat dengan AI** di pojok kanan bawah kolom **Deskripsi**.
4. Periksa/sunting hasilnya, lalu klik **Simpan**. Klik **Batalkan** di bawah kolom untuk mengembalikan teks sebelumnya.
5. Setiap percobaan (berhasil maupun gagal) bisa dilihat di menu **Riwayat AI**.

---

## Mengatasi Masalah

| Gejala | Penyebab & solusi |
| :--- | :--- |
| Terminal backend menampilkan `[ai-service] fetch failed`, atau muncul pesan *"Layanan AI tidak dapat dihubungi"* | AI service belum berjalan (jalankan Terminal 1), atau `AI_SERVICE_URL` di `backend/.env` masih `localhost`. Ganti menjadi `http://127.0.0.1:8000`, lalu restart backend (ketik `rs` di terminal nodemon). |
| Muncul pesan *"Layanan AI belum dikonfigurasi (GEMINI_API_KEY kosong)"* | API key belum diisi di terminal AI service. Hentikan uvicorn (`Ctrl + C`), jalankan `$env:GEMINI_API_KEY="..."`, lalu jalankan uvicorn lagi. |
| Muncul pesan *"Kuota AI gratis sedang habis"* | Batas pemakaian gratis Gemini tercapai (per menit atau per hari). Tunggu sebentar atau coba lagi besok; sementara itu deskripsi bisa ditulis manual. |
| Muncul pesan *"Kunci API Gemini tidak valid"* atau *"Layanan AI sedang sibuk"* | Periksa `GEMINI_API_KEY`, atau tunggu sebentar bila server Gemini sedang penuh. Detail teknis ada di baris `ERROR GEMINI:` di terminal AI service, dan semua percobaan tercatat di menu **Riwayat AI**. |
| `python` tidak dikenali | Python belum terpasang / belum masuk PATH. Instal ulang Python dan centang **"Add python.exe to PATH"**, atau coba perintah `py`. |
| `uvicorn` tidak dikenali | Virtual environment belum aktif. Jalankan `.\.venv\Scripts\Activate.ps1` (pastikan berada di folder `ai-service`). |
| `❌ Gagal terhubung ke MySQL` | MySQL belum menyala, `capullet.sql` belum di-import, atau `DB_USER`/`DB_PASSWORD` di `backend/.env` salah. |
| Peringatan `JWT_SECRET kosong/lemah – memakai secret acak sementara` | `JWT_SECRET` di `backend/.env` kosong, kurang dari 32 karakter, atau masih nilai contoh. Aplikasi tetap jalan, tapi kamu harus login ulang setiap backend di-restart. Isi sesuai langkah 3. |
| Backend menolak jalan: `Konfigurasi produksi belum aman` | `NODE_ENV=production` tetapi `JWT_SECRET` lemah atau `CORS_ORIGIN` kosong. Lihat bagian *Keamanan & Deploy*. |
| Login ditolak: *"Terlalu banyak percobaan login yang gagal"* | Rate limit: 5 kali salah kata sandi → diblokir 15 menit per IP. Tunggu, atau saat development restart backend / naikkan `LOGIN_LIMIT_MAX` di `backend/.env`. Hal yang sama berlaku untuk ulasan (`REVIEW_LIMIT_MAX`) dan pesanan (`ORDER_LIMIT_MAX`). Selain batas per pengunjung ada batas kedua per koneksi (`LOGIN_CONN_LIMIT_MAX`, `REVIEW_CONN_LIMIT_MAX`, `ORDER_CONN_LIMIT_MAX`). |
| Sentimen ulasan bermodel `leksikon-id-v1`, atau deskripsi AI gagal dengan error 401 | `AI_SERVICE_KEY` di `backend/.env` tidak sama dengan yang dipakai saat menjalankan AI service. Samakan, lalu restart keduanya. |
| `Cannot find module 'helmet'` / `'express-rate-limit'` | Paket baru belum terpasang. Jalankan `npm install` di folder `backend`. |
| Setelah update, admin tiba-tiba diminta login ulang | Normal. Token versi lama tidak punya ID pencabutan, jadi ditolak sekali; cukup login lagi. |
| Error `Table 'capullet.log_aktivitas' doesn't exist` / `Unknown column 'password_changed_at'` | Database belum diperbarui. Import ulang `database/capullet.sql` (aman, data tidak terhapus). |
| Log backend: `[upload] sharp tidak terpasang` | Paket `sharp` belum terpasang, jadi foto upload tidak diubah ke WebP. Jalankan `npm install` di folder `backend`. Upload tetap berfungsi tanpa paket ini. |
| Upload gambar ditolak: *"File bukan gambar yang valid"* | Isi file tidak sesuai formatnya (mis. file lain yang diganti namanya menjadi `.jpg`). Simpan ulang gambar sebagai JPG/PNG/WEBP asli. |
| `git pull` gagal: *"Your local changes ... would be overwritten"* | Commit dulu perubahanmu (`git add .` → `git commit -m "..."`), lalu `git pull` lagi. |

---

## Sumber Data

| Data | Sumber | Keterangan |
| :--- | :--- | :--- |
| Produk, kategori, FAQ, konten toko | Data usaha Capullet | Data awal di `database/capullet.sql` |
| 30 ulasan dengan `sumber = 'google'` | **Ulasan Google Maps Capullet**, diambil sekali dengan Outscraper (17 Des 2026) | Nama akun Google pengulas, rating, isi, dan waktu ulasan. 5 ulasan yang hanya berisi bintang tidak dimasukkan |
| Ulasan dengan `sumber = 'asli'` | Form ulasan di website | Dianalisis otomatis, masuk **tersembunyi** sampai ditinjau admin |
| Dataset pelatihan model sentimen | PRDECT-ID & Bittersweet by Najla | Lihat `ai-service/README.md` |

## Keamanan & Deploy

Yang sudah diterapkan:
* Semua query database memakai parameter (aman dari SQL injection); harga pesanan dihitung ulang di server.
* Kata sandi admin di-hash bcrypt; endpoint admin wajib token JWT.
* *Rate limit* per IP pengunjung: login (5 kali gagal / 15 menit), ulasan (3 / jam), pesanan (10 / 15 menit), dan batas umum API (300 / menit). IP pengunjung dibaca dari header yang diatur `CLIENT_IP_HEADER` (`config/clientIp.js`).
* Batas kedua per **koneksi** ke backend: login (30 kali gagal / 15 menit), ulasan (30 / jam), pesanan (100 / 15 menit). Batas ini tidak bisa diakali dengan memalsukan header IP, jadi tetap menahan orang yang memanggil backend Railway langsung tanpa lewat Vercel. Login tidak memakai captcha; perlindungan tebak sandi ada di kedua batas ini.
* *Honeypot* anti-bot (kolom tersembunyi `website`) di form ulasan dan checkout.
* Logout mencabut token saat itu juga; mengganti kata sandi mengeluarkan semua perangkat lain yang masih login.
* Log aktivitas admin (tabel `log_aktivitas`, disimpan 180 hari – atur dengan `ACTIVITY_LOG_DAYS`).
* Header keamanan (`helmet`) dan validasi input dengan skema **Joi** (`backend/validators/`).
* Riwayat pemakaian AI (tabel `riwayat_ai`, disimpan 365 hari – atur dengan `AI_HISTORY_DAYS`).
* Upload gambar: isi file diperiksa (bukan hanya ekstensinya), dibatasi ukurannya, lalu diperkecil (sisi terpanjang maks. `UPLOAD_MAX_SIDE`, bawaan 1200 px) dan disimpan sebagai **WebP** dengan paket `sharp`; metadata EXIF (lokasi GPS, merek HP, dll.) ikut terbuang dan orientasi foto HP tetap benar. Bila `sharp` tidak tersedia, foto disimpan apa adanya dengan EXIF dihapus.
* AI service hanya menerima request yang membawa `AI_SERVICE_KEY` dan berjalan di `127.0.0.1`. Di produksi (`AI_ENV=production`, atau otomatis saat berjalan di Railway) AI service **menolak jalan** bila `AI_SERVICE_KEY` kosong, dan halaman `/docs` dimatikan.
* Ulasan dari website masuk **tersembunyi** dan baru tampil di beranda setelah ditinjau admin (menu Ulasan menampilkan pengingat "N ulasan belum ditampilkan"). Beranda tidak pernah menampilkan ulasan dummy.
* `frontend/vercel.json` menambahkan header keamanan (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) untuk halaman website. CSP hanya mengizinkan skrip dari domain sendiri dan iframe Google Maps; jangan menambah skrip *inline* di `index.html` (taruh di `public/` seperti `app-mode.js`). Bila nanti memakai layanan luar baru (mis. analitik), tambahkan domainnya ke CSP.
* Link Google Maps di Konten toko wajib diawali `https://`.
* Bila data keranjang di browser rusak, website membuangnya dan tetap tampil; error tak terduga ditangkap `ErrorBoundary` (tombol "Muat ulang halaman") alih-alih layar putih.

### Aksesibilitas

* Warna teks memenuhi kontras WCAG AA (≥ 4,5:1) – diperiksa dengan axe-core di semua halaman publik & admin. Teks abu kecil di latar navy memakai `text-subtle-dark`, bukan `text-subtle`.
* Alamat website memakai slug: `/produk/keripik-mustofa-usus` dan `/produk?kategori=keripik`. Link lama ber-ID (`/produk/1`, `?kategori=1`) tetap berfungsi dan otomatis dirapikan ke slug. Slug dibuat sekali saat produk/kategori ditambah dan tidak berubah walau namanya diganti; slug terlihat di daftar & form produk/kategori admin.
* Tab (Konten toko) dan chip kategori (Katalog, Kelola Produk) mengikuti pola tab ARIA lewat `components/common/Tabs.jsx`: panah kiri/kanan, Home, End; deretannya bisa digeser sendiri di HP. Semua halaman tidak melebar di layar 320px (setara zoom 400%); nomor halaman (pagination) diringkas di layar sempit.
* Sesi admin diperiksa saat admin kembali ke tab (maks. sekali per 5 menit) dan saat token lewat waktunya, jadi admin diarahkan ke login **sebelum** mengisi form, bukan saat menekan Simpan. Halaman login lalu menampilkan "Sesi berakhir" dan setelah login admin kembali ke halaman semula.
* Bila form gagal dikirim, halaman menggulir & memfokuskan kolom pertama yang salah; kolomnya ditandai `aria-invalid` dan terhubung ke pesan error (otomatis lewat komponen `Field` + `utils/focusFirstInvalid.js`).
* Pop up dan menu samping admin (HP) mengunci fokus keyboard, bisa ditutup dengan Esc, dan mengembalikan fokus ke tombol pembuka; link di menu yang tertutup tidak bisa difokus; deretan yang digeser (Terlaris, Kata pembeli, Mungkin kamu suka) bisa digulir dengan keyboard; urutan judul halaman (h1 → h2 → h3) rapi untuk pembaca layar.

### Performa

* Halaman panel admin dimuat terpisah (*lazy loading*), jadi pembeli tidak ikut mengunduh kode admin.
* Foto utama Detail Produk dan 2 kartu teratas Katalog dimuat lebih dulu (`priority`); foto lain ditunda (*lazy*). Loader satu halaman diberi tinggi minimum agar tata letak tidak melompat saat data datang.
* Pesanan yang masuk bersamaan diberi nomor ORD berurutan tanpa bentrok (nomor terakhir dibaca dengan kunci); transaksi yang terkena *deadlock* diulang otomatis hingga 3 kali (`backend/config/db.js`).
* AI service menjalankan pembuatan deskripsi (Gemini) di thread terpisah, jadi analisis sentimen ulasan tidak ikut tertahan; panggilan Gemini dibatasi 30 detik.
* **SEO:**
  * `robots.txt` dibuat otomatis saat build (`vite.config.js`): semua halaman boleh dibaca mesin pencari kecuali `/admin`, dan alamat sitemap dicantumkan bila `VITE_SITE_URL` diisi.
  * `/sitemap.xml` dibuat backend dari data asli (halaman utama, kategori & produk aktif beserta slug-nya), jadi selalu terbaru tanpa build ulang. Di Vercel diteruskan ke Railway oleh `vercel.json`; saat development diteruskan oleh proxy Vite.
  * Tiap halaman punya judul, deskripsi (halaman produk memakai deskripsi produknya), dan alamat kanonik sendiri (`utils/pageTitle.js`). Admin, keranjang, halaman pesanan, dan alamat yang tidak ada diberi `noindex`.
  * Data terstruktur JSON-LD (`utils/structuredData.js`): nama situs (`WebSite`, di beranda – agar Google menampilkan "Capullet", bukan nama domain), keterangan toko (`LocalBusiness`: alamat, WhatsApp, Instagram – mengikuti Konten toko), dan produk (`Product`: harga & stok). Alamatnya diambil dari domain tempat website dibuka, jadi tidak perlu pengaturan.
* Pratinjau link (WhatsApp, Facebook, Instagram): tag Open Graph di `frontend/index.html` dengan gambar `frontend/public/og-image.jpg` (1200×630). Gambarnya baru tampil setelah `VITE_SITE_URL` diisi di Vercel (lihat tabel di bawah).
* Gambar contoh di `backend/uploads/images/` sudah dikecilkan (maks. 800 px). Foto hero beranda memakai `frontend/src/assets/hero-image.webp` (±44 KB). Foto yang diunggah admin otomatis dikecilkan di browser sebelum dikirim (maks. 800 px, 1200 px untuk Tentang Kami), lalu di server diubah ke WebP, jadi tidak perlu dikompres manual.
* **Versi kecil foto:** kartu produk, kategori, keranjang, dan halaman Tentang memuat versi kecil foto upload (`/uploads/images/<file>?w=320|640|960`, WebP) lewat `srcset`, jadi browser memilih ukuran yang pas dengan layar. Versi kecil dibuat backend saat pertama diminta (`backend/config/imageResize.js`), disimpan di folder `_resized/` di dalam `UPLOAD_DIR`, dibuat ulang otomatis bila fotonya diganti, dan ikut terhapus bila fotonya dihapus. Foto asli tetap dipakai saat foto dibuka penuh.
* Beranda mulai mengunduh foto hero sebelum JavaScript aplikasi selesai dimuat (`frontend/public/app-mode.js`; alamat file hasil build diisi otomatis oleh `vite.config.js`). Logo di navbar, sidebar, dan login memakai `logo-header.webp` (±10 KB) dan logo footer `logo-white.webp`; foto halaman Tentang dan Beranda memakai WebP 800 px.
* Font DM Sans & Bitter memakai format **WOFF2** (±59 KB + 27 KB).

> 💡 **Alamat backend di `frontend/vercel.json`:** aturan *rewrites* untuk `/api`, `/uploads`, dan `/sitemap.xml` masih mengarah ke backend milik tim (`capullet-production.up.railway.app`). Ganti ketiganya dengan alamat backend Railway milik UMKM sebelum deploy frontend.

Sebelum website online, pastikan variabel berikut sudah diisi.

**Backend** (`backend/.env` di laptop, *Variables* di Railway):

| Variabel | Isi |
| :--- | :--- |
| `NODE_ENV` | `production` — backend **menolak jalan** bila `JWT_SECRET` lemah atau `CORS_ORIGIN` kosong |
| `JWT_SECRET` | Teks acak minimal 32 karakter (jangan sama dengan milik development) |
| `CORS_ORIGIN` | Alamat website, mis. `https://capullet.com` |
| `TRUST_PROXY` | Jumlah proxy di depan backend. Isi **`2`** untuk susunan Vercel → Railway, `1` bila backend diakses langsung lewat hosting. Nilai ini dipakai untuk batas per koneksi. |
| `CLIENT_IP_HEADER` | **`x-vercel-forwarded-for`** untuk susunan Vercel → Railway. Saat lewat proxy Vercel, header `X-Forwarded-For` hanya berisi IP server Vercel dan Railway, sedangkan IP asli pengunjung ada di header ini. Tanpa ini semua pengunjung terbaca sebagai beberapa IP server Vercel, dan batas ulasan/pesanan/login berlaku untuk semua orang sekaligus. Kosongkan di laptop. |
| `AI_SERVICE_KEY` | Kunci acak, sama dengan yang dipakai AI service |
| `AI_SERVICE_URL` | Alamat AI service di Railway, mis. `https://<nama-ai-service>.up.railway.app` (tanpa `/` di akhir) |
| `SITE_URL` | (opsional) Alamat website untuk `sitemap.xml`. Kosong → memakai alamat pertama di `CORS_ORIGIN` |
| `UPLOAD_DIR` | Folder penyimpanan foto yang tidak hilang saat deploy ulang, mis. `/data/uploads` (pasang **Railway Volume** di `/data`). Setiap backend start, gambar bawaan repo yang belum ada **atau ukurannya berbeda** (mis. baru dikompres) disalin ke sana; foto upload admin tidak tersentuh karena namanya selalu unik. Kosongkan di laptop. |

**Frontend** (*Settings → Environment Variables* di Vercel – setelah mengubahnya, lakukan **Redeploy** karena dibaca saat build):

| Variabel | Isi |
| :--- | :--- |
| `VITE_API_URL` | `/api` (diteruskan ke Railway oleh `frontend/vercel.json`) |
| `VITE_SITE_URL` | Alamat website tanpa `/` di akhir, mis. `https://capullet.vercel.app`. Dipakai gambar pratinjau saat link dibagikan di WhatsApp/Facebook dan alamat sitemap di `robots.txt`. Kosong → judul & deskripsi tetap tampil, gambarnya belum. |

**AI service** (variabel lingkungan di tempat ai-service berjalan):

| Variabel | Isi |
| :--- | :--- |
| `AI_SERVICE_KEY` | Sama dengan `AI_SERVICE_KEY` di backend. Di produksi AI service **menolak jalan** bila kosong |
| `GEMINI_API_KEY` | API key Gemini untuk fitur deskripsi AI |
| `AI_ENV` | `production` (otomatis dianggap produksi bila berjalan di Railway) – mematikan halaman `/docs` dan mewajibkan `AI_SERVICE_KEY` |

> 💡 **Daftarkan ke Google setelah deploy:** buka [Google Search Console](https://search.google.com/search-console), tambahkan alamat website, verifikasi kepemilikan, lalu di menu *Sitemaps* kirim `sitemap.xml`. Cek data terstruktur dengan [Rich Results Test](https://search.google.com/test/rich-results) memakai alamat salah satu produk.
>
> 💡 **Cek pratinjau link setelah deploy:** tempel alamat website di [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) lalu tekan *Scrape Again* – sekaligus memaksa WhatsApp/Facebook membaca ulang pratinjau yang lama.
>
> 💡 **Cek `UPLOAD_DIR` setelah deploy:** unggah satu foto produk dari panel admin, lakukan deploy ulang di Railway, lalu buka produknya lagi – fotonya harus masih ada.

> 💡 **Menyiapkan database di hosting:** `capullet.sql` diawali `USE capullet`. Bila database di hosting bernama lain (di Railway biasanya `railway`), sesuaikan nama di baris `CREATE DATABASE`/`USE` dulu agar tabel tidak dibuat di database yang salah. Setelah file dijalankan (pertama kali maupun dijalankan ulang), buka panel admin → **Ulasan** → **Analisis ulasan**: ulasan Google Maps masuk tanpa label sentimen, dan bagian "Kata pembeli" di Beranda hanya menampilkan ulasan yang sudah berlabel positif.

> 💡 **Cek `CLIENT_IP_HEADER` setelah deploy:** login ke panel admin dari HP (data seluler) lalu dari laptop (Wi‑Fi), kemudian buka **Log aktivitas**. Kedua login harus menampilkan IP yang **berbeda** dan sama dengan IP masing-masing perangkat (cek di [api.ipify.org](https://api.ipify.org)), bukan IP server Vercel (`13.x` / `54.x`) atau Railway (`152.233.x`).

### Aplikasi (PWA)

Web bisa di-install sebagai **dua aplikasi** terpisah dari alamat yang sama:

| Aplikasi | Dipasang dari | Terbuka di | Manifest |
| :--- | :--- | :--- | :--- |
| **Capullet** (pelanggan) | halaman publik | Beranda | `frontend/public/manifest.webmanifest` |
| **Capullet Admin** | panel admin (dashboard atau **Akun → Aplikasi admin**) | Dashboard admin | `frontend/public/manifest-admin.webmanifest` |

* Manifest & ikon ditukar otomatis sesuai halaman (`frontend/src/utils/installApp.js`).
* **iPhone/iPad:** Safari membaca manifest dari HTML pertama halaman, jadi saat build dibuat `admin.html` (manifest, ikon, dan nama "Capullet Admin"; lihat `frontend/vite.config.js`) dan `frontend/vercel.json` mengarahkan `/admin` serta `/admin/...` ke file itu. Pasang aplikasi admin lewat Safari dari halaman `/admin` (**Bagikan → Tambah ke Layar Utama**). Karena Safari memakai manifest dari HTML yang dimuat, pindah antara toko dan admin (link "Masuk admin", "Kembali ke toko", tombol Back) selalu memuat ulang halaman (`AppManifest` di `frontend/src/utils/installApp.js`); tanpa itu, membuka admin dari halaman toko lalu menambahkannya ke Layar Utama akan memasang aplikasi toko. Bila ikon lama masih membuka toko, hapus ikonnya lalu tambahkan ulang.
* Kartu ajakan install muncul setelah 2,5 detik; tidak tampil di Keranjang, di browser bawaan Instagram/Facebook/TikTok, atau bila sudah terpasang. Setelah ditutup, kartu muncul lagi saat web dibuka ulang.
* Service worker (`frontend/public/sw.js`, hanya di build produksi) memakai strategi *network-first*: selalu versi terbaru, cache hanya untuk offline. `/api` dan `/uploads` tidak pernah di-cache.

> ⚠️ **Ganti kata sandi admin bawaan** dari `capullet.sql` sebelum online: login ke panel admin → klik kartu profil di sidebar (atau ikon profil di dashboard) → **Akun** → **Ganti kata sandi**. Selama kata sandi masih bawaan/mudah ditebak, panel admin menampilkan peringatan.

## Perawatan setelah Online

* **Cadangan database.** Data penjualan, belanja, dan pesanan hanya ada di database, jadi buat cadangan rutin (mis. seminggu sekali dan sebelum mengubah apa pun di server). Bila hosting menyediakan backup otomatis (di Railway: layanan MySQL → tab **Backups**), aktifkan. Cadangan manual dengan `mysqldump` memakai data koneksi publik database:
  ```powershell
  mysqldump -h <host> -P <port> -u <user> -p --single-transaction --routines --no-tablespaces <nama_database> > capullet-2026-12-31.sql
  ```
  File cadangan berisi nama dan nomor WhatsApp pelanggan: simpan di tempat pribadi, jangan di repo atau folder yang dibagikan. Foto yang diunggah admin tersimpan di folder `UPLOAD_DIR` (Railway Volume), jadi ikut cadangkan bila hosting menyediakan backup volume.
* **Lupa kata sandi admin.** Tidak ada menu "lupa kata sandi"; atur ulang lewat database. Buat hash kata sandi baru dari folder `backend`:
  ```powershell
  node -e "console.log(require('bcryptjs').hashSync('KataSandiBaru123!', 10))"
  ```
  lalu jalankan di database (ganti `<hash>` dengan hasil di atas):
  ```sql
  UPDATE admin SET password = '<hash>', password_changed_at = UTC_TIMESTAMP() WHERE username = 'admin';
  ```
  `password_changed_at` membuat semua perangkat yang masih login otomatis keluar.
* **Memantau error.** Kesalahan server tercatat di log backend dengan awalan `[error]`, dan data yang ditolak database dengan awalan `[db-422]`. Pengunjung hanya melihat pesan umum.
* **Pembaruan paket.** Jalankan `npm audit` di `backend` dan `frontend` secara berkala (mis. sebulan sekali) dan perbarui paket yang bermasalah. Backend butuh **Node.js 20.9 atau lebih baru** (syarat paket `sharp`).

## Pengembangan Selanjutnya

* **Mode gelap.** Saat ini website hanya punya tema terang. Agar tampilan tidak rusak saat HP memakai mode gelap, `frontend/index.html` (meta `color-scheme`) dan `frontend/src/index.css` (`color-scheme: only light`) meminta browser **tidak menggelapkan halaman secara paksa**. Cara ini berlaku di browser berbasis Chromium seperti Chrome dan Mi Browser. **Samsung Internet** tetap menggelapkan paksa secara bawaan; pengguna bisa mematikannya lewat *Settings → Labs → Use website dark theme*.
  Rencana berikutnya:
  * Menambahkan set warna kedua untuk tema gelap di `@theme` (`frontend/src/index.css`), lalu mengganti warna yang masih ditulis langsung di komponen dengan token warna.
  * Menyediakan tombol pilihan tema (Terang / Gelap / Ikuti perangkat) yang diingat di browser, lalu mengubah `color-scheme` menjadi `light dark`.
  * Menyesuaikan gambar, logo, dan ikon PWA agar tetap terlihat jelas di latar gelap, serta memeriksa ulang kontras warna (WCAG AA) untuk kedua tema.

---

Dikembangkan oleh **Tim Capstone A26-CS014** sebagai *capstone project*, salah satu syarat kelulusan program **Asah led by Dicoding**, untuk UMKM Capullet Pangan Lumintu, Samarinda.