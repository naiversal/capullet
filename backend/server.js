/**
 * RESTful API Capullet – Node.js + Express + MySQL
 * Semua endpoint berada di bawah /api, gambar upload di /uploads.
 * Format respons: { success, message, data } | error: { success: false, message, errors }
 */
require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { apiLimiter } = require('./middlewares/rateLimitMiddleware');
const { auditTrail } = require('./config/activityLog');
const { testConnection } = require('./config/db');
const { ensureDefaultAdmin } = require('./controllers/authController');
const { ensureContentSchema } = require('./controllers/contentController');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const IS_PROD = process.env.NODE_ENV === 'production';

// ---------- pemeriksaan konfigurasi keamanan ----------
// JWT_SECRET yang lemah / contoh dari .env.example = siapa pun bisa membuat token admin palsu.
const WEAK_SECRETS = ['ganti-dengan-string-rahasia-yang-panjang', 'capullet-dev-secret', 'secret', 'rahasia'];
const secret = process.env.JWT_SECRET || '';
const secretIsWeak = !secret || secret.length < 32 || WEAK_SECRETS.includes(secret);
const origins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
if (IS_PROD) {
  const problems = [];
  if (secretIsWeak) problems.push('JWT_SECRET wajib diisi string acak minimal 32 karakter (bukan nilai contoh).');
  if (!origins.length) problems.push('CORS_ORIGIN wajib diisi alamat website (mis. https://capullet.com).');
  if (problems.length) {
    console.error(`❌ Konfigurasi produksi belum aman:\n - ${problems.join('\n - ')}`);
    console.error('   Buat secret acak dengan: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
    process.exit(1);
  }
} else if (secretIsWeak) {
  // mode pengembangan: pakai secret acak sementara (token tidak berlaku lagi setelah server di-restart)
  console.warn('⚠️  JWT_SECRET kosong/lemah – memakai secret acak sementara. Isi JWT_SECRET di .env sebelum online.');
  process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
}

// Di balik proxy/hosting (Nginx, Railway, Render, dll.) isi TRUST_PROXY=1 agar rate limit membaca IP asli.
const rawTrustProxy = process.env.TRUST_PROXY && process.env.TRUST_PROXY.trim();
if (rawTrustProxy) {
  const normalizedTrustProxy = rawTrustProxy.toLowerCase();
  if (normalizedTrustProxy === 'true') app.set('trust proxy', true);
  else if (normalizedTrustProxy === 'false') app.set('trust proxy', false);
  else if (/^\d+$/.test(rawTrustProxy)) app.set('trust proxy', Number(rawTrustProxy));
  else app.set('trust proxy', rawTrustProxy);
}

// ---------- middleware global ----------
app.disable('x-powered-by');
// Header keamanan; gambar /uploads boleh dimuat dari domain frontend yang berbeda
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// Produksi: hanya origin di CORS_ORIGIN. Pengembangan: bila kosong, semua origin diizinkan.
app.use(cors({ origin: origins.length ? origins : !IS_PROD }));
app.use('/api', apiLimiter);
// Catat otomatis setiap tambah/ubah/hapus data oleh admin ke tabel log_aktivitas
app.use('/api', auditTrail);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
const { UPLOAD_ROOT, seedUploads } = require('./config/helpers');
const seeded = seedUploads();
if (seeded) console.log(`📁 ${seeded} gambar bawaan disalin / diperbarui di ${UPLOAD_ROOT}`);
// ?w=320|640|960 → versi kecil WebP untuk kartu & daftar (config/imageResize.js); tanpa ?w → file asli
app.get('/uploads/images/:file', require('./config/imageResize').serveResized);
app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d' }));

// ---------- routes ----------
app.get('/api', (req, res) => res.json({ success: true, message: 'Capullet API berjalan', data: { version: '1.0.0' } }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));
app.use('/api/purchases', require('./routes/purchaseRoutes'));
app.use('/api/content', require('./routes/contentRoutes'));
app.use('/api/activity-logs', require('./routes/activityRoutes'));
app.use('/api/ai-history', require('./routes/aiHistoryRoutes'));
app.use('/api', require('./routes/reportRoutes')); // /api/dashboard, /api/reports/*
app.use('/api', require('./routes/seoRoutes')); // /api/sitemap.xml

// 404 endpoint API
app.use('/api', (req, res) => res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` }));

// ---------- error handler ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, message: 'Format JSON tidak valid' });
  if (err.type === 'entity.too.large') return res.status(413).json({ success: false, message: 'Data yang dikirim terlalu besar' });
  // Jaring pengaman: data yang lolos validasi tapi ditolak MySQL (terlalu panjang / format salah) → 422, bukan 500
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_CHECK_CONSTRAINT_VIOLATED'].includes(err.code)) {
    // dicatat agar penyebab pastinya bisa dilihat di log hosting (pengunjung hanya melihat pesan umum)
    console.warn(`[db-422] ${req.method} ${req.originalUrl}: ${err.code} – ${err.sqlMessage || err.message}`);
    return res.status(422).json({ success: false, message: 'Data tidak valid atau terlalu panjang' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Terjadi kesalahan pada server' : err.message,
    ...(err.errors && { errors: err.errors }),
  });
});

// ---------- start ----------
(async () => {
  try {
    await testConnection();
    if (await ensureDefaultAdmin()) {
      console.log(`👤 Admin default dibuat: ${process.env.ADMIN_USERNAME || 'admin'} / ${process.env.ADMIN_PASSWORD || 'admin123'} (segera ganti kata sandinya)`);
    }
    // kolom baru untuk database lama; gagal (mis. user DB tanpa hak ALTER) tidak menghentikan server
    try {
      if (await ensureContentSchema()) console.log('🛠️  Kolom pengaturan_toko.keunggulan ditambahkan ke database');
    } catch (err) {
      console.warn(`⚠️  Kolom pengaturan_toko.keunggulan belum ada dan gagal ditambahkan otomatis (${err.message}). Jalankan ALTER TABLE di README.`);
    }
    app.listen(PORT, () => console.log(`✅ Capullet API berjalan di http://localhost:${PORT}/api`));
  } catch (err) {
    console.error('❌ Gagal terhubung ke MySQL. Periksa DB_* di file .env dan pastikan database/capullet.sql sudah di-import.');
    console.error(err.message);
    process.exit(1);
  }
})();

module.exports = app;
