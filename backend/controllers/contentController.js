/**
 * Use case: Kelola Konten – info yang tampil di halaman publik:
 *  - pengaturan_toko (satu baris, id_pengaturan = 1): nomor WhatsApp checkout, alamat, jam buka, media sosial, dll.
 *  - faq: pertanyaan yang sering diajukan
 *  - tentang_kami: section halaman Tentang Kami
 *  - pengaturan_toko.privacy_policy: isi halaman Kebijakan Privasi (JSON [{ title, content }])
 *  - pengaturan_toko.keunggulan: poin "Kenapa Capullet?" di halaman Tentang (JSON [{ icon, title, text }])
 */
const { query } = require('../config/db');
const {
  ok, fail, assertValid, trim, isValidPhone, normalizePhone, toIso, imageUrl, resolveImage, removeUpload, nowSql,
} = require('../config/helpers');
const { validate } = require('../validators');
const S = require('../validators/schemas');

// key API → panjang maksimal kolom di tabel pengaturan_toko (nama kolom = nama key)
const TEXT_KEYS = {
  whatsapp: 20,
  phone_display: 30,
  instagram: 100,
  email: 100,
  address: 500,
  maps_name: 200,
  maps_url: 500,
  footer_description: 500,
  status: 20,
};
const HOURS_MAX = 1000;
const SETTING_KEYS = [...Object.keys(TEXT_KEYS), 'hours'];

// Kebijakan Privasi: maks. 20 bagian; judul ≤ 120, isi ≤ 4000 karakter; total JSON ≤ 60.000 (kolom TEXT)
const PRIVACY = { maxSections: 20, title: 120, content: 4000, total: 60000 };

// "Kenapa Capullet?": 1–6 poin; judul ≤ 30, keterangan ≤ 60 karakter.
// Kunci ikon harus sama dengan WHY_ICONS di frontend/src/utils/whyCapullet.js
const WHY = { min: 1, max: 6, title: 30, text: 60, column: 1500 };
const WHY_ICON_KEYS = ['shield', 'check', 'package', 'star', 'heart', 'award', 'thumbs-up', 'clock', 'truck', 'smile'];

/** Validasi & rapikan poin "Kenapa Capullet?". null = kembali ke poin bawaan website. */
function parseWhy(value, errors) {
  if (value === null || value === '') return null;
  let list = value;
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value);
    } catch {
      errors.keunggulan = 'Format data tidak valid';
      return null;
    }
  }
  if (!Array.isArray(list)) {
    errors.keunggulan = 'Format data tidak valid';
    return null;
  }
  const items = list.map((it) => ({
    icon: String(it?.icon ?? ''),
    title: String(it?.title ?? '').trim(),
    text: String(it?.text ?? '').trim(),
  }));
  if (items.length < WHY.min) errors.keunggulan = `Isi minimal ${WHY.min} poin`;
  else if (items.length > WHY.max) errors.keunggulan = `Maksimal ${WHY.max} poin`;
  else if (items.some((it) => !it.title)) errors.keunggulan = 'Setiap poin wajib punya judul';
  else if (items.some((it) => it.title.length > WHY.title)) errors.keunggulan = `Judul poin maksimal ${WHY.title} karakter`;
  else if (items.some((it) => it.text.length > WHY.text)) errors.keunggulan = `Keterangan poin maksimal ${WHY.text} karakter`;
  else if (items.some((it) => !WHY_ICON_KEYS.includes(it.icon))) errors.keunggulan = 'Ikon tidak dikenal';
  const json = JSON.stringify(items);
  if (!errors.keunggulan && json.length > WHY.column) errors.keunggulan = 'Isi poin terlalu panjang';
  return json;
}

/** Validasi & rapikan isi Kebijakan Privasi. null = kembali ke teks bawaan website. */
function parsePrivacy(value, errors) {
  if (value === null || value === '') return null;
  let list = value;
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value);
    } catch {
      errors.privacy_policy = 'Format data tidak valid';
      return null;
    }
  }
  if (!Array.isArray(list)) {
    errors.privacy_policy = 'Format data tidak valid';
    return null;
  }
  const sections = list
    .map((it) => ({ title: String(it?.title ?? '').trim(), content: String(it?.content ?? '').trim() }))
    .filter((it) => it.title || it.content);
  if (!sections.length) errors.privacy_policy = 'Isi minimal satu bagian';
  else if (sections.length > PRIVACY.maxSections) errors.privacy_policy = `Maksimal ${PRIVACY.maxSections} bagian`;
  else if (sections.some((it) => it.title.length > PRIVACY.title)) errors.privacy_policy = `Judul bagian maksimal ${PRIVACY.title} karakter`;
  else if (sections.some((it) => it.content.length > PRIVACY.content)) errors.privacy_policy = `Isi tiap bagian maksimal ${PRIVACY.content} karakter`;
  const json = JSON.stringify(sections);
  if (!errors.privacy_policy && json.length > PRIVACY.total) errors.privacy_policy = 'Isi kebijakan terlalu panjang';
  return json;
}

const mapFaq = (r) => ({
  id: r.id_faq,
  question: r.pertanyaan,
  answer: r.jawaban,
  order: Number(r.urutan || 0),
  isActive: Boolean(Number(r.is_aktif)),
});
const mapSection = (r) => ({
  id: r.id,
  title: r.judul_section || '',
  content: r.konten,
  image: imageUrl(r.gambar),
  order: Number(r.urutan || 0),
  isActive: Boolean(Number(r.is_aktif)),
});

const readSettings = async () => {
  const [row] = await query('SELECT * FROM pengaturan_toko WHERE id_pengaturan = 1');
  if (!row) return {};
  let privacy = null;
  try {
    privacy = row.privacy_policy ? JSON.parse(row.privacy_policy) : null;
  } catch {
    privacy = null; // isi rusak → frontend memakai teks bawaan
  }
  let why = null;
  try {
    why = row.keunggulan ? JSON.parse(row.keunggulan) : null;
  } catch {
    why = null; // isi rusak → frontend memakai poin bawaan
  }
  return {
    ...Object.fromEntries(SETTING_KEYS.map((key) => [key, row[key] ?? ''])),
    privacy_policy: Array.isArray(privacy) ? privacy : null,
    privacy_updated_at: toIso(row.privacy_updated_at),
    keunggulan: Array.isArray(why) ? why : null,
  };
};

// GET /api/content  (publik) – pengaturan toko + FAQ aktif + section Tentang Kami aktif
exports.get = async (req, res) => {
  const [settings, faq, about] = await Promise.all([
    readSettings(),
    query('SELECT * FROM faq WHERE is_aktif = 1 ORDER BY urutan, id_faq'),
    query('SELECT * FROM tentang_kami WHERE is_aktif = 1 ORDER BY urutan, id'),
  ]);
  ok(res, { ...settings, faq: faq.map(mapFaq), about: about.map(mapSection) });
};

// PUT /api/content  (admin) – body: sebagian/semua key pengaturan toko
exports.update = async (req, res) => {
  const b = req.body || {};
  const errors = {};
  const updates = {};
  Object.entries(TEXT_KEYS).forEach(([key, max]) => {
    if (b[key] === undefined) return;
    const value = String(b[key] ?? '').trim();
    if (value.length > max) errors[key] = `Maksimal ${max} karakter`;
    // tautan yang dirender sebagai <a href> wajib https:// (menolak javascript:, http:, dll.)
    else if (key === 'maps_url' && value && !/^https:\/\/\S+$/i.test(value)) errors[key] = 'Link harus diawali https://';
    updates[key] = value;
  });
  if (b.hours !== undefined) {
    try {
      const parsed = typeof b.hours === 'string' ? JSON.parse(b.hours) : b.hours;
      if (!Array.isArray(parsed)) throw new Error('bukan array');
      // Format jadwal per hari: 7 baris { day: 1–7 (Senin–Minggu), open: 'HH:MM', close: 'HH:MM', closed }
      const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
      const days = parsed.map((d) => ({ day: Number(d?.day), open: String(d?.open ?? ''), close: String(d?.close ?? ''), closed: Boolean(d?.closed) }));
      const dayNumbers = new Set(days.map((d) => d.day));
      if (days.length !== 7 || dayNumbers.size !== 7 || [...dayNumbers].some((n) => !Number.isInteger(n) || n < 1 || n > 7)) {
        errors.hours = 'Jadwal harus berisi 7 hari (Senin–Minggu)';
      } else if (days.some((d) => !d.closed && (!TIME.test(d.open) || !TIME.test(d.close) || d.open === d.close))) {
        errors.hours = 'Hari buka wajib punya jam buka & tutup yang valid (HH:MM) dan tidak sama';
      }
      updates.hours = JSON.stringify(days.sort((a, b) => a.day - b.day));
      if (updates.hours.length > HOURS_MAX) errors.hours = 'Jadwal terlalu panjang.';
    } catch {
      errors.hours = 'Format data tidak valid';
    }
  }
  if (b.privacy_policy !== undefined) {
    updates.privacy_policy = parsePrivacy(b.privacy_policy, errors);
    updates.privacy_updated_at = updates.privacy_policy === null ? null : nowSql();
  }
  if (b.keunggulan !== undefined) updates.keunggulan = parseWhy(b.keunggulan, errors);
  if (updates.whatsapp !== undefined) {
    if (!isValidPhone(updates.whatsapp)) errors.whatsapp = 'Nomor WhatsApp tidak valid';
    else updates.whatsapp = normalizePhone(updates.whatsapp);
  }
  if (updates.address !== undefined && !updates.address) errors.address = 'Alamat wajib diisi';
  if (updates.status !== undefined && !['buka', 'tutup'].includes(updates.status)) errors.status = 'Status toko harus buka atau tutup';
  if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) errors.email = 'Email tidak valid';
  assertValid(errors, 'Periksa kembali isian konten');

  const keys = Object.keys(updates); // nama key sudah pasti dari daftar di atas (TEXT_KEYS, hours, privacy_*, keunggulan), aman dipakai sebagai nama kolom
  if (keys.length) {
    const values = keys.map((k) => (updates[k] === '' && k !== 'whatsapp' ? null : updates[k])); // privacy_policy null = teks bawaan
    const [exists] = await query('SELECT id_pengaturan FROM pengaturan_toko WHERE id_pengaturan = 1');
    if (exists) {
      await query(`UPDATE pengaturan_toko SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id_pengaturan = 1`, values);
    } else {
      if (!updates.whatsapp) assertValid({ whatsapp: 'Nomor WhatsApp wajib diisi' }, 'Periksa kembali isian konten');
      await query(`INSERT INTO pengaturan_toko (id_pengaturan, ${keys.join(', ')}) VALUES (1, ${keys.map(() => '?').join(', ')})`, values);
    }
  }
  ok(res, await readSettings(), 'Pengaturan toko diperbarui');
};

/**
 * Dipanggil saat server start: tambahkan kolom pengaturan_toko.keunggulan bila database dibuat
 * dengan capullet.sql versi lama (mis. database online), agar tidak perlu menjalankan ulang file SQL.
 * Mengembalikan true bila kolom baru saja ditambahkan.
 */
exports.ensureContentSchema = async () => {
  const [{ ada }] = await query(
    "SELECT COUNT(*) AS ada FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pengaturan_toko' AND COLUMN_NAME = 'keunggulan'",
  );
  if (Number(ada) > 0) return false;
  await query(`ALTER TABLE pengaturan_toko ADD COLUMN keunggulan VARCHAR(${WHY.column}) NULL AFTER footer_description`);
  return true;
};

// ---------- FAQ ----------
const readFaq = (b = {}) => validate(S.faq, b, 'Data FAQ belum valid');
const findFaq = async (id) => (await query('SELECT * FROM faq WHERE id_faq = ?', [id]))[0];

// GET /api/content/faq  (admin – termasuk yang nonaktif)
exports.listFaq = async (req, res) => ok(res, (await query('SELECT * FROM faq ORDER BY urutan, id_faq')).map(mapFaq));

exports.createFaq = async (req, res) => {
  const d = readFaq(req.body);
  if (!d.order) {
    const [{ maxOrder }] = await query('SELECT COALESCE(MAX(urutan), 0) AS maxOrder FROM faq');
    d.order = Number(maxOrder) + 1;
  }
  const result = await query('INSERT INTO faq (pertanyaan, jawaban, urutan, is_aktif) VALUES (?, ?, ?, ?)', [d.question, d.answer, d.order, d.isActive ? 1 : 0]);
  ok(res, mapFaq(await findFaq(result.insertId)), 'FAQ ditambahkan', 201);
};

exports.updateFaq = async (req, res) => {
  const current = await findFaq(req.params.id);
  if (!current) fail(404, 'FAQ tidak ditemukan');
  const d = readFaq(req.body);
  await query('UPDATE faq SET pertanyaan = ?, jawaban = ?, urutan = ?, is_aktif = ? WHERE id_faq = ?', [d.question, d.answer, d.order, d.isActive ? 1 : 0, current.id_faq]);
  ok(res, mapFaq(await findFaq(current.id_faq)), 'FAQ diperbarui');
};

exports.removeFaq = async (req, res) => {
  const result = await query('DELETE FROM faq WHERE id_faq = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'FAQ tidak ditemukan');
  ok(res, null, 'FAQ dihapus');
};

// ---------- TENTANG KAMI ----------
const readSection = (b = {}) => validate(S.aboutSection, b, 'Data section belum valid');
const findSection = async (id) => (await query('SELECT * FROM tentang_kami WHERE id = ?', [id]))[0];

// GET /api/content/about  (admin – termasuk yang nonaktif)
exports.listAbout = async (req, res) => ok(res, (await query('SELECT * FROM tentang_kami ORDER BY urutan, id')).map(mapSection));

exports.createAbout = async (req, res) => {
  const d = readSection(req.body);
  if (!d.order) {
    const [{ maxOrder }] = await query('SELECT COALESCE(MAX(urutan), 0) AS maxOrder FROM tentang_kami');
    d.order = Number(maxOrder) + 1;
  }
  const result = await query('INSERT INTO tentang_kami (judul_section, konten, gambar, urutan, is_aktif) VALUES (?, ?, ?, ?, ?)', [
    d.title || null,
    d.content,
    resolveImage(req),
    d.order,
    d.isActive ? 1 : 0,
  ]);
  ok(res, mapSection(await findSection(result.insertId)), 'Section ditambahkan', 201);
};

exports.updateAbout = async (req, res) => {
  const current = await findSection(req.params.id);
  if (!current) fail(404, 'Section tidak ditemukan');
  const d = readSection(req.body);
  await query('UPDATE tentang_kami SET judul_section = ?, konten = ?, gambar = ?, urutan = ?, is_aktif = ? WHERE id = ?', [
    d.title || null,
    d.content,
    resolveImage(req, current.gambar),
    d.order,
    d.isActive ? 1 : 0,
    current.id,
  ]);
  ok(res, mapSection(await findSection(current.id)), 'Section diperbarui');
};

exports.removeAbout = async (req, res) => {
  const current = await findSection(req.params.id);
  if (!current) fail(404, 'Section tidak ditemukan');
  await query('DELETE FROM tentang_kami WHERE id = ?', [current.id]);
  removeUpload(current.gambar);
  ok(res, null, 'Section dihapus');
};

