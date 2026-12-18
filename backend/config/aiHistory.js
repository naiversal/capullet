/**
 * Riwayat pemakaian layanan AI (tabel riwayat_ai).
 * - layanan 'deskripsi' : Gen AI (Gemini) membuat deskripsi produk
 * - layanan 'sentimen'  : model Naive Bayes menganalisis sentimen ulasan
 * Setiap panggilan dicatat, baik berhasil maupun gagal, beserta input, hasil, model, dan lama prosesnya.
 * Pencatatan tidak boleh menggagalkan request: bila insert gagal, cukup ditulis ke console.
 */
const { query } = require('./db');

const RETENTION_DAYS = Number(process.env.AI_HISTORY_DAYS) || 365;
const clip = (value, max) => (value === undefined || value === null ? null : String(value).slice(0, max));
const toText = (value, max) => {
  if (value === undefined || value === null) return null;
  return clip(typeof value === 'string' ? value : JSON.stringify(value), max);
};

let lastPrune = 0;
async function pruneOldHistory() {
  if (Date.now() - lastPrune < 60 * 60 * 1000) return;
  lastPrune = Date.now();
  await query('DELETE FROM riwayat_ai WHERE created_at < (UTC_TIMESTAMP() - INTERVAL ? DAY)', [RETENTION_DAYS]);
}

/**
 * @param {object} entry
 * @param {'deskripsi'|'sentimen'} entry.layanan
 * @param {{id:number,name:string}} [entry.admin]  admin yang memicu (kosong = pelanggan / sistem)
 * @param {string} [entry.model]   mis. 'gemini-3.5-flash-lite', 'naive-bayes'
 * @param {any}    [entry.input]   data yang dikirim ke AI (objek → JSON)
 * @param {any}    [entry.output]  hasil dari AI (objek → JSON)
 * @param {boolean} entry.success
 * @param {string} [entry.error]   pesan error bila gagal
 * @param {number} [entry.startedAt] Date.now() saat mulai, untuk menghitung durasi
 */
async function recordAi({ layanan, admin = null, model = null, input = null, output = null, success, error = null, startedAt = null }) {
  try {
    await query(
      `INSERT INTO riwayat_ai (layanan, id_admin, nama_admin, model, input, output, status, pesan_error, durasi_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clip(layanan, 20),
        admin?.id || null,
        clip(admin?.name, 100),
        clip(model, 100),
        toText(input, 4000),
        toText(output, 8000),
        success ? 'berhasil' : 'gagal',
        clip(error, 500),
        startedAt ? Math.max(0, Date.now() - startedAt) : null,
      ],
    );
    await pruneOldHistory();
  } catch (err) {
    console.warn('[riwayat-ai] gagal mencatat:', err.message);
  }
}

module.exports = { recordAi, AI_HISTORY_RETENTION_DAYS: RETENTION_DAYS };
