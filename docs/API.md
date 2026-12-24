# Dokumentasi RESTful API – Capullet

Backend: `backend/` (Node.js + Express + MySQL). Database: cukup `database/capullet.sql` (backend mengikuti skema ini apa adanya).

## Konvensi

- Base URL: `http://localhost:5000/api` (saat development frontend memakai `/api` lewat proxy Vite).
- JSON dengan nama field `camelCase`; nama tabel/kolom di database tetap seperti di `capullet.sql`.
- Endpoint 🔒 wajib header `Authorization: Bearer <token>` (JWT dari login, masa berlaku `JWT_EXPIRES_IN`).
- Upload gambar (produk, kategori, section Tentang Kami): `multipart/form-data`, field file `image`
  (JPG/PNG/WEBP/GIF, maks. `UPLOAD_MAX_MB`). Isi file diperiksa (tanda tangan byte awal harus cocok dengan formatnya, bila tidak → 422)
  dan metadata EXIF/GPS dihapus otomatis. Kirim `removeImage=1` untuk menghapus gambar.
  File disimpan di `backend/uploads/images/`, di database ditulis `images/<file>`, dan dikirim ke klien sebagai URL `/uploads/images/<file>`.
- Validasi body request memakai skema **Joi** (`backend/validators/schemas.js`); pengecekan yang butuh database (kategori ada, stok cukup, nama kembar) dilakukan setelahnya di controller.
- Frontend memanggil API lewat **Axios** (`frontend/src/services/apiClient.js`): token disisipkan otomatis dan setiap error diubah menjadi pesan dari field `message`.
- Tanggal: ISO 8601 untuk waktu (`createdAt`), `YYYY-MM-DD` untuk tanggal & filter. Laporan harian memakai zona `APP_TZ_OFFSET` (default WITA).

```json
{ "success": true, "message": "OK", "data": { } }
{ "success": false, "message": "Data produk belum valid", "errors": { "price": "Harga harus lebih dari 0" } }
```

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil / data dibuat |
| 401 | Belum login / token kedaluwarsa (frontend otomatis logout) |
| 404 | Data tidak ditemukan |
| 409 | Konflik, mis. kategori/produk masih dipakai data lain |
| 413 | Data yang dikirim terlalu besar (body JSON maks. 1 MB) |
| 422 | Validasi gagal – `errors` berisi pesan per field (juga untuk angka/ID tidak valid & teks terlalu panjang) |
| 429 | Terlalu banyak permintaan (rate limit) – lihat tabel di bawah. Pada `/products/generate-description`, 429 juga berarti **kuota AI gratis (Gemini) habis** |
| 502 / 503 / 504 | Khusus endpoint AI: jawaban AI tidak valid / layanan AI tidak bisa dihubungi, sibuk, atau belum dikonfigurasi / terlalu lama merespons |

**Rate limit per IP pengunjung** (dapat diubah lewat `backend/.env`). IP pengunjung dibaca dari header yang diatur `CLIENT_IP_HEADER` (Vercel → Railway: `x-vercel-forwarded-for`), atau `req.ip` bila kosong. Respons menyertakan header `RateLimit` / `RateLimit-Policy`.

| Endpoint | Batas bawaan | Variabel `.env` |
|---|---|---|
| `POST /auth/login` | 5 percobaan **gagal** / 15 menit (login berhasil tidak dihitung) | `LOGIN_LIMIT_MAX`, `LOGIN_LIMIT_WINDOW_MIN` |
| `POST /reviews` | 3 ulasan / 60 menit | `REVIEW_LIMIT_MAX`, `REVIEW_LIMIT_WINDOW_MIN` |
| `POST /orders` | 10 pesanan / 15 menit | `ORDER_LIMIT_MAX`, `ORDER_LIMIT_WINDOW_MIN` |
| Semua `/api/*` | 300 request / menit | `API_LIMIT_PER_MIN` |

Batas kedua **per koneksi** (`req.ip` dari proxy, tidak terpengaruh header IP yang dipalsukan): login 30 gagal / 15 menit (`LOGIN_CONN_LIMIT_MAX`), ulasan 30 / 60 menit (`REVIEW_CONN_LIMIT_MAX`), pesanan 100 / 15 menit (`ORDER_CONN_LIMIT_MAX`).

---

## 1. Auth – tabel `admin`

| Method | Endpoint | Body | `data` |
|---|---|---|---|
| POST | `/auth/login` | `{ username, password }` (username boleh email) | `{ token, user: { id, name, username, email, role, weakPassword } }` – `weakPassword: true` bila kata sandi bawaan/mudah ditebak |
| GET 🔒 | `/auth/me` | – | user |
| PUT 🔒 | `/auth/password` | `{ currentPassword, newPassword }` (8–72 karakter, berbeda dari yang lama, tidak mudah ditebak) | `{ token }` baru. **Semua token lama otomatis tidak berlaku** (`admin.password_changed_at`) |
| POST | `/auth/logout` | – (kirim header `Authorization`) | `null`. Token yang dikirim dicabut (tabel `token_dicabut`) |

Token JWT berisi `jti` (ID unik). Token ditolak bila sudah dicabut lewat logout atau dibuat sebelum kata sandi terakhir diganti.

Hash `$2y$` (bcrypt PHP) di `capullet.sql` diterima. Bila tabel `admin` kosong, server membuat admin dari `ADMIN_*` di `.env`.

## 2. Kategori – tabel `kategori`

| Method | Endpoint | Body | `data` |
|---|---|---|---|
| GET | `/categories` | – | publik: kategori aktif; 🔒 admin: semua. `[{ id, name, slug, description, image, isActive, productCount }]` |
| POST 🔒 | `/categories` | JSON / multipart: `name, description, isActive, image` | kategori (slug dibuat otomatis dari nama, unik; slug yang hanya angka diberi awalan `kategori-`) |
| PUT 🔒 | `/categories/:id` | sama | kategori – **slug tidak berubah** walau nama diganti (link yang sudah dibagikan tetap berfungsi) |
| DELETE 🔒 | `/categories/:id` | – | 409 bila masih ada produk (FK `RESTRICT`) |

## 3. Produk – tabel `produk`

**GET `/products`** – query: `search, category` (ID **atau** slug kategori, mis. `category=keripik`), `minPrice, maxPrice, inStock=true, sort, status=active|inactive, includeInactive=true` (🔒).
`sort`: `newest | oldest | popular | price_asc | price_desc | name_asc | name_desc | stock_asc`.
Publik hanya melihat produk aktif dari kategori aktif.

```json
{ "id": 3, "categoryId": 2, "categoryName": "Risol", "name": "American Risol", "slug": "american-risol",
  "mainIngredients": "Smokebeef, telur, keju, mayones", "description": "…", "descriptionByAi": false,
  "price": 33000, "stock": 50, "image": "/uploads/images/american-risol.jpg", "isActive": true,
  "isBestSeller": true, "canFry": true, "fryPrice": 3000, "sold": 5 }
```

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/products/:idAtauSlug` | mis. `/products/keripik-mustofa-usus` atau `/products/1` (link lama). Respons memuat `slug` & `categorySlug`. 🔒 admin bisa membuka produk nonaktif |
| POST 🔒 | `/products` | multipart: `name, categoryId, price, stock, mainIngredients, description, descriptionByAi, isActive, isBestSeller, canFry, fryPrice, image` |
| PUT 🔒 | `/products/:id` | sama – **slug tidak berubah** walau nama diganti |
| DELETE 🔒 | `/products/:id` | 409 bila produk sudah tercatat di `detail_penjualan` – nonaktifkan saja |

`sold` = jumlah dari `detail_penjualan`. `isBestSeller` diisi manual oleh admin (centang *Terlaris*); bagian Terlaris di beranda menampilkan produk yang dicentang, atau 3 produk dengan `sold` terbanyak bila belum ada yang dicentang. Produk tidak punya rating sendiri karena testimoni berlaku untuk toko.

## 4. Penjualan – tabel `penjualan` & `detail_penjualan` (Kelola Penjualan)

| Method | Endpoint | Body / query | `data` |
|---|---|---|---|
| GET 🔒 | `/sales` | `start, end, search, source=manual|order` | `[{ id, date, total, note, adminName, orderId, orderCode, items: [{ productId, productName, price, qty, subtotal }] }]` |
| POST 🔒 | `/sales` | `{ date, note, items: [{ productId, qty, price? }] }` | penjualan (201). `price` default = harga produk |
| PUT 🔒 | `/sales/:id` | sama | penjualan |
| DELETE 🔒 | `/sales/:id` | – | `null` |

Stok produk berkurang saat dicatat, dikembalikan saat diubah/dihapus. Stok kurang → 422.

## 5. Pesanan website – tabel `orders` & `order_items`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| POST | `/orders` | `{ customerName, phone, deliveryMethod: pickup|kurir, address, paymentMethod: qris|transfer|cash, note, items: [{ productId, qty, fried }], website? }` (`website` = honeypot; bila terisi → 422) | Checkout; harga dihitung server (harga dari klien diabaikan), stok dicek (belum dipotong). Kode `ORD-YYYY-NNN`. Batas: nama ≤ 100, alamat ≤ 500, catatan ≤ 1000 karakter, maks. 50 jenis produk, `qty` ≤ 999 |
| GET 🔒 | `/orders` | `search, status, start, end` | daftar pesanan |
| PUT 🔒 | `/orders/:id` | data pesanan + `status`, `shippingCost` | ubah pesanan |
| PATCH 🔒 | `/orders/:id/status` | `{ status }` | `pending | dikonfirmasi | diproses | dikirim | selesai | dibatalkan` |
| DELETE 🔒 | `/orders/:id` | – | catatan penjualannya tetap disimpan |

Status API ↔ database: `dikonfirmasi=confirmed, diproses=processing, dikirim=shipped, selesai=completed, dibatalkan=cancelled`.
Status **selesai** otomatis membuat penjualan (`orders.id_penjualan`) dan memotong stok; bila diubah dari selesai, penjualannya dihapus dan stok kembali.

## 6. Belanja – tabel `belanja` & `detail_belanja`

| Method | Endpoint | Body / query | `data` |
|---|---|---|---|
| GET 🔒 | `/purchases` | `search, start, end, productId` | `[{ id, date, total, note, adminName, items: [{ name, qty, unit, productId, productName, subtotal }] }]` |
| GET 🔒 | `/purchases/items` | – | nama barang yang pernah dibeli (saran isian): `[{ name, unit, count }]` |
| POST 🔒 | `/purchases` | `{ date, note, items: [{ name, qty?, unit?, productId?, subtotal }] }` | belanja (201) |
| PUT 🔒 | `/purchases/:id` | sama | belanja |
| DELETE 🔒 | `/purchases/:id` | – | `null` |

Mengikuti buku kas UMKM di `capullet.sql`: setiap baris = `nama_barang` + `subtotal`. `jumlah`/`satuan` boleh kosong.
`productId` diisi bila barang jelas untuk satu produk; kosong = belanja umum.

## 7. Ulasan & sentimen – tabel `testimoni`

| Method | Endpoint | Body / query | Keterangan |
|---|---|---|---|
| POST | `/reviews` | `{ name, rating, comment, website? }` (nama ≤ 100, ulasan 5–1000 karakter) | ulasan untuk toko; sentimen dianalisis otomatis (`sumber = 'asli'`). Ulasan baru **disimpan tersembunyi** (`is_aktif = 0`) dan baru tampil di beranda setelah admin menampilkannya (tombol mata). Respons hanya berisi `{ id, name, profile, rating, comment, source, createdAt }`. `website` = honeypot: bila terisi, respons tetap 201 tetapi ulasan **tidak disimpan** |
| GET | `/reviews/latest?limit=5` | – | "Kata pembeli" di beranda: hanya ulasan aktif, **bukan dummy, positif, bintang 5, teks ≥ 40 karakter**, urut skor sentimen tertinggi lalu terbaru; `limit` maks. 5. Hanya kolom publik yang dikirim (tanpa skor/sumber AI) |
| GET 🔒 | `/reviews` | `search, sentiment=positif|negatif|campuran|belum, rating, source=asli|google|dummy, status=active|hidden` | `{ reviews, summary: { total, positif, negatif, campuran, belum, avgRating, menungguTinjau } }` — `menungguTinjau` = ulasan dari website yang masih tersembunyi (pagination dilakukan di frontend, 10 per halaman) |
| PATCH 🔒 | `/reviews/:id` | `{ isActive }` | tampilkan / sembunyikan |
| POST 🔒 | `/reviews/analyze` | `{ all? }` | isi sentimen/skor yang masih kosong (label manual dipertahankan) |
| DELETE 🔒 | `/reviews/:id` | – | |

Objek ulasan: `{ id, name, profile, rating, comment, source, sentiment, sentimentScore, sentimentModel, analyzedAt, isActive, createdAt }`.
`source`: `asli` = form website, `google` = ulasan Google Maps (hasil scraping, lihat README), `dummy` = data contoh. Field `profile` tetap ada di objek untuk data lama, tetapi tidak lagi diisi dari form.

Sentimen **3 kelas** (`positif` / `negatif` / `campuran`, `null` = belum dianalisis) dihitung oleh **model Logistic Regression TF-IDF** di AI service (`POST /api/sentiment`, `model_sentimen = 'logreg-tfidf-trigram-food-3cls-v1'`). `campuran` = satu ulasan memuat pujian sekaligus keluhan (mis. "rasa enak tapi pengirimannya lama"). Bila keyakinan model < 0,6 dan ulasan punya rating, label mengikuti rating (≥ 4 positif, ≤ 2 negatif), jadi `campuran` hanya dipakai bila model cukup yakin. Label di luar ketiga kelas tidak disimpan. Bila AI service tidak bisa dihubungi, backend memakai kamus kata bahasa Indonesia sebagai cadangan (`model_sentimen = 'leksikon-id-v1'`; hanya positif/negatif). Backend mengirim header `X-AI-Key` (`AI_SERVICE_KEY`) ke AI service.

## 8. Konten situs – tabel `pengaturan_toko` (satu baris, `id_pengaturan = 1`), `faq`, `tentang_kami`

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/content` | `{ whatsapp, phone_display (tidak dipakai lagi – nomor tampilan dibentuk otomatis dari whatsapp), instagram, email, address, maps_name, maps_url, footer_description, status, hours, faq: [{ id, question, answer, order }], about: [{ id, title, content, image, order }] }` (FAQ & section aktif saja). `hours` = JSON string 7 hari `[{ day: 1–7 (Senin–Minggu), open: "HH:MM", close: "HH:MM", closed }]` (format lama `[{ day, time, open }]` masih dibaca frontend); `status` = `buka` \| `tutup` (sakelar *Tutup sementara*) |
| PUT 🔒 | `/content` | ubah pengaturan toko (sebagian/semua key di atas, tanpa `faq`/`about`) |
| GET / POST 🔒 | `/content/faq` | `{ question, answer, order, isActive }` |
| PUT / DELETE 🔒 | `/content/faq/:id` | |
| GET / POST 🔒 | `/content/about` | multipart `{ title, content, order, isActive, image }` |
| PUT / DELETE 🔒 | `/content/about/:id` | |

Nama key = nama kolom `pengaturan_toko`. `status` = `buka | tutup`. `whatsapp` dipakai sebagai nomor tujuan checkout. Section `about` urutan pertama = kisah utama, sisanya kartu (Visi, Misi, …).

**Kebijakan Privasi** disimpan di `pengaturan_toko.privacy_policy` (JSON). `GET /content` mengembalikan `privacy_policy: [{ title, content }] | null` (null = website memakai teks bawaan) dan `privacy_updated_at` (ISO).
`PUT /content` 🔒 menerima `privacy_policy`: array `[{ title, content }]` (maks. 20 bagian, judul ≤ 120, isi ≤ 4000 karakter) atau `null` untuk kembali ke teks bawaan; `privacy_updated_at` diisi otomatis.

**Kenapa Capullet?** (poin keunggulan di halaman Tentang) disimpan di `pengaturan_toko.keunggulan` (JSON). `GET /content` mengembalikan `keunggulan: [{ icon, title, text }] | null` (null = website memakai poin bawaan). `PUT /content` 🔒 menerima `keunggulan`: array 1–6 poin (judul wajib ≤ 30, keterangan ≤ 60 karakter, `icon` salah satu dari `shield`, `check`, `package`, `star`, `heart`, `award`, `thumbs-up`, `clock`, `truck`, `smile`) atau `null` untuk kembali ke poin bawaan. Kolom ini ditambahkan otomatis saat backend start bila database dibuat dengan `capullet.sql` versi lama.
Format isi: baris kosong = paragraf, baris diawali `- ` = poin, `**teks**` = tebal, serta `{nama_toko} {whatsapp} {email} {alamat} {instagram}` yang diganti dari pengaturan toko.

## 9. Laporan & dashboard

**GET 🔒 `/reports/sales?start=&end=`** (default 30 hari terakhir)

```json
{ "period": { "start": "…", "end": "…" },
  "summary": { "revenue": 0, "orders": 0, "itemsSold": 0, "avgOrder": 0, "spending": 0, "grossProfit": 0,
               "fromWebsite": 0, "statusCount": { "pending": 0, "dikonfirmasi": 0, "diproses": 0, "dikirim": 0, "selesai": 0, "dibatalkan": 0 } },
  "daily": [{ "date": "2026-12-01", "total": 0, "orders": 0, "spending": 0 }],
  "topProducts": [{ "productId": 1, "name": "…", "qty": 0, "revenue": 0, "spending": 0 }],
  "sales": [ /* objek penjualan */ ] }
```

`spending` & `grossProfit` dari view `v_ringkasan_harian` (laba kasar = penjualan − belanja, dihitung keseluruhan). `topProducts[].spending` = belanja yang ditandai untuk produk itu. `statusCount` = pesanan website yang masuk pada periode tersebut.

**GET 🔒 `/reports/purchases?start=&end=`** → `period, summary { spending, transactions, items, avgPerTransaction, productSpending, generalSpending }, daily, byItem [{ name, unit, qty, total, count, avgPrice }], byProduct [{ productId, name, total, count }], purchases`. Barang dengan nama sama digabung; `qty`/`avgPrice` = `null` bila jumlahnya tidak dicatat.

**GET 🔒 `/reports/products`** → isi view `v_laporan_produk` (sepanjang waktu): `[{ productId, name, qty, revenue, spending }]`.

**GET 🔒 `/dashboard`** → `todayRevenue, monthRevenue, monthSpending, monthProfit, pendingOrders, processingOrders, totalOrders, totalSales, totalRevenue, totalProducts, activeProducts, totalCategories, totalPurchases, totalReviews, lowStock[], recentOrders[], sentiment { positif, negatif, belum }, last7 [{ date, total }]`.

## SEO

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/sitemap.xml` | Sitemap XML untuk mesin pencari: halaman utama, kategori & produk aktif (alamat ber-slug, `lastmod` dari `updated_at`). Alamat website dari `SITE_URL`, atau alamat pertama di `CORS_ORIGIN`. Dibuka publik lewat `https://<website>/sitemap.xml` (rewrite di `frontend/vercel.json`). Cache 1 jam. |

## Log aktivitas admin – tabel `log_aktivitas`

| Method | Endpoint | Query | `data` |
|---|---|---|---|
| GET 🔒 | `/activity-logs` | `search, action, start, end, page=1, limit=20` (maks. 100) | `{ logs: [{ id, adminId, adminName, action, module, dataId, description, ip, createdAt }], total, page, limit, retentionDays }` |

`action`: `login | login_gagal | logout | ganti_password | tambah | ubah | hapus | lainnya`.
Login/logout/ganti kata sandi dicatat oleh `authController`; setiap POST/PUT/PATCH/DELETE admin yang berhasil dicatat otomatis oleh middleware `auditTrail` (`backend/config/activityLog.js`).
Log lebih tua dari `ACTIVITY_LOG_DAYS` (bawaan 180 hari) dihapus otomatis.

## Riwayat AI – tabel `riwayat_ai`

| Method | Endpoint | Query | `data` |
|---|---|---|---|
| GET 🔒 | `/ai-history` | `service=deskripsi\|sentimen, status=berhasil\|gagal, search, start, end, page=1, limit=20` (maks. 100) | `{ items: [{ id, service, adminName, model, input, output, status, error, durationMs, createdAt }], total, page, limit, stats, retentionDays }` |

- `stats` = jumlah berhasil/gagal per layanan selama 30 hari terakhir, mis. `{ "deskripsi": { "berhasil": 12, "gagal": 1 }, "sentimen": { "berhasil": 40, "gagal": 0 } }`.
- **deskripsi**: dicatat setiap `POST /products/generate-description` yang sampai ke layanan AI. `input` = data yang dikirim ke Gemini (nama, kategori, harga, bahan), `output` = `{ tagline, description, highlights, text }`.
- **sentimen**: dicatat setiap analisis (ulasan baru dari pelanggan atau tombol analisis admin). `input` = `{ jumlahUlasan, contoh }`, `output` = jumlah per label. Bila model sentimen tidak bisa dipakai, status `gagal` dan hasil berasal dari leksikon cadangan (`output.cadangan`).
- Pencatatan tidak pernah menggagalkan request. Data lebih tua dari `AI_HISTORY_DAYS` (bawaan 365 hari) dihapus otomatis.
