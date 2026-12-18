/** Use case: Login, Logout & Ganti kata sandi admin (tabel admin) */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { ok, fail, trim } = require('../config/helpers');
const { logActivity } = require('../config/activityLog');

const publicUser = (a) => ({ id: a.id_admin, name: a.username, username: a.username, email: a.email || '', role: 'admin' });
exports.publicUser = publicUser;

/** Hash bcrypt dari PHP ($2y$) setara dengan $2a$/$2b$ */
const comparePassword = (plain, hash) => bcrypt.compare(plain, String(hash || '').replace(/^\$2y\$/, '$2a$'));

/** Kata sandi yang terlalu umum / bawaan – admin diminta segera menggantinya. */
const WEAK_PASSWORDS = ['admin123', 'admin', 'admin1234', 'password', 'password123', '12345678', '123456789', 'capullet', 'capullet123', 'qwerty123'];
const isWeakPassword = (password, username = '') => {
  const p = String(password).toLowerCase();
  return p.length < 8 || WEAK_PASSWORDS.includes(p) || (username && p.includes(String(username).toLowerCase()));
};

/** Token baru dengan ID unik (jti) agar bisa dicabut saat logout. */
const signToken = (adminId) =>
  jwt.sign({ id: adminId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d', jwtid: crypto.randomUUID() });

// POST /api/auth/login  { username, password }  (username boleh diisi email)
exports.login = async (req, res) => {
  const login = trim(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!login || !password) fail(422, 'Nama pengguna dan kata sandi wajib diisi');

  const rows = await query('SELECT * FROM admin WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1', [login, login]);
  const admin = rows[0];
  if (!admin || !(await comparePassword(password, admin.password))) {
    await logActivity({
      req,
      admin: admin ? publicUser(admin) : null,
      aksi: 'login_gagal',
      modul: 'Akun',
      keterangan: `Percobaan login gagal untuk "${login.slice(0, 60)}"`,
    });
    fail(401, 'Nama pengguna atau kata sandi salah');
  }

  const user = publicUser(admin);
  await logActivity({ req, admin: user, aksi: 'login', modul: 'Akun', keterangan: 'Login ke panel admin' });
  // weakPassword: frontend menampilkan peringatan "segera ganti kata sandi" (tidak disimpan di server)
  ok(res, { token: signToken(admin.id_admin), user: { ...user, weakPassword: isWeakPassword(password, admin.username) } }, 'Login berhasil');
};

// GET /api/auth/me
exports.me = async (req, res) => ok(res, req.admin);

// POST /api/auth/logout – token yang sedang dipakai dicabut sehingga tidak bisa dipakai lagi
exports.logout = async (req, res) => {
  const p = req.tokenPayload;
  if (p?.jti && p.exp) {
    await query('INSERT IGNORE INTO token_dicabut (jti, id_admin, kedaluwarsa) VALUES (?, ?, FROM_UNIXTIME(?))', [p.jti, p.id, p.exp]);
    await query('DELETE FROM token_dicabut WHERE kedaluwarsa < UTC_TIMESTAMP()'); // bersihkan token yang sudah habis berlaku
    await logActivity({ req, admin: req.admin, aksi: 'logout', modul: 'Akun', keterangan: 'Keluar dari panel admin' });
  }
  ok(res, null, 'Logout berhasil');
};

// PUT /api/auth/password  { currentPassword, newPassword }
// Semua token lama (di perangkat mana pun) otomatis tidak berlaku; respons berisi token baru.
exports.changePassword = async (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  const [admin] = await query('SELECT * FROM admin WHERE id_admin = ?', [req.admin.id]);
  if (!(await comparePassword(currentPassword, admin.password))) fail(422, 'Kata sandi lama salah', { currentPassword: 'Kata sandi lama salah' });
  if (newPassword.length < 8) fail(422, 'Kata sandi baru minimal 8 karakter', { newPassword: 'Minimal 8 karakter' });
  if (newPassword.length > 72) fail(422, 'Kata sandi baru maksimal 72 karakter', { newPassword: 'Maksimal 72 karakter' });
  if (newPassword === currentPassword) fail(422, 'Kata sandi baru harus berbeda dari yang lama', { newPassword: 'Harus berbeda dari kata sandi lama' });
  if (isWeakPassword(newPassword, admin.username)) {
    fail(422, 'Kata sandi terlalu mudah ditebak', { newPassword: 'Terlalu mudah ditebak. Gunakan kombinasi huruf, angka, dan simbol' });
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE admin SET password = ?, password_changed_at = UTC_TIMESTAMP() WHERE id_admin = ?', [hash, admin.id_admin]);
  await logActivity({ req, admin: req.admin, aksi: 'ganti_password', modul: 'Akun', keterangan: 'Mengganti kata sandi (semua sesi lama dikeluarkan)' });
  ok(res, { token: signToken(admin.id_admin) }, 'Kata sandi diperbarui. Perangkat lain yang masih login otomatis dikeluarkan.');
};

/** Buat akun admin dari .env bila tabel admin masih kosong (capullet.sql sudah berisi 1 admin). */
exports.ensureDefaultAdmin = async () => {
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM admin');
  if (Number(total) > 0) return false;
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  await query('INSERT INTO admin (username, password, email) VALUES (?, ?, ?)', [
    process.env.ADMIN_USERNAME || 'admin',
    hash,
    process.env.ADMIN_EMAIL || 'admin@capullet.com',
  ]);
  return true;
};
