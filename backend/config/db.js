/**
 * Koneksi MySQL (pool) menggunakan mysql2/promise.
 * Semua waktu (DATETIME) disimpan dalam UTC; konversi ke WITA dilakukan di helpers.
 */
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'capullet',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // DATE/DATETIME dikembalikan sebagai string apa adanya
  timezone: 'Z',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
  // DB_SSL=true untuk database online yang mewajibkan TLS (mis. TiDB Cloud). Lokal (Laragon) biarkan kosong.
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

// Pastikan sesi MySQL memakai UTC (untuk DEFAULT CURRENT_TIMESTAMP)
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

/** Jalankan query dan kembalikan baris (SELECT) atau hasil (INSERT/UPDATE/DELETE). */
async function query(sql, params = [], conn = pool) {
  // Angka tidak valid (NaN/Infinity dari input seperti "abc") ditolak sebagai 422, bukan error SQL 500
  if (Array.isArray(params) && params.some((p) => typeof p === 'number' && !Number.isFinite(p))) {
    const err = new Error('Parameter tidak valid');
    err.status = 422;
    throw err;
  }
  const [rows] = await conn.query(sql, params);
  return rows;
}

// Bentrok kunci antar-transaksi (mis. beberapa pesanan masuk bersamaan). MySQL sudah membatalkan
// seluruh transaksinya, jadi aman diulang dari awal.
const RETRYABLE = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);
const MAX_ATTEMPTS = 3;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Jalankan beberapa query dalam satu transaksi. fn menerima koneksi khusus transaksi.
 * fn hanya boleh berisi operasi database (bisa dijalankan ulang bila terjadi deadlock).
 */
async function withTransaction(fn) {
  for (let attempt = 1; ; attempt += 1) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => {});
      if (!RETRYABLE.has(err.code) || attempt >= MAX_ATTEMPTS) throw err;
    } finally {
      conn.release();
    }
    await sleep(20 + Math.random() * 60 * attempt); // jeda acak agar tidak bentrok lagi
  }
}

async function testConnection() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, withTransaction, testConnection };
