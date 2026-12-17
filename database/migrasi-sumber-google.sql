-- =====================================================================
-- Migrasi: ulasan Google Maps untuk tabel testimoni
--   1. Izinkan testimoni.sumber = 'google'
--   2. Pastikan tabel testimoni memakai utf8mb4 (ulasan Google berisi emoji)
--   3. Masukkan 30 ulasan Google Maps Capullet (hasil Outscraper, 17 Des 2026), belum dianalisis sentimennya
--
-- Jalankan SEKALI pada database yang sudah ada.
-- Bagian 3 aman dijalankan ulang: ulasan yang sama tidak akan dobel.
-- Catatan: 5 ulasan di file Outscraper hanya berisi bintang tanpa teks, jadi tidak dimasukkan.
-- =====================================================================

USE capullet;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. CHECK kolom sumber  →  PILIH SATU blok sesuai database kalian, hapus tanda -- di depannya.
--    Cek jenis database dengan:  SELECT VERSION();   (ada tulisan "MariaDB" = blok B)
--    Lewati bagian ini bila database di-import ulang dari capullet.sql terbaru.
-- ---------------------------------------------------------------------

-- A. MySQL 8: CHECK otomatis bernama testimoni_chk_2 (1 = rating, 2 = sumber, 3 = sentimen).
--    Kalau ragu, cek namanya dengan: SHOW CREATE TABLE testimoni;
-- ALTER TABLE testimoni DROP CHECK testimoni_chk_2;
-- ALTER TABLE testimoni ADD CONSTRAINT chk_testimoni_sumber CHECK (sumber IN ('asli', 'google', 'dummy'));

-- B. MariaDB / XAMPP: CHECK menempel pada kolom, jadi kolomnya didefinisikan ulang.
-- ALTER TABLE testimoni MODIFY sumber VARCHAR(10) NOT NULL DEFAULT 'asli' CHECK (sumber IN ('asli', 'google', 'dummy'));

-- ---------------------------------------------------------------------
-- 2. Charset utf8mb4 (supaya emoji 😋👍🏻 bisa disimpan)
-- ---------------------------------------------------------------------
ALTER TABLE testimoni CONVERT TO CHARACTER SET utf8mb4;

-- ---------------------------------------------------------------------
-- 3. Data ulasan Google Maps
--   - nama_pemberi = nama akun Google pengulas (author_title)
--   - created_at   = waktu ulasan dibuat di Google (UTC, sama seperti data lain di database)
--   - sentimen dibiarkan kosong (NULL). Setelah migrasi, buka admin → Ulasan & Sentimen
--     lalu tekan tombol analisis (ai-service harus berjalan agar dinilai model Naive Bayes).
-- ---------------------------------------------------------------------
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