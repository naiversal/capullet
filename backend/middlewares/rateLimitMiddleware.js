/**
 * Pembatas jumlah permintaan (rate limit) per alamat IP.
 * - loginLimiter  : mencegah brute force kata sandi admin (hanya percobaan GAGAL yang dihitung)
 * - reviewLimiter : mencegah spam ulasan dari form publik
 * - orderLimiter  : mencegah spam pesanan dari form publik
 * - apiLimiter    : batas umum seluruh API (longgar, hanya untuk menahan banjir request)
 *
 * Batas bisa diubah lewat .env (lihat .env.example). Bila backend berada di balik proxy/hosting
 * (Nginx, Railway, Render, dll.), isi TRUST_PROXY=1 agar IP asli pengunjung yang dihitung.
 */
const rateLimit = require('express-rate-limit');
const { clientIp } = require('../config/clientIp');

const num = (value, fallback) => (Number(value) > 0 ? Number(value) : fallback);

const limiter = ({ windowMinutes, max, message, ...rest }) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => clientIp(req), // IP asli pengunjung (lihat config/clientIp.js)
    handler: (req, res, next, options) =>
      res.status(options.statusCode).json({
        success: false,
        message: `${message} Coba lagi dalam ${Math.ceil(windowMinutes)} menit.`,
      }),
    ...rest,
  });

const loginLimiter = limiter({
  windowMinutes: num(process.env.LOGIN_LIMIT_WINDOW_MIN, 15),
  max: num(process.env.LOGIN_LIMIT_MAX, 5),
  skipSuccessfulRequests: true, // login berhasil tidak menambah hitungan
  message: 'Terlalu banyak percobaan login yang gagal.',
});

const reviewLimiter = limiter({
  windowMinutes: num(process.env.REVIEW_LIMIT_WINDOW_MIN, 60),
  max: num(process.env.REVIEW_LIMIT_MAX, 3),
  message: 'Anda sudah mengirim beberapa ulasan.',
});

const orderLimiter = limiter({
  windowMinutes: num(process.env.ORDER_LIMIT_WINDOW_MIN, 15),
  max: num(process.env.ORDER_LIMIT_MAX, 10),
  message: 'Terlalu banyak pesanan dalam waktu singkat.',
});

const apiLimiter = limiter({
  windowMinutes: 1,
  max: num(process.env.API_LIMIT_PER_MIN, 300),
  message: 'Terlalu banyak permintaan.',
});

/**
 * Batas kedua per KONEKSI (req.ip dari proxy Railway, tidak bisa dipalsukan lewat header).
 * Header IP pengunjung (CLIENT_IP_HEADER) bisa diisi sembarang oleh orang yang memanggil
 * backend langsung tanpa lewat Vercel; batas ini tetap menahan mereka.
 * Pengunjung lewat Vercel berbagi beberapa IP server Vercel, jadi angkanya dibuat longgar.
 */
const perConnection = (opts) => limiter({ ...opts, keyGenerator: (req) => `conn:${req.ip}` });

const loginConnLimiter = perConnection({
  windowMinutes: num(process.env.LOGIN_LIMIT_WINDOW_MIN, 15),
  max: num(process.env.LOGIN_CONN_LIMIT_MAX, 30),
  skipSuccessfulRequests: true,
  message: 'Terlalu banyak percobaan login yang gagal.',
});

const reviewConnLimiter = perConnection({
  windowMinutes: num(process.env.REVIEW_LIMIT_WINDOW_MIN, 60),
  max: num(process.env.REVIEW_CONN_LIMIT_MAX, 30),
  message: 'Terlalu banyak ulasan dalam waktu singkat.',
});

const orderConnLimiter = perConnection({
  windowMinutes: num(process.env.ORDER_LIMIT_WINDOW_MIN, 15),
  max: num(process.env.ORDER_CONN_LIMIT_MAX, 100),
  message: 'Terlalu banyak pesanan dalam waktu singkat.',
});

module.exports = { loginLimiter, loginConnLimiter, reviewLimiter, reviewConnLimiter, orderLimiter, orderConnLimiter, apiLimiter };
