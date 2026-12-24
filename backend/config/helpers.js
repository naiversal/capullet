/** Helper bersama: format respons, error HTTP, tanggal (UTC ↔ WITA), nomor telepon, dll. */
const fs = require('fs');
const path = require('path');

// ---------- respons & error ----------
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
const fail = (status, message, errors) => {
  throw new HttpError(status, message, errors);
};
/** Format respons sukses: { success, message, data } */
const ok = (res, data = null, message = 'OK', status = 200) => res.status(status).json({ success: true, message, data });
/** Bungkus handler async agar error diteruskan ke error handler Express. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
/**
 * Honeypot anti-bot: form publik punya kolom tersembunyi "website" yang tidak terlihat manusia.
 * Bot pengisi form biasanya mengisi semua kolom, sehingga kolom ini terisi → kiriman diabaikan.
 */
const isHoneypotFilled = (body) => typeof body?.website === 'string' && body.website.trim() !== '';
/** Lempar 422 bila objek errors tidak kosong. */
const assertValid = (errors, message) => {
  if (Object.keys(errors).length) fail(422, message, errors);
};

// ---------- tipe data ----------
const toNumber = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
/** Terima boolean dari JSON maupun multipart ('1'/'0'/'true'/'false'). */
const toBool = (v, fallback = false) => {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v === 'boolean') return v;
  return ['1', 'true', 'on', 'yes'].includes(String(v).toLowerCase());
};
const trim = (v) => (typeof v === 'string' ? v.trim() : '');
const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // é → e
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/[\s-]+/g, '-') // "A & B" / "A - B" → a-b (tanpa tanda hubung ganda)
    .replace(/^-+|-+$/g, '');

/** true bila nilai berupa ID angka (bukan slug). */
const isNumericId = (value) => /^\d+$/.test(String(value ?? ''));

// ---------- telepon ----------
const normalizePhone = (phone = '') => {
  let p = String(phone).replace(/[^\d]/g, '');
  if (p.startsWith('0')) p = `62${p.slice(1)}`;
  else if (p.startsWith('8')) p = `62${p}`;
  return p;
};
const isValidPhone = (phone = '') => /^628\d{7,12}$/.test(normalizePhone(phone));

// ---------- tanggal ----------
// DATETIME disimpan UTC "YYYY-MM-DD HH:MM:SS"; tanggal bisnis memakai zona APP_TZ_OFFSET (default WITA +08:00)
const tzOffsetMinutes = () => {
  const m = String(process.env.APP_TZ_OFFSET || '+08:00').match(/^([+-])(\d{2}):?(\d{2})$/);
  if (!m) return 480;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
};
const pad = (n) => String(n).padStart(2, '0');
/** Date → "YYYY-MM-DD HH:MM:SS" (UTC) untuk disimpan ke MySQL */
const toSqlDateTime = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};
const nowSql = () => toSqlDateTime(new Date());
/** "YYYY-MM-DD HH:MM:SS" (UTC dari MySQL) → ISO 8601 */
const toIso = (sqlDateTime) => (sqlDateTime ? `${String(sqlDateTime).replace(' ', 'T').slice(0, 19)}.000Z` : null);
/** Tanggal lokal (WITA) dari waktu UTC → "YYYY-MM-DD" */
const localDateKey = (dateLike = new Date()) => {
  const d = new Date(typeof dateLike === 'string' && !dateLike.includes('T') && dateLike.length > 10 ? toIso(dateLike) : dateLike);
  const local = new Date(d.getTime() + tzOffsetMinutes() * 60000);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
};
const todayKey = () => localDateKey(new Date());
const isDateKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime());
const addDaysKey = (key, days) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const dateRangeKeys = (start, end) => {
  const keys = [];
  for (let k = start; k <= end && keys.length < 400; k = addDaysKey(k, 1)) keys.push(k);
  return keys;
};
/** Batas UTC [awal, akhir) untuk rentang tanggal lokal – dipakai di klausa WHERE created_at */
const utcBounds = (startKey, endKey) => {
  const off = tzOffsetMinutes() * 60000;
  const from = startKey ? toSqlDateTime(new Date(new Date(`${startKey}T00:00:00Z`).getTime() - off)) : null;
  const to = endKey ? toSqlDateTime(new Date(new Date(`${addDaysKey(endKey, 1)}T00:00:00Z`).getTime() - off)) : null;
  return { from, to };
};
/** Gabungkan tanggal lokal (YYYY-MM-DD) dengan jam lokal sekarang → DATETIME UTC */
const localDateWithCurrentTime = (dateKey, base = new Date()) => {
  const off = tzOffsetMinutes() * 60000;
  const local = new Date(base.getTime() + off);
  const msOfDay = local.getUTCHours() * 3600000 + local.getUTCMinutes() * 60000 + local.getUTCSeconds() * 1000;
  return toSqlDateTime(new Date(new Date(`${dateKey}T00:00:00Z`).getTime() + msOfDay - off));
};
/** Rentang default laporan: 30 hari terakhir */
const reportRange = (query) => {
  const end = isDateKey(query.end) ? query.end : todayKey();
  const start = isDateKey(query.start) ? query.start : addDaysKey(end, -29);
  return start <= end ? { start, end } : { start: end, end: start };
};

// ---------- file upload ----------
// Gambar disimpan di backend/uploads/images/ dan di database ditulis relatif, mis. "images/produk-123.jpg"
// (sama seperti data awal capullet.sql). URL publiknya: /uploads/images/produk-123.jpg
// Folder bawaan repo (berisi gambar data awal).
const BUNDLED_UPLOADS = path.join(__dirname, '..', 'uploads');
// UPLOAD_DIR (opsional) = folder penyimpanan permanen, mis. Railway Volume di /data/uploads.
// Kosong → pakai folder bawaan (perilaku lokal tidak berubah).
const UPLOAD_ROOT = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : BUNDLED_UPLOADS;
const IMAGE_DIR = 'images';

/**
 * Bila UPLOAD_DIR dipakai, salin gambar bawaan repo yang belum ada ke sana
 * (volume baru masih kosong). File bawaan yang ukurannya berbeda (mis. sudah dikompres di repo)
 * ikut diperbarui. Foto upload admin aman: namanya selalu unik (produk-<waktu>-…), tidak pernah sama dengan file bawaan.
 */
const seedUploads = () => {
  if (UPLOAD_ROOT === BUNDLED_UPLOADS) return 0;
  let copied = 0;
  const walk = (rel) => {
    const src = path.join(BUNDLED_UPLOADS, rel);
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(path.join(UPLOAD_ROOT, rel), { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const child = path.join(rel, entry.name);
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) {
        const target = path.join(UPLOAD_ROOT, child);
        const same = fs.existsSync(target) && fs.statSync(target).size === fs.statSync(path.join(BUNDLED_UPLOADS, child)).size;
        if (same) continue;
        fs.copyFileSync(path.join(BUNDLED_UPLOADS, child), target);
        copied += 1;
      }
    }
  };
  walk('');
  return copied;
};
/**
 * Path database → URL publik, ditambah ?v=<waktu ubah file>.
 * Gambar di /uploads di-cache browser 7 hari; dengan versi ini, begitu file diganti
 * (nama sama), URL-nya ikut berubah sehingga browser langsung mengambil gambar baru.
 */
const imageUrl = (dbPath) => {
  if (!dbPath) return null;
  if (/^(https?:)?\/\//.test(dbPath) || dbPath.startsWith('/')) return dbPath;
  let version = '';
  try {
    const target = path.join(UPLOAD_ROOT, dbPath);
    if (target.startsWith(UPLOAD_ROOT + path.sep)) version = `?v=${Math.floor(fs.statSync(target).mtimeMs)}`;
  } catch {
    // file tidak ada → URL tanpa versi
  }
  return `/uploads/${dbPath}${version}`;
};
/** URL publik / path database → path database (tanpa ?v=) */
const toDbPath = (value) => (value ? String(value).replace(/^\/?uploads\//, '').replace(/\?.*$/, '') : null);
/** Hapus file lama di folder uploads (abaikan bila tidak ada) */
const removeUpload = (dbPath) => {
  if (!dbPath || /^(https?:)?\/\//.test(dbPath)) return;
  const target = path.join(UPLOAD_ROOT, toDbPath(dbPath));
  if (!target.startsWith(UPLOAD_ROOT + path.sep)) return;
  fs.promises.unlink(target).catch(() => {});
  require('./imageResize').removeResized(target); // versi kecil (_resized/) ikut dihapus
};
/**
 * Tentukan nilai kolom gambar setelah request:
 * - ada file baru → "images/<file>" (file lama dihapus)
 * - removeImage=1 → null (file lama dihapus)
 * - selain itu → tetap gambar lama
 */
const resolveImage = (req, current = null) => {
  if (req.file) {
    removeUpload(current);
    return `${IMAGE_DIR}/${req.file.filename}`;
  }
  if (toBool(req.body?.removeImage)) {
    removeUpload(current);
    return null;
  }
  return current;
};
/** Ambil field JSON dari body (multipart mengirimnya sebagai string) */
const parseJsonField = (value, fallback = []) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};
/** Buat slug unik pada tabel tertentu: "nama-produk", "nama-produk-2", ... */
/**
 * Slug unik untuk tabel (kategori/produk). Dipakai di alamat website, mis. /produk/keripik-usus.
 * Slug yang hanya angka diberi awalan nama tabel agar tidak tertukar dengan ID (/produk/2024).
 */
async function uniqueSlug(queryFn, table, idColumn, text, exceptId = 0) {
  let base = slugify(text) || 'item';
  if (isNumericId(base)) base = `${table}-${base}`;
  let slug = base;
  for (let n = 2; ; n += 1) {
    const rows = await queryFn(`SELECT ${idColumn} FROM ${table} WHERE slug = ? AND ${idColumn} <> ?`, [slug, exceptId]);
    if (!rows.length) return slug;
    slug = `${base}-${n}`;
  }
}

/**
 * Simpan baris baru dengan slug unik. Bila slug keburu dipakai permintaan lain yang masuk bersamaan
 * (mis. tombol Simpan tertekan dua kali), MySQL menolaknya (UNIQUE) → hitung ulang slug lalu coba lagi.
 * insert(slug) menjalankan INSERT dan mengembalikan hasilnya.
 */
async function insertWithUniqueSlug(queryFn, table, idColumn, text, insert) {
  for (let attempt = 1; ; attempt += 1) {
    const slug = await uniqueSlug(queryFn, table, idColumn, text);
    try {
      return await insert(slug);
    } catch (err) {
      const slugTaken = err.code === 'ER_DUP_ENTRY' && /slug/i.test(err.message || '');
      if (!slugTaken || attempt >= 8) throw err;
      await new Promise((resolve) => setTimeout(resolve, 10 + Math.random() * 40)); // jeda acak agar tidak bentrok lagi
    }
  }
}

module.exports = {
  HttpError,
  fail,
  ok,
  asyncHandler,
  assertValid,
  isHoneypotFilled,
  toNumber,
  toBool,
  trim,
  slugify,
  normalizePhone,
  isValidPhone,
  toSqlDateTime,
  nowSql,
  toIso,
  localDateKey,
  todayKey,
  isDateKey,
  addDaysKey,
  dateRangeKeys,
  utcBounds,
  localDateWithCurrentTime,
  reportRange,
  UPLOAD_ROOT,
  seedUploads,
  IMAGE_DIR,
  imageUrl,
  toDbPath,
  removeUpload,
  resolveImage,
  parseJsonField,
  uniqueSlug,
  insertWithUniqueSlug,
  isNumericId,
};
