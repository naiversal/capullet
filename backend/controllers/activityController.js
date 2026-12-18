/** Use case: Melihat log aktivitas admin (tabel log_aktivitas) */
const { query } = require('../config/db');
const { ok, trim, isDateKey, utcBounds, toIso } = require('../config/helpers');
const { RETENTION_DAYS } = require('../config/activityLog');

const AKSI = ['login', 'login_gagal', 'logout', 'ganti_password', 'tambah', 'ubah', 'hapus', 'lainnya'];

const mapLog = (r) => ({
  id: Number(r.id_log),
  adminId: r.id_admin,
  adminName: r.nama_admin || '–',
  action: r.aksi,
  module: r.modul,
  dataId: r.id_data,
  description: r.keterangan || '',
  ip: r.ip || '',
  createdAt: toIso(r.created_at),
});

// GET /api/activity-logs?search=&action=&start=&end=&page=1&limit=20  (admin)
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (AKSI.includes(q.action)) {
    where.push('aksi = ?');
    params.push(q.action);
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
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(COALESCE(nama_admin, ''), ' ', modul, ' ', COALESCE(keterangan, ''), ' ', COALESCE(ip, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(Math.max(Math.floor(Number(q.limit)) || 20, 1), 100);
  const page = Math.max(Math.floor(Number(q.page)) || 1, 1);

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM log_aktivitas ${whereSql}`, params);
  const rows = await query(
    `SELECT * FROM log_aktivitas ${whereSql} ORDER BY created_at DESC, id_log DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    params,
  );
  ok(res, { logs: rows.map(mapLog), total: Number(total), page, limit, retentionDays: RETENTION_DAYS });
};
