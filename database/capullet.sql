-- =====================================================================
-- CAPULLET – skema database + data awal + ulasan Google Maps (satu file)
--
-- Aman dijalankan kapan saja (MySQL 8):
--   * Database & tabel hanya dibuat bila BELUM ADA  -> data yang sudah ada tidak terhapus.
--   * Data awal/contoh (admin, kategori, produk, FAQ, dll.) hanya diisi bila tabelnya MASIH KOSONG.
--   * Database lama otomatis disesuaikan: kolom testimoni.sumber boleh 'google', testimoni.sentimen boleh 'campuran',
--     tabel testimoni utf8mb4,
--     kolom admin.password_changed_at, tabel token_dicabut & log_aktivitas (keamanan), tabel riwayat_ai,
--     serta kolom Kebijakan Privasi di pengaturan_toko.
--   * 30 ulasan Google Maps dimasukkan tanpa dobel (dicek per isi ulasan).
--
-- Ingin MENGULANG DARI NOL (semua data hilang!)? Hapus tanda -- pada baris DROP DATABASE di bawah.
-- =====================================================================

-- DROP DATABASE IF EXISTS capullet;
CREATE DATABASE IF NOT EXISTS capullet CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE capullet;
SET NAMES utf8mb4;

-- ========================================
-- ADMIN
-- ========================================
CREATE TABLE IF NOT EXISTS admin (
    id_admin INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    password_changed_at TIMESTAMP NULL,                                                     -- (tambahan) token yang dibuat sebelum waktu ini ditolak
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

-- Password di-hash dengan bcrypt. Jangan cantumkan kata sandi asli di dokumen.
SET @seed_admin := (NOT EXISTS (SELECT 1 FROM admin));
INSERT INTO admin (username, password, email)
SELECT * FROM (
    SELECT 'admin' AS username, '$2y$10$dXkhXSroNOOi7ckjpKI.3.r6KgSL6s4l7NEVM0p3tctiC3zRX16pK' AS password, 'admin@capullet.com' AS email
) AS seed WHERE @seed_admin;

-- ========================================
-- KATEGORI
-- ========================================
CREATE TABLE IF NOT EXISTS kategori (
    id_kategori INT AUTO_INCREMENT PRIMARY KEY,
    nama_kategori VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    deskripsi VARCHAR(500),
    gambar VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

-- Gambar kategori ada di backend/uploads/images/
SET @seed_kategori := (NOT EXISTS (SELECT 1 FROM kategori));
INSERT INTO kategori (nama_kategori, slug, deskripsi, gambar)
SELECT * FROM (
    SELECT 'Keripik' AS nama_kategori, 'keripik' AS slug, 'Keripik renyah dan gurih' AS deskripsi, 'images/kategori-keripik.jpg' AS gambar
    UNION ALL SELECT 'Risol', 'risol', 'Risol dengan berbagai isian', 'images/kategori-risol.jpg'
    UNION ALL SELECT 'Minuman', 'minuman', 'Minuman segar dan nikmat', 'images/kategori-minuman.jpg'
) AS seed WHERE @seed_kategori;

-- ========================================
-- PRODUK
-- bahan_utama = teks input untuk Generator Deskripsi (Gen AI)
-- ========================================
CREATE TABLE IF NOT EXISTS produk (
    id_produk INT AUTO_INCREMENT PRIMARY KEY,
    id_kategori INT NOT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    bahan_utama VARCHAR(255),
    deskripsi VARCHAR(2000),
    deskripsi_dibuat_ai BOOLEAN DEFAULT FALSE,
    harga DECIMAL(10, 2) NOT NULL,
    gambar_utama VARCHAR(255),
    slug VARCHAR(200) NOT NULL UNIQUE,
    stok INT DEFAULT 0,
    is_best_seller BOOLEAN DEFAULT FALSE,
    can_fry BOOLEAN NOT NULL DEFAULT FALSE,          -- bisa dipesan digoreng (frozen food)
    fry_price DECIMAL(10, 2) NOT NULL DEFAULT 0,     -- biaya tambahan digoreng
    is_aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori) ON DELETE RESTRICT
);

SET @seed_produk := (@seed_kategori AND NOT EXISTS (SELECT 1 FROM produk));
INSERT INTO produk (id_kategori, nama_produk, bahan_utama, deskripsi, harga, gambar_utama, slug, stok, is_best_seller, can_fry, fry_price)
SELECT * FROM (
    SELECT 1 AS id_kategori, 'Keripik Mustofa Usus' AS nama_produk, 'Usus ayam' AS bahan_utama, 'Olahan usus ayam pilihan yang renyah dan gurih.' AS deskripsi, 23000 AS harga, 'images/keripik-mustofa-usus.jpg' AS gambar_utama, 'keripik-mustofa-usus' AS slug, 100 AS stok, 1 AS is_best_seller, 0 AS can_fry, 0 AS fry_price
    UNION ALL SELECT 1, 'Keripik Mustofa Kulit', 'Kulit ayam', 'Kulit ayam crispy dengan bumbu mustofa khas.', 25000, 'images/keripik-mustofa-kulit.jpg', 'keripik-mustofa-kulit', 100, 0, 0, 0
    UNION ALL SELECT 2, 'American Risol', 'Smokebeef, telur, keju, mayones', 'Isian smokebeef, telur, keju, dan mayones.', 33000, 'images/american-risol.jpg', 'american-risol', 50, 1, 1, 3000
    UNION ALL SELECT 2, 'American Mentai', 'Saus mentai', 'Risol premium dengan saus mentai yang creamy.', 35000, 'images/american-mentai.jpg', 'american-mentai', 50, 0, 1, 3000
    UNION ALL SELECT 3, 'Lemongrass', 'Serai, lemon', 'Minuman segar serai dan lemon.', 7000, 'images/lemongrass.jpg', 'lemongrass', 200, 0, 0, 0
    UNION ALL SELECT 3, 'Es Nutella', 'Nutella', 'Minuman coklat Nutella yang manis dan creamy.', 20000, 'images/es-nutella.jpg', 'es-nutella', 150, 0, 0, 0
) AS seed WHERE @seed_produk;

-- ========================================
-- TESTIMONI (ulasan untuk TOKO, bukan per produk; hasil analisis sentimen)
-- ========================================
CREATE TABLE IF NOT EXISTS testimoni (
    id_testimoni INT AUTO_INCREMENT PRIMARY KEY,
    nama_pemberi VARCHAR(100) NOT NULL,
    rating INT NULL CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    sumber VARCHAR(10) NOT NULL DEFAULT 'asli',                       -- asli = form website, google = hasil scraping Google Maps, dummy = contoh
    isi_testimoni VARCHAR(1000) NOT NULL,
    sentimen VARCHAR(10) NULL,                                       -- positif | negatif | campuran (NULL = belum dianalisis)
    skor_sentimen DECIMAL(5, 4) NULL,
    profil VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    model_sentimen VARCHAR(50) NULL,                                                        -- (tambahan, tidak di ERD)
    dianalisis_at TIMESTAMP NULL,                                                           -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    INDEX idx_sentimen (sentimen),
    CONSTRAINT chk_testimoni_sumber CHECK (sumber IN ('asli', 'google', 'dummy')),
    -- 3 kelas sesuai model ai-service (logreg 3 kelas): campuran = memuat pujian sekaligus keluhan
    CONSTRAINT chk_testimoni_sentimen CHECK (sentimen IS NULL OR sentimen IN ('positif', 'negatif', 'campuran'))
);

-- ========================================
-- PENGATURAN_TOKO (SATU baris saja: id_pengaturan selalu 1)
-- ========================================
CREATE TABLE IF NOT EXISTS pengaturan_toko (
    id_pengaturan INT PRIMARY KEY CHECK (id_pengaturan = 1),
    whatsapp VARCHAR(20) NOT NULL,                  -- format 62xxxxxxxxxx (untuk wa.me)
    instagram VARCHAR(100),
    address VARCHAR(500),
    maps_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'buka',     -- 'buka' | 'tutup' (= sakelar "Tutup sementara" di Konten toko)
    hours VARCHAR(1000),                            -- JSON 7 hari: [{day:1-7 (Senin-Minggu), open:'HH:MM', close:'HH:MM', closed}]
    phone_display VARCHAR(30),                                                              -- (tambahan, tidak di ERD)
    email VARCHAR(100),                                                                     -- (tambahan, tidak di ERD)
    maps_name VARCHAR(200),                                                                 -- (tambahan, tidak di ERD)
    footer_description VARCHAR(500),                                                        -- (tambahan, tidak di ERD)
    privacy_policy TEXT NULL,                       -- (tambahan) JSON isi Kebijakan Privasi [{ "title", "content" }]; NULL = teks bawaan website
    privacy_updated_at TIMESTAMP NULL,              -- (tambahan) kapan Kebijakan Privasi terakhir diubah admin
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

SET @seed_pengaturan_toko := (NOT EXISTS (SELECT 1 FROM pengaturan_toko));
INSERT INTO pengaturan_toko (id_pengaturan, whatsapp, instagram, address, maps_url, status, hours, phone_display, email, maps_name, footer_description)
SELECT * FROM (
    SELECT 1 AS id_pengaturan, '6282251004290' AS whatsapp, 'capull3t.smd' AS instagram, 'Jl. Subulussalam I no. 9, Sidomulyo, Kec. Samarinda Ilir, Kota Samarinda, Kalimantan Timur 75116' AS address, 'https://www.google.com/maps/search/?api=1&query=Keripik+Usus+dan+Kulit+Samarinda+Capulet' AS maps_url, 'buka' AS status, '[{"day":1,"open":"08:00","close":"17:00","closed":false},{"day":2,"open":"08:00","close":"17:00","closed":false},{"day":3,"open":"08:00","close":"17:00","closed":false},{"day":4,"open":"08:00","close":"17:00","closed":false},{"day":5,"open":"08:00","close":"17:00","closed":false},{"day":6,"open":"08:00","close":"17:00","closed":false},{"day":7,"open":"08:00","close":"17:00","closed":true}]' AS hours, '+62 822-5100-4290' AS phone_display, 'info@capullet.com' AS email, 'Keripik Usus dan Kulit Samarinda Capulet' AS maps_name, 'Capullet Pangan Lumintu memproduksi olahan keripik dan frozen food berkualitas.' AS footer_description
) AS seed WHERE @seed_pengaturan_toko;

-- ========================================
-- PENJUALAN & DETAIL_PENJUALAN (input manual admin, dirinci per produk)
-- ========================================
CREATE TABLE IF NOT EXISTS penjualan (
    id_penjualan INT AUTO_INCREMENT PRIMARY KEY,
    id_admin INT NULL,
    tanggal_transaksi DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan VARCHAR(500),                                                                   -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_tgl_penjualan (tanggal_transaksi)
);

CREATE TABLE IF NOT EXISTS detail_penjualan (
    id_detail_penjualan INT AUTO_INCREMENT PRIMARY KEY,
    id_penjualan INT NOT NULL,
    id_produk INT NOT NULL,
    harga_satuan DECIMAL(10, 2) NOT NULL,   -- snapshot harga saat transaksi
    jumlah INT NOT NULL CHECK (jumlah > 0),
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE RESTRICT,
    INDEX idx_dp_produk (id_produk)
);

-- ========================================
-- BELANJA & DETAIL_BELANJA (input manual admin; mengikuti buku kas UMKM)
--   jumlah & satuan -> opsional
--   id_produk       -> opsional: isi bila barang jelas untuk 1 produk, NULL = belanja umum
-- ========================================
CREATE TABLE IF NOT EXISTS belanja (
    id_belanja INT AUTO_INCREMENT PRIMARY KEY,
    id_admin INT NULL,
    tanggal_belanja DATE NOT NULL,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    catatan VARCHAR(500),                                                                   -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_tgl_belanja (tanggal_belanja)
);

CREATE TABLE IF NOT EXISTS detail_belanja (
    id_detail_belanja INT AUTO_INCREMENT PRIMARY KEY,
    id_belanja INT NOT NULL,
    id_produk INT NULL,
    nama_barang VARCHAR(150) NOT NULL,
    jumlah DECIMAL(10, 2) NULL CHECK (jumlah IS NULL OR jumlah > 0),
    satuan VARCHAR(20) NULL,
    subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
    FOREIGN KEY (id_belanja) REFERENCES belanja(id_belanja) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE SET NULL,
    INDEX idx_db_produk (id_produk),
    INDEX idx_db_nama (nama_barang)
);

-- ========================================
-- ORDERS & ORDER_ITEMS (pesanan dari website)
-- Pesanan tidak meminta email pelanggan.
-- ========================================
CREATE TABLE IF NOT EXISTS orders (
    id_order INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address VARCHAR(500) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50),
    delivery_method VARCHAR(10) NOT NULL DEFAULT 'pickup' CHECK (delivery_method IN ('pickup', 'kurir')),
    id_penjualan INT NULL,                -- terisi saat pesanan selesai & dicatat ke penjualan
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled')),
    notes VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,             -- (tambahan, tidak di ERD)
    CONSTRAINT fk_orders_penjualan FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE SET NULL,
    INDEX idx_order_number (order_number),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS order_items (
    id_order_item INT AUTO_INCREMENT PRIMARY KEY,
    id_order INT NOT NULL,
    id_produk INT NULL,
    nama_produk VARCHAR(200) NOT NULL,
    harga DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal DECIMAL(10, 2) NOT NULL,
    is_fried BOOLEAN NOT NULL DEFAULT FALSE,   -- TRUE = digoreng, FALSE = frozen
    FOREIGN KEY (id_order) REFERENCES orders(id_order) ON DELETE CASCADE,
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk) ON DELETE SET NULL,
    INDEX idx_order (id_order),
    INDEX idx_oi_produk (id_produk)
);

-- ========================================
-- FAQ
-- ========================================
CREATE TABLE IF NOT EXISTS faq (
    id_faq INT AUTO_INCREMENT PRIMARY KEY,
    pertanyaan VARCHAR(300) NOT NULL,
    jawaban VARCHAR(1000) NOT NULL,
    urutan INT DEFAULT 0,                                                                   -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

SET @seed_faq := (NOT EXISTS (SELECT 1 FROM faq));
INSERT INTO faq (pertanyaan, jawaban, urutan)
SELECT * FROM (
    SELECT 'Di mana saja produk Capullet bisa dibeli?' AS pertanyaan, 'Produk kami tersedia di beberapa tempat, seperti Gerai Panglima Roti, Wisata Buah Antasari, Muara Kafe, Brownies Amanda Kalimantan Selatan, dan Farmer Market Mall SCP. Setiap Sabtu dan Minggu, Anda juga bisa menemukan kami di event Weekend UMKM.' AS jawaban, 1 AS urutan
    UNION ALL SELECT 'Apakah bisa pesan langsung dari rumah?', 'Bisa banget! Tapi untuk pengambilan langsung ke rumah, harus janjian dulu ya supaya kami bisa menyiapkan pesanan Anda dengan baik.', 2
    UNION ALL SELECT 'Metode pembayaran apa saja yang tersedia?', 'Anda bisa bayar dengan QRIS, transfer bank, atau cash saat pengambilan pesanan.', 3
    UNION ALL SELECT 'Apakah produk Capullet halal?', 'Semua bahan yang kami gunakan halal dan aman dikonsumsi, serta diproses secara higienis di dapur produksi kami.', 4
) AS seed WHERE @seed_faq;

-- ========================================
-- TENTANG_KAMI
-- urutan 1 = kisah utama, berikutnya ditampilkan sebagai kartu (Visi, Misi, ...)
-- ========================================
CREATE TABLE IF NOT EXISTS tentang_kami (
    id INT AUTO_INCREMENT PRIMARY KEY,
    judul_section VARCHAR(200),
    konten VARCHAR(5000) NOT NULL,
    gambar VARCHAR(255),                                                                    -- (tambahan, tidak di ERD)
    urutan INT DEFAULT 0,                                                                   -- (tambahan, tidak di ERD)
    is_aktif BOOLEAN DEFAULT TRUE,                                                          -- (tambahan, tidak di ERD)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,                                         -- (tambahan, tidak di ERD)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP              -- (tambahan, tidak di ERD)
);

SET @seed_tentang_kami := (NOT EXISTS (SELECT 1 FROM tentang_kami));
INSERT INTO tentang_kami (judul_section, konten, urutan)
SELECT * FROM (
    SELECT 'Kreasi keripik & frozen food dari Samarinda' AS judul_section, 'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.\n\nKami juga berkomitmen untuk terus berinovasi pada rasa dan varian produk, sehingga pelanggan selalu punya alasan untuk kembali menikmati camilan Capullet.' AS konten, 1 AS urutan
    UNION ALL SELECT 'Visi', 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', 2
    UNION ALL SELECT 'Misi', 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', 3
) AS seed WHERE @seed_tentang_kami;

-- ========================================
-- VIEW LAPORAN
-- Penjualan dirinci per produk. Belanja sederhana, jadi:
--   * belanja per produk hanya dari barang yang diberi id_produk
--   * selisih (laba kasar) dihitung KESELURUHAN per tanggal
--   * sentimen = ringkasan seluruh toko (testimoni tidak per produk)
-- ========================================
CREATE OR REPLACE VIEW v_laporan_produk AS
SELECT
    p.id_produk,
    p.nama_produk,
    COALESCE(s.total_terjual, 0)        AS total_terjual,
    COALESCE(s.total_pendapatan, 0)     AS total_pendapatan,
    COALESCE(b.total_belanja_produk, 0) AS total_belanja_produk
FROM produk p
LEFT JOIN (
    SELECT id_produk, SUM(jumlah) AS total_terjual, SUM(subtotal) AS total_pendapatan
    FROM detail_penjualan GROUP BY id_produk
) s ON s.id_produk = p.id_produk
LEFT JOIN (
    SELECT id_produk, SUM(subtotal) AS total_belanja_produk
    FROM detail_belanja WHERE id_produk IS NOT NULL GROUP BY id_produk
) b ON b.id_produk = p.id_produk
WHERE p.is_aktif = TRUE;

CREATE OR REPLACE VIEW v_ringkasan_harian AS
SELECT x.tanggal,
       SUM(x.penjualan) AS total_penjualan,
       SUM(x.belanja)   AS total_belanja,
       SUM(x.penjualan) - SUM(x.belanja) AS selisih
FROM (
    SELECT pj.tanggal_transaksi AS tanggal, SUM(dp.subtotal) AS penjualan, 0 AS belanja
    FROM penjualan pj
    JOIN detail_penjualan dp ON dp.id_penjualan = pj.id_penjualan
    GROUP BY pj.tanggal_transaksi
    UNION ALL
    SELECT b.tanggal_belanja, 0, SUM(db.subtotal)
    FROM belanja b
    JOIN detail_belanja db ON db.id_belanja = b.id_belanja
    GROUP BY b.tanggal_belanja
) x
GROUP BY x.tanggal;

CREATE OR REPLACE VIEW v_ringkasan_sentimen AS
SELECT COUNT(*)                                   AS total_ulasan,
       COALESCE(SUM(sentimen = 'positif'), 0)     AS ulasan_positif,
       COALESCE(SUM(sentimen = 'negatif'), 0)     AS ulasan_negatif,
       COALESCE(SUM(sentimen = 'campuran'), 0)    AS ulasan_campuran,
       COALESCE(SUM(sentimen IS NULL), 0)         AS belum_dianalisis,
       AVG(rating)                                AS rata_rata_rating
FROM testimoni
WHERE is_aktif = TRUE;

-- ========================================
-- DATA DUMMY (untuk uji laporan; tanpa data pelanggan)
-- ========================================
SET @seed_penjualan := (@seed_produk AND @seed_admin AND NOT EXISTS (SELECT 1 FROM penjualan));
INSERT INTO penjualan (id_penjualan, id_admin, tanggal_transaksi, total, catatan)
SELECT * FROM (
    SELECT 1 AS id_penjualan, 1 AS id_admin, '2026-11-23' AS tanggal_transaksi, 395000 AS total, 'Data dummy' AS catatan
    UNION ALL SELECT 2, 1, '2026-11-24', 340000, 'Data dummy'
    UNION ALL SELECT 3, 1, '2026-11-25', 525000, 'Data dummy'
) AS seed WHERE @seed_penjualan;

SET @seed_detail_penjualan := (@seed_penjualan);
INSERT INTO detail_penjualan (id_penjualan, id_produk, harga_satuan, jumlah, subtotal)
SELECT * FROM (
    SELECT 1 AS id_penjualan, 1 AS id_produk, 23000 AS harga_satuan, 10 AS jumlah, 230000 AS subtotal
    UNION ALL SELECT 1, 3, 33000, 5, 165000
    UNION ALL SELECT 2, 2, 25000, 8, 200000
    UNION ALL SELECT 2, 5, 7000, 20, 140000
    UNION ALL SELECT 3, 4, 35000, 6, 210000
    UNION ALL SELECT 3, 6, 20000, 10, 200000
    UNION ALL SELECT 3, 1, 23000, 5, 115000
) AS seed WHERE @seed_detail_penjualan;

SET @seed_belanja := (@seed_produk AND @seed_admin AND NOT EXISTS (SELECT 1 FROM belanja));
INSERT INTO belanja (id_belanja, id_admin, tanggal_belanja, total, catatan)
SELECT * FROM (
    SELECT 1 AS id_belanja, 1 AS id_admin, '2026-11-22' AS tanggal_belanja, 145000 AS total, 'Data dummy (format mengikuti buku kas UMKM)' AS catatan
    UNION ALL SELECT 2, 1, '2026-11-23', 156000, 'Data dummy'
    UNION ALL SELECT 3, 1, '2026-11-24', 245000, 'Data dummy'
) AS seed WHERE @seed_belanja;

-- id_produk terisi hanya bila barang jelas untuk satu produk; jumlah/satuan boleh kosong
SET @seed_detail_belanja := (@seed_belanja);
INSERT INTO detail_belanja (id_belanja, id_produk, nama_barang, jumlah, satuan, subtotal)
SELECT * FROM (
    SELECT 1 AS id_belanja, 3 AS id_produk, 'Smokebeef' AS nama_barang, 2 AS jumlah, 'pack' AS satuan, 63000 AS subtotal
    UNION ALL SELECT 1, 3, 'Anchor mozarella', NULL, NULL, 35000
    UNION ALL SELECT 1, 3, 'Mayonaise', NULL, NULL, 27000
    UNION ALL SELECT 1, NULL, 'Telur', NULL, NULL, 20000
    UNION ALL SELECT 2, NULL, 'Thinwall', NULL, NULL, 30000
    UNION ALL SELECT 2, NULL, 'Saos tomat', NULL, NULL, 16000
    UNION ALL SELECT 2, NULL, 'Minyak goreng', NULL, NULL, 110000
    UNION ALL SELECT 3, NULL, 'Dada ayam', 2, 'kg', 98000
    UNION ALL SELECT 3, 2, 'Kulit ayam', 4, 'kg', 147000
) AS seed WHERE @seed_detail_belanja;

-- Ulasan dummy untuk toko (sumber = 'dummy', dicantumkan di README)
SET @seed_testimoni := (NOT EXISTS (SELECT 1 FROM testimoni));
INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, sentimen)
SELECT * FROM (
    SELECT 'Pelanggan A' AS nama_pemberi, 5 AS rating, 'dummy' AS sumber, 'Produknya enak dan pelayanannya ramah, bakal pesan lagi.' AS isi_testimoni, 'positif' AS sentimen
    UNION ALL SELECT 'Pelanggan B', 2, 'dummy', 'Pesanan datang agak lama dan kemasannya kurang rapi.', 'negatif'
    UNION ALL SELECT 'Pelanggan C', 5, 'dummy', 'Risolnya isiannya melimpah, harga sepadan dengan rasanya.', 'positif'
    UNION ALL SELECT 'Pelanggan D', 2, 'dummy', 'Rasanya terlalu asin untuk selera saya.', 'negatif'
) AS seed WHERE @seed_testimoni;

-- ========================================
-- TOKEN_DICABUT (tambahan, tidak di ERD)
-- Token login (JWT) yang sudah dicabut karena admin logout. Baris otomatis dibersihkan
-- oleh backend setelah token kedaluwarsa, jadi tabel ini tetap kecil.
-- ========================================
CREATE TABLE IF NOT EXISTS token_dicabut (
    jti VARCHAR(64) PRIMARY KEY,                    -- ID unik token
    id_admin INT NULL,
    kedaluwarsa TIMESTAMP NOT NULL,                 -- waktu token habis berlaku (UTC)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE CASCADE,
    INDEX idx_token_kedaluwarsa (kedaluwarsa)
);

-- ========================================
-- LOG_AKTIVITAS (tambahan, tidak di ERD)
-- Catatan aktivitas admin: login (berhasil/gagal), logout, ganti kata sandi,
-- serta tambah/ubah/hapus data di panel admin. Disimpan 180 hari.
-- ========================================
CREATE TABLE IF NOT EXISTS log_aktivitas (
    id_log BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_admin INT NULL,
    nama_admin VARCHAR(100) NULL,                   -- disalin saat kejadian (tetap terbaca walau akun dihapus)
    aksi VARCHAR(20) NOT NULL,                      -- login | login_gagal | logout | ganti_password | tambah | ubah | hapus
    modul VARCHAR(50) NOT NULL,                     -- mis. Produk, Pesanan, Akun
    id_data VARCHAR(50) NULL,                       -- id data yang diubah (bila ada)
    keterangan VARCHAR(500) NULL,
    ip VARCHAR(45) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_log_waktu (created_at),
    INDEX idx_log_admin (id_admin)
);

-- ========================================
-- RIWAYAT_AI (tambahan, tidak di ERD)
-- Riwayat setiap pemanggilan layanan AI, berhasil maupun gagal:
--   layanan 'deskripsi' = Gen AI (Gemini) membuat deskripsi produk
--   layanan 'sentimen'  = model Naive Bayes menganalisis sentimen ulasan
-- Disimpan 365 hari (AI_HISTORY_DAYS di backend/.env).
-- ========================================
CREATE TABLE IF NOT EXISTS riwayat_ai (
    id_riwayat BIGINT AUTO_INCREMENT PRIMARY KEY,
    layanan VARCHAR(20) NOT NULL,                   -- deskripsi | sentimen
    id_admin INT NULL,                              -- kosong = dipicu pelanggan (ulasan baru)
    nama_admin VARCHAR(100) NULL,
    model VARCHAR(100) NULL,                        -- mis. gemini-3.5-flash-lite, naive-bayes
    input TEXT NULL,                                -- data yang dikirim ke AI (JSON)
    output TEXT NULL,                               -- hasil dari AI (JSON)
    status VARCHAR(10) NOT NULL,                    -- berhasil | gagal
    pesan_error VARCHAR(500) NULL,
    durasi_ms INT NULL,                             -- lama proses (milidetik)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin) ON DELETE SET NULL,
    INDEX idx_riwayat_ai_waktu (created_at),
    INDEX idx_riwayat_ai_layanan (layanan, status)
) DEFAULT CHARSET=utf8mb4;

-- ========================================
-- PENYESUAIAN DATABASE LAMA (tidak berpengaruh pada database baru)
-- ========================================
-- a. CHECK kolom testimoni.sumber: bila masih versi lama ('asli','dummy' saja), ganti dengan yang mengizinkan 'google'.
--    Nama CHECK lama berbeda-beda (testimoni_chk_2, dll.), jadi dicari otomatis lewat information_schema.
SET @chk_lama := (
    SELECT tc.CONSTRAINT_NAME
    FROM information_schema.TABLE_CONSTRAINTS tc
    JOIN information_schema.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'testimoni' AND tc.CONSTRAINT_TYPE = 'CHECK'
      AND cc.CHECK_CLAUSE LIKE '%sumber%' AND cc.CHECK_CLAUSE NOT LIKE '%google%'
    LIMIT 1);
SET @sql := IF(@chk_lama IS NULL, 'DO 0', CONCAT('ALTER TABLE testimoni DROP CHECK `', @chk_lama, '`'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ada_chk_google := (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS tc
    JOIN information_schema.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'testimoni' AND tc.CONSTRAINT_TYPE = 'CHECK'
      AND cc.CHECK_CLAUSE LIKE '%sumber%' AND cc.CHECK_CLAUSE LIKE '%google%');
SET @sql := IF(@ada_chk_google > 0, 'DO 0',
    'ALTER TABLE testimoni ADD CONSTRAINT chk_testimoni_sumber CHECK (sumber IN (''asli'', ''google'', ''dummy''))');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- c. Kolom admin.password_changed_at (untuk menolak token lama setelah kata sandi diganti)
SET @ada_kolom := (SELECT COUNT(*) FROM information_schema.COLUMNS
                   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admin' AND COLUMN_NAME = 'password_changed_at');
SET @sql := IF(@ada_kolom > 0, 'DO 0', 'ALTER TABLE admin ADD COLUMN password_changed_at TIMESTAMP NULL AFTER email');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- d. Kolom Kebijakan Privasi yang bisa diedit di Konten toko (pengaturan_toko.privacy_policy & privacy_updated_at)
SET @ada_kolom := (SELECT COUNT(*) FROM information_schema.COLUMNS
                   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pengaturan_toko' AND COLUMN_NAME = 'privacy_policy');
SET @sql := IF(@ada_kolom > 0, 'DO 0',
    'ALTER TABLE pengaturan_toko ADD COLUMN privacy_policy TEXT NULL AFTER footer_description, ADD COLUMN privacy_updated_at TIMESTAMP NULL AFTER privacy_policy');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- e. CHECK kolom testimoni.sentimen: versi lama hanya 'positif','negatif' → ganti agar menerima 'campuran'
--    (model sentimen kini 3 kelas). Data yang ada tidak berubah.
SET @chk_lama := (
    SELECT tc.CONSTRAINT_NAME
    FROM information_schema.TABLE_CONSTRAINTS tc
    JOIN information_schema.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'testimoni' AND tc.CONSTRAINT_TYPE = 'CHECK'
      AND cc.CHECK_CLAUSE LIKE '%sentimen%' AND cc.CHECK_CLAUSE NOT LIKE '%campuran%'
    LIMIT 1);
SET @sql := IF(@chk_lama IS NULL, 'DO 0', CONCAT('ALTER TABLE testimoni DROP CHECK `', @chk_lama, '`'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ada_chk_campuran := (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS tc
    JOIN information_schema.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'testimoni' AND tc.CONSTRAINT_TYPE = 'CHECK'
      AND cc.CHECK_CLAUSE LIKE '%sentimen%' AND cc.CHECK_CLAUSE LIKE '%campuran%');
SET @sql := IF(@ada_chk_campuran > 0, 'DO 0',
    'ALTER TABLE testimoni ADD CONSTRAINT chk_testimoni_sentimen CHECK (sentimen IS NULL OR sentimen IN (''positif'', ''negatif'', ''campuran''))');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- b. Tabel testimoni memakai utf8mb4 (ulasan Google berisi emoji 😋👍🏻)
ALTER TABLE testimoni CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ========================================
-- ULASAN GOOGLE MAPS (hasil Outscraper, 17 Des 2026)
--   * 30 ulasan bertulisan (5 ulasan yang hanya berisi bintang tidak dimasukkan)
--   * nama_pemberi = nama akun Google; created_at = waktu ulasan di Google (UTC)
--   * sentimen dibiarkan kosong -> analisis lewat admin: Ulasan & Sentimen -> tombol analisis
--     (ai-service harus berjalan agar dinilai model Naive Bayes)
--   * tidak dobel: tiap ulasan hanya dimasukkan bila isinya belum ada
-- ========================================
INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Sri PujiAstutik', 5, 'google', 'Usus & kulit nya renyah ga amis sama sekali, pedes & gurihnya pas. Owner nya ramah bgt 😍. Worth it to buy banget kuyyy di pesennn 😎😎', '2021-07-08 05:08:38'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Usus & kulit nya renyah ga amis sama sekali, pedes & gurihnya pas. Owner nya ramah bgt 😍. Worth it to buy banget kuyyy di pesennn 😎😎');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Yulia Ardianti', 5, 'google', 'Suka bangettt baru sehari nyampek udah tinggal setengah, gak sampek 2hari udah habis aja. Rasa khas manis pedas dan daun jeruknya berasaaaa banget. Recommended!!!!', '2021-07-10 04:05:02'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Suka bangettt baru sehari nyampek udah tinggal setengah, gak sampek 2hari udah habis aja. Rasa khas manis pedas dan daun jeruknya berasaaaa banget. Recommended!!!!');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Dyah Sari', 5, 'google', 'Suka Bangeeeettttt', '2021-07-10 04:17:55'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Suka Bangeeeettttt');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'riska andriliani', 5, 'google', 'Kalo udah makan gak mau berenti, bikin ketagihan 👍🏻', '2021-07-10 04:18:30'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Kalo udah makan gak mau berenti, bikin ketagihan 👍🏻');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Elok Mahmudah', 5, 'google', 'aq dah nyobain keripik kulitnya... jujur keripiknya renyah, rasanya enak & gurih. Bisa request level pedes jg lho. pokoknya.. sekali coba pasti pengen lagi dan lagi.', '2021-07-10 05:06:42'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'aq dah nyobain keripik kulitnya... jujur keripiknya renyah, rasanya enak & gurih. Bisa request level pedes jg lho. pokoknya.. sekali coba pasti pengen lagi dan lagi.');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'trawasisme trawasisme', 5, 'google', 'Rasax uenakkk anak saya suka, berapapun belix pasti habis dlm 1 hari,, 👍👍👍👍sllu favorit ❤️❤️', '2021-07-10 05:43:28'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Rasax uenakkk anak saya suka, berapapun belix pasti habis dlm 1 hari,, 👍👍👍👍sllu favorit ❤️❤️');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'wati rusdio', 5, 'google', 'American risoles mantap enakkk banget sekali goreng langsung habis risoles coklatnya juga mantap gak bisa berhenti ngemilnya enakkk banget pokoknya rekomendasi ya teman2.....', '2021-07-11 06:22:58'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'American risoles mantap enakkk banget sekali goreng langsung habis risoles coklatnya juga mantap gak bisa berhenti ngemilnya enakkk banget pokoknya rekomendasi ya teman2.....');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Winarti Wina', 5, 'google', 'Beli kripik ususnya enak deh lain dr yg lain bumbunya meresap banget, packingnya juga bagus aman dr samarinda ke malang,', '2021-07-11 06:35:44'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Beli kripik ususnya enak deh lain dr yg lain bumbunya meresap banget, packingnya juga bagus aman dr samarinda ke malang,');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Rima oktavianti', 5, 'google', 'Sy sdh order dua kali karena sangat suka dengan kripik kulitnya. Enak bisa request pedasnya Bisa d kirim juga ke luar kota soalnya sy tinggal d balikpapan Hehheehhe Sukses terus untuk usahanya ya mbak 😇', '2021-07-12 02:10:00'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Sy sdh order dua kali karena sangat suka dengan kripik kulitnya. Enak bisa request pedasnya Bisa d kirim juga ke luar kota soalnya sy tinggal d balikpapan Hehheehhe Sukses terus untuk usahanya ya mbak 😇');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'yuvi elva', 5, 'google', 'Langganan aku nih, risoles nya juarakkk 👍🏻 makanan nya gak ada yg zonk :") enak semuaa', '2021-07-12 04:48:27'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Langganan aku nih, risoles nya juarakkk 👍🏻 makanan nya gak ada yg zonk :") enak semuaa');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT '2.0 Wie SUGA', 5, 'google', 'Samarinda jakarta cuma 2 hr smpe..kaget aq loh..udh lama ngilerr tp krn jauh kufikir cari dlu lah yg dkt2..tp ko g semenarik ini ususnya..udh kubayangkan rasanya tuh pedes kriuk wangi daun jeruk..MasyaAllah pas smpe lgsg dibuka trus dimakan..sesuaiii yg kumau..kriuk pedes wangi..pokonya enaak .. aku suka aku suka😉', '2021-07-13 03:39:32'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Samarinda jakarta cuma 2 hr smpe..kaget aq loh..udh lama ngilerr tp krn jauh kufikir cari dlu lah yg dkt2..tp ko g semenarik ini ususnya..udh kubayangkan rasanya tuh pedes kriuk wangi daun jeruk..MasyaAllah pas smpe lgsg dibuka trus dimakan..sesuaiii yg kumau..kriuk pedes wangi..pokonya enaak .. aku suka aku suka😉');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'yulita arini', 5, 'google', 'Saya sudh pernh coba mustofa usus nya, enak dan gurih. Level kepedasan jga bisa di req, kemasan juga oke bisa di daur ulang. Overall good 😆', '2021-07-13 10:14:06'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Saya sudh pernh coba mustofa usus nya, enak dan gurih. Level kepedasan jga bisa di req, kemasan juga oke bisa di daur ulang. Overall good 😆');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Natali Indah Sari', 5, 'google', 'Sudah order dan rasanya makyuss, aku tipe yg gk terlalu suka kulit ayam tpi klo yg ini jdi doyan bgt', '2021-07-14 00:32:08'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Sudah order dan rasanya makyuss, aku tipe yg gk terlalu suka kulit ayam tpi klo yg ini jdi doyan bgt');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Apri Mursih', 5, 'google', 'Rasanya juara banget. Renyah, gurih, pedas, asin dan manis. Bikin nagih dan susah berhenti ngunyah. Pokoknya recommended. Kalian nyesel kalo gak nyoba 🥰🥰', '2021-09-17 09:17:27'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Rasanya juara banget. Renyah, gurih, pedas, asin dan manis. Bikin nagih dan susah berhenti ngunyah. Pokoknya recommended. Kalian nyesel kalo gak nyoba 🥰🥰');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Shofya Aya', 5, 'google', 'Rasanya pas bagi saya dan keluarga, karena tidak pake MSG. Dan bisa request lho ukuran pedasnya🤩🤩🤩', '2022-04-29 07:41:25'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Rasanya pas bagi saya dan keluarga, karena tidak pake MSG. Dan bisa request lho ukuran pedasnya🤩🤩🤩');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Amelia Setyawaty', 5, 'google', 'Alhamdulillah akhirnya ngerasain juga keripik usus n kulit mustofanya mb Utari 🥰 Enaaakkk bgt, baru dtg td pagi, skr dah tinggal setengah 🤭 must try pokoke 👌 bisa request gak pedas, pedas sedang n pedas banget 👌 Trus Es Yahuut n Es Coffee Jelly juga yummy, manisnya pas, bahan² premium hehehe 👍 recommended lah pokoknya... Next mau coba menu² yg lain 😍 Maacih lho mb suka ksi diskon hihihi 🤭 Sukses terus ya mb jualannya, lancar rezekinya, sehat selalu 🤲🏻 MaasyaaALLAH... BarakALLAH 🙏🏻 🤗😘💜', '2022-06-12 09:23:29'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Alhamdulillah akhirnya ngerasain juga keripik usus n kulit mustofanya mb Utari 🥰 Enaaakkk bgt, baru dtg td pagi, skr dah tinggal setengah 🤭 must try pokoke 👌 bisa request gak pedas, pedas sedang n pedas banget 👌 Trus Es Yahuut n Es Coffee Jelly juga yummy, manisnya pas, bahan² premium hehehe 👍 recommended lah pokoknya... Next mau coba menu² yg lain 😍 Maacih lho mb suka ksi diskon hihihi 🤭 Sukses terus ya mb jualannya, lancar rezekinya, sehat selalu 🤲🏻 MaasyaaALLAH... BarakALLAH 🙏🏻 🤗😘💜');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Livia Nur Safitri', 5, 'google', 'Jujur ini enak banget keripik usus dan kulit nya. Setiap kali makan selalu bikin nagih dan ga bisa berhenti. Worth it sih untuk harga dan rasa nya yang juara dan seenak itu. Bisa request pedas, ga pakai pengawet, bisa kirim keluar kota juga, bisa jadi oleh oleh, dan benar benar fresh (order dulu baru di buatin). Wajib coba sihh ini 😭❤️', '2022-08-20 00:44:17'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Jujur ini enak banget keripik usus dan kulit nya. Setiap kali makan selalu bikin nagih dan ga bisa berhenti. Worth it sih untuk harga dan rasa nya yang juara dan seenak itu. Bisa request pedas, ga pakai pengawet, bisa kirim keluar kota juga, bisa jadi oleh oleh, dan benar benar fresh (order dulu baru di buatin). Wajib coba sihh ini 😭❤️');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'cemerlang jhose', 5, 'google', 'Keripiknya renyah ga keras, ga banyak tepung juga Risolnya enak2 semua Apalagi es yahut dan kopi jeli dessertnya.... Terbaik👍 Oh ya pudingnya juga enak banget.. Padet tapi lembut, rasanya ngopi lain dari yang lain👍👍', '2022-09-23 07:01:26'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Keripiknya renyah ga keras, ga banyak tepung juga Risolnya enak2 semua Apalagi es yahut dan kopi jeli dessertnya.... Terbaik👍 Oh ya pudingnya juga enak banget.. Padet tapi lembut, rasanya ngopi lain dari yang lain👍👍');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Tri Ambar Iswati', 5, 'google', 'Kripuk usus & kulit mantap.', '2022-09-28 04:55:09'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Kripuk usus & kulit mantap.');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Nur Halizah', 5, 'google', 'Rasa nya enak, cocok nih d makan sm nasi hangat, 🤤🤤 Next mau cobain level pedas👍', '2025-04-29 12:37:47'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Rasa nya enak, cocok nih d makan sm nasi hangat, 🤤🤤 Next mau cobain level pedas👍');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Muhammad Nurfadjar Firdauz', 5, 'google', 'Produk ususnya saya suka yang original tidak pedas. Kerasnya pas, krenyes, dan gurihnya mantap. Produk minumannya juga tidak kalah keren, seperti favorit saya susu yakult dan es nutella Recommended buat dicoba 👍', '2025-04-30 07:18:31'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Produk ususnya saya suka yang original tidak pedas. Kerasnya pas, krenyes, dan gurihnya mantap. Produk minumannya juga tidak kalah keren, seperti favorit saya susu yakult dan es nutella Recommended buat dicoba 👍');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Oryza maghfirotunisa', 5, 'google', 'Produksi usu ter the best untuk samarinda, enak renyah dan 1 lagi rasanya ga bisa bikin lupaaaaa', '2025-05-20 10:06:22'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Produksi usu ter the best untuk samarinda, enak renyah dan 1 lagi rasanya ga bisa bikin lupaaaaa');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Inayah Ramadhani', 5, 'google', 'ENAK BGTT KRIPIK KULITNYA WAJIB BELI😋😋👍🏻👍🏻', '2025-10-11 11:31:44'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'ENAK BGTT KRIPIK KULITNYA WAJIB BELI😋😋👍🏻👍🏻');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Muhammad Naufal Adi Brata', 5, 'google', 'enak banget kulitnya', '2025-10-11 11:31:48'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'enak banget kulitnya');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Andi Nurfadillah Hasan', 5, 'google', 'enakkk banget', '2025-10-11 11:32:07'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'enakkk banget');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'PELANGIJAYA.2024', 5, 'google', 'Enak dan sudah lama langganan Rekomen banget', '2025-10-15 03:26:42'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Enak dan sudah lama langganan Rekomen banget');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Miyuky', 5, 'google', 'Kulitnya superb, krispi dan gurih, porsi juga banyak, gak nyesal beli disini, rekomended buat yang suka kulit ayam 🤩', '2026-02-14 03:09:10'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Kulitnya superb, krispi dan gurih, porsi juga banyak, gak nyesal beli disini, rekomended buat yang suka kulit ayam 🤩');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'khavidan shaffaat', 5, 'google', 'Sangat murah dan sedap😋', '2026-02-14 11:30:15'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Sangat murah dan sedap😋');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Fatma Wulandari', 5, 'google', 'Semoga usaha semakin sukses, lancar, dan semakin berkembang ke depannya. Semangat terus untuk usahanya! 😊', '2026-10-12 07:43:26'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Semoga usaha semakin sukses, lancar, dan semakin berkembang ke depannya. Semangat terus untuk usahanya! 😊');

INSERT INTO testimoni (nama_pemberi, rating, sumber, isi_testimoni, created_at)
SELECT 'Devinci Rebon', 5, 'google', 'Keripik ususnya enak, rasanya gurih dan renyah. Bumbunya juga terasa, cocok banget buat camilan atau teman makan nasi. Sekali makan bikin pengen nambah lagi 😄 Recommended banget, semoga makin laris ya!', '2026-10-21 11:04:20'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM testimoni WHERE sumber = 'google' AND isi_testimoni = 'Keripik ususnya enak, rasanya gurih dan renyah. Bumbunya juga terasa, cocok banget buat camilan atau teman makan nasi. Sekali makan bikin pengen nambah lagi 😄 Recommended banget, semoga makin laris ya!');