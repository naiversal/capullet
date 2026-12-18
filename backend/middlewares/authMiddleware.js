/**
 * Middleware autentikasi JWT untuk endpoint admin. Header: Authorization: Bearer <token>
 *
 * Token ditolak bila:
 *  - tanda tangan / masa berlakunya tidak valid,
 *  - tidak punya ID unik (jti) – token versi lama sebelum fitur ini, admin cukup login ulang,
 *  - sudah dicabut karena logout (tabel token_dicabut),
 *  - dibuat SEBELUM kata sandi terakhir diganti (admin.password_changed_at).
 */
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { HttpError } = require('../config/helpers');
const { publicUser } = require('../controllers/authController');

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

/** Waktu UTC dari MySQL ('YYYY-MM-DD HH:MM:SS', dateStrings) → detik Unix. */
const utcSeconds = (value) => (value ? Math.floor(Date.parse(`${String(value).replace(' ', 'T')}Z`) / 1000) : 0);

async function findAdmin(token) {
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
  if (!payload.jti) return null;

  const [admin] = await query('SELECT id_admin, username, email, password_changed_at FROM admin WHERE id_admin = ?', [payload.id]);
  if (!admin) return null;
  if (payload.iat < utcSeconds(admin.password_changed_at)) return null;

  const [revoked] = await query('SELECT 1 AS ada FROM token_dicabut WHERE jti = ?', [payload.jti]);
  if (revoked) return null;

  return { admin: publicUser(admin), payload };
}

/** Wajib login sebagai admin */
async function requireAuth(req, res, next) {
  try {
    const found = await findAdmin(readToken(req));
    if (!found) return next(new HttpError(401, 'Sesi berakhir, silakan login kembali'));
    req.admin = found.admin;
    req.tokenPayload = found.payload;
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Login opsional: req.admin diisi bila token valid (mis. admin melihat produk nonaktif) */
async function optionalAuth(req, res, next) {
  try {
    const found = await findAdmin(readToken(req));
    req.admin = found?.admin || null;
    req.tokenPayload = found?.payload || null;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireAuth, optionalAuth };
