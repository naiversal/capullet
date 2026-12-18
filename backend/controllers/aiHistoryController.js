/** Use case: Melihat riwayat pemakaian layanan AI (tabel riwayat_ai) */
const { query } = require('../config/db');
const { ok, trim, isDateKey, utcBounds, toIso } = require('../config/helpers');
const { AI_HISTORY_RETENTION_DAYS } = require('../config/aiHistory');

const LAYANAN = ['deskripsi', 'sentimen'];
const STATUS = ['berhasil', 'gagal'];

const parseJson = (text) => {
  if (text === null || text === undefined) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const mapRow = (r) => ({
  id: Number(r.id_riwayat),
  service: r.layanan,
  adminName: r.nama_admin || null,
  model: r.model || '',
  input: parseJson(r.input),
  output: parseJson(r.output),
  status: r.status,
  error: r.pesan_error || '',
  durationMs: r.durasi_ms === null ? null : Number(r.durasi_ms),
  createdAt: toIso(r.created_at),
});

// GET /api/ai-history?service=&status=&search=&start=&end=&page=1&limit=20  (admin)
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (LAYANAN.includes(q.service)) {
    where.push('layanan = ?');
    params.push(q.service);
  }
  if (STATUS.includes(q.status)) {
    where.push('status = ?');
    params.push(q.status);
  }
  const { from, to } = utcBounds(isDateKey(q.start) ? q.start : null, isDateKey(q.end) ? q.end : null);
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at < ?');
    params.push(to);
  }
  const search = trim(q.search).toLowerCase().slice(0, 100);
  if (search) {
    where.push("LOWER(CONCAT(COALESCE(nama_admin, ''), ' ', COALESCE(model, ''), ' ', COALESCE(input, ''), ' ', COALESCE(pesan_error, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(Math.max(Math.floor(Number(q.limit)) || 20, 1), 100);
  const page = Math.max(Math.floor(Number(q.page)) || 1, 1);

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM riwayat_ai ${whereSql}`, params);
  const rows = await query(
    `SELECT * FROM riwayat_ai ${whereSql} ORDER BY created_at DESC, id_riwayat DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    params,
  );
  // ringkasan 30 hari terakhir untuk kartu di atas tabel
  const summary = await query(
    `SELECT layanan, status, COUNT(*) AS jumlah FROM riwayat_ai
     WHERE created_at >= (UTC_TIMESTAMP() - INTERVAL 30 DAY) GROUP BY layanan, status`,
  );
  const stats = { deskripsi: { berhasil: 0, gagal: 0 }, sentimen: { berhasil: 0, gagal: 0 } };
  summary.forEach((s) => {
    if (stats[s.layanan] && s.status in stats[s.layanan]) stats[s.layanan][s.status] = Number(s.jumlah);
  });
  ok(res, { items: rows.map(mapRow), total: Number(total), page, limit, stats, retentionDays: AI_HISTORY_RETENTION_DAYS });
};
