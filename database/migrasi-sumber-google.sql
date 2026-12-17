-- Migrasi: izinkan testimoni.sumber = 'google' (ulasan hasil scraping Google Maps)
-- Jalankan SEKALI pada database yang sudah ada. Database baru cukup import capullet.sql.
--
-- MySQL memberi nama CHECK otomatis sesuai urutan di CREATE TABLE:
--   testimoni_chk_1 = rating, testimoni_chk_2 = sumber, testimoni_chk_3 = sentimen.
-- Kalau ragu, cek dulu dengan:  SHOW CREATE TABLE testimoni;
-- lalu ganti nama constraint di bawah sesuai CHECK yang berisi (sumber IN ('asli','dummy')).

ALTER TABLE testimoni DROP CHECK testimoni_chk_2;
ALTER TABLE testimoni ADD CONSTRAINT chk_testimoni_sumber CHECK (sumber IN ('asli', 'google', 'dummy'));
