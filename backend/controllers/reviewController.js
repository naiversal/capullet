/**
 * Use case: Buat Ulasan (pelanggan) & Lihat Ulasan dan Sentimen (admin) – tabel testimoni.
 * Ulasan berlaku untuk TOKO, bukan per produk (sesuai capullet.sql).
 * Sentimen 3 kelas sesuai kolom testimoni.sentimen: positif / negatif / campuran (memuat pujian sekaligus keluhan);
 * NULL = belum dianalisis / tidak dapat ditentukan.
 */
const { query } = require('../config/db');
const { ok, fail, trim, toBool, nowSql, toIso, isHoneypotFilled } = require('../config/helpers');
const { validate } = require('../validators');
const { recordAi } = require('../config/aiHistory');
const S = require('../validators/schemas');

// Model utama: Logistic Regression TF-IDF 3 kelas dari ai-service (ai-service/api/main.py → POST /api/sentiment).
// Bila ai-service tidak bisa dihubungi, dipakai analisis leksikon di bawah sebagai cadangan (hanya positif/negatif).
const SENTIMENTS = ['positif', 'negatif', 'campuran'];
const LEXICON_MODEL = 'leksikon-id-v1';
const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '');
const AI_SENTIMENT_TIMEOUT_MS = Number(process.env.AI_SENTIMENT_TIMEOUT_MS) || 5000;
const AI_BATCH = 500; // batas jumlah teks per permintaan ke ai-service
// Di bawah ini model dianggap ragu dan rating bintang dipakai sebagai penentu (≥4 positif, ≤2 negatif),
// jadi label "campuran" hanya dipakai bila model cukup yakin.
const LOW_CONFIDENCE = 0.6;

// ---------- analisis sentimen berbasis leksikon (cadangan, bahasa Indonesia) ----------
const POSITIVE = [
  'enak', 'lezat', 'nikmat', 'sedap', 'mantap', 'mantul', 'mantab', 'gurih', 'renyah', 'krispi', 'crispy',
  'segar', 'fresh', 'lembut', 'empuk', 'wangi', 'harum', 'suka', 'puas', 'bagus', 'baik', 'rapi', 'rapih',
  'cepat', 'ramah', 'murah', 'terjangkau', 'worth', 'rekomen', 'rekomended', 'recommended', 'recommend',
  'terbaik', 'top', 'juara', 'oke', 'ok', 'mantep', 'pas', 'sesuai', 'higienis', 'bersih', 'favorit',
  'langganan', 'nagih', 'ketagihan', 'best', 'love', 'cinta', 'keren', 'mewah', 'awet', 'tahan', 'banyak',
  'melimpah', 'tebal', 'lumer', 'manis', 'pulen', 'istimewa', 'sempurna', 'memuaskan', 'senang', 'aman',
];
const NEGATIVE = [
  'kecewa', 'mengecewakan', 'jelek', 'buruk', 'parah', 'mahal', 'lama', 'lambat', 'telat', 'basi', 'keras',
  'alot', 'hambar', 'anyep', 'keasinan', 'kemanisan', 'pahit', 'gosong', 'hangus', 'bau', 'apek', 'rusak',
  'hancur', 'bocor', 'kotor', 'jorok', 'sedikit', 'kecil', 'tipis', 'zonk', 'nyesel', 'menyesal', 'lembek',
  'melempem', 'berminyak', 'dingin', 'cacat', 'salah', 'kurang', 'tidakenak', 'jutek', 'kasar', 'ribet',
  'asin', 'cair', 'encer', 'lecek', 'penyok',
];
const NEGATIONS = ['tidak', 'tdk', 'gak', 'ga', 'nggak', 'ngga', 'enggak', 'bukan', 'belum', 'kurang', 'jangan'];
const INTENSIFIERS = ['sangat', 'banget', 'bgt', 'sekali', 'amat', 'paling', 'super', 'terlalu'];
// "terlalu manis", "kebanyakan minyak" → sifat positif menjadi keluhan
const EXCESS = ['terlalu', 'kebanyakan', 'kelewat'];

/**
 * Analisis sentimen berbasis leksikon. Bila teks netral, rating dipakai sebagai penentu (≥4 positif, ≤2 negatif).
 * @returns {{ label: 'positif'|'negatif'|null, score: number }}  score dalam rentang -1..1
 */
function analyzeSentiment(text = '', rating = null) {
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let score = 0;
  tokens.forEach((token, i) => {
    let value = 0;
    if (POSITIVE.includes(token)) value = 1;
    else if (NEGATIVE.includes(token) && token !== 'kurang') value = -1;
    if (value === 0) return;
    const prev = tokens.slice(Math.max(0, i - 2), i);
    if (prev.some((t) => NEGATIONS.includes(t))) value *= -1;
    else if (value > 0 && prev.some((t) => EXCESS.includes(t))) value = -1;
    if (prev.some((t) => INTENSIFIERS.includes(t)) || INTENSIFIERS.includes(tokens[i + 1])) value *= 1.5;
    score += value;
  });
  tokens.forEach((t, i) => {
    if (t === 'kurang' && !POSITIVE.includes(tokens[i + 1])) score -= 0.5;
  });
  const normalized = tokens.length ? Math.max(-1, Math.min(1, score / Math.max(3, tokens.length / 3))) : 0;
  let label = score > 0.25 ? 'positif' : score < -0.25 ? 'negatif' : null;
  if (!label && rating) label = rating >= 4 ? 'positif' : rating <= 2 ? 'negatif' : null;
  return { label, score: Number(normalized.toFixed(4)) };
}

/** Label dari rating bintang (≥4 positif, ≤2 negatif, 3 / kosong = tidak ditentukan). */
const labelFromRating = (rating) => (rating ? (rating >= 4 ? 'positif' : rating <= 2 ? 'negatif' : null) : null);

/** Panggil model sentimen 3 kelas di ai-service untuk sekumpulan teks. */
async function predictWithModel(texts) {
  const results = [];
  let modelName = null;
  for (let i = 0; i < texts.length; i += AI_BATCH) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_SENTIMENT_TIMEOUT_MS);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/sentiment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(process.env.AI_SERVICE_KEY && { 'X-AI-Key': process.env.AI_SERVICE_KEY }),
        },
        body: JSON.stringify({ texts: texts.slice(i, i + AI_BATCH) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`ai-service membalas HTTP ${response.status}`);
      const data = await response.json();
      modelName = data.model;
      results.push(...data.results);
    } finally {
      clearTimeout(timer);
    }
  }
  return { modelName, results };
}

/** Ringkas hasil untuk riwayat AI: jumlah per label. */
const countLabels = (list) => list.reduce((acc, r) => ({ ...acc, [r.label || 'netral']: (acc[r.label || 'netral'] || 0) + 1 }), {});

/**
 * Analisis sentimen untuk banyak ulasan sekaligus. Setiap panggilan dicatat di riwayat_ai.
 * @param {{ text: string, rating: number|null }[]} items
 * @param {{ admin?: object }} [ctx]  admin yang memicu (kosong = ulasan baru dari pelanggan)
 * @returns {Promise<{ label: 'positif'|'negatif'|'campuran'|null, score: number, model: string }[]>}
 */
async function analyzeMany(items, { admin = null } = {}) {
  if (!items.length) return [];
  const startedAt = Date.now();
  const input = { jumlahUlasan: items.length, contoh: items.slice(0, 3).map((it) => String(it.text).slice(0, 200)) };
  try {
    const { modelName, results } = await predictWithModel(items.map((it) => it.text));
    const mapped = results.map((r, i) => {
      // model ragu (mis. ulasan campuran) → ikuti rating bila ada
      const byRating = r.confidence < LOW_CONFIDENCE ? labelFromRating(items[i].rating) : null;
      // hanya label yang dikenal database (positif / negatif / campuran) yang disimpan
      const modelLabel = SENTIMENTS.includes(r.label) ? r.label : null;
      return { label: byRating || modelLabel || labelFromRating(items[i].rating), score: r.score, model: modelName };
    });
    await recordAi({ layanan: 'sentimen', admin, model: modelName, input, output: countLabels(mapped), success: true, startedAt });
    return mapped;
  } catch (err) {
    console.warn('[sentimen] ai-service tidak tersedia, memakai leksikon:', err.message);
    const fallback = items.map((it) => ({ ...analyzeSentiment(it.text, it.rating), model: LEXICON_MODEL }));
    await recordAi({
      layanan: 'sentimen',
      admin,
      model: LEXICON_MODEL, // label hasil cadangan berasal dari kamus kata, bukan dari model AI
      input,
      output: { ...countLabels(fallback), cadangan: LEXICON_MODEL },
      success: false,
      error: `Model sentimen ${
        err.name === 'AbortError' ? 'terlalu lama merespons' : /fetch failed|ECONNREFUSED|ENOTFOUND/i.test(err.message) ? 'tidak dapat dihubungi' : `error (${err.message})`
      }; hasil memakai kamus kata (leksikon)`,
      startedAt,
    });
    return fallback;
  }
}

const analyzeOne = async (text, rating) => (await analyzeMany([{ text, rating }]))[0];

exports.analyzeSentiment = analyzeSentiment;
exports.analyzeMany = analyzeMany;

const mapReview = (r) => ({
  id: r.id_testimoni,
  name: r.nama_pemberi,
  profile: r.profil || '',
  rating: r.rating === null || r.rating === undefined ? null : Number(r.rating),
  comment: r.isi_testimoni,
  source: r.sumber,
  sentiment: r.sentimen || null,
  sentimentScore: r.skor_sentimen === null || r.skor_sentimen === undefined ? null : Number(r.skor_sentimen),
  sentimentModel: r.model_sentimen || null,
  analyzedAt: toIso(r.dianalisis_at),
  isActive: Boolean(Number(r.is_aktif)),
  createdAt: toIso(r.created_at),
});

/** Versi publik: tanpa data internal (skor & model AI, status tampil). */
const mapPublicReview = (r) => ({
  id: r.id_testimoni,
  name: r.nama_pemberi,
  profile: r.profil || '',
  rating: r.rating === null || r.rating === undefined ? null : Number(r.rating),
  comment: r.isi_testimoni,
  source: r.sumber,
  createdAt: toIso(r.created_at),
});

const SELECT = 'SELECT t.* FROM testimoni t';

// POST /api/reviews { name, profile?, rating, comment }
exports.create = async (req, res) => {
  const b = req.body || {};
  // Honeypot terisi = bot. Balas seolah berhasil agar bot tidak tahu, tapi tidak disimpan.
  if (isHoneypotFilled(b)) return ok(res, null, 'Terima kasih atas ulasan Anda!', 201);
  const { name, profile, rating, comment } = validate(S.review, b, 'Ulasan belum lengkap');

  const s = await analyzeOne(comment, rating);
  // Ulasan dari website masuk dalam keadaan TERSEMBUNYI (is_aktif = 0) sampai admin menampilkannya
  // lewat tombol mata di halaman Ulasan → ulasan spam / iklan tidak bisa langsung muncul di Beranda.
  const result = await query(
    `INSERT INTO testimoni (nama_pemberi, profil, rating, isi_testimoni, sumber, sentimen, skor_sentimen, model_sentimen, dianalisis_at, is_aktif)
     VALUES (?, ?, ?, ?, 'asli', ?, ?, ?, ?, 0)`,
    [name, profile || null, rating, comment, s.label, s.score, s.model, nowSql()],
  );
  const [row] = await query(`${SELECT} WHERE t.id_testimoni = ?`, [result.insertId]);
  ok(res, mapPublicReview(row), 'Terima kasih atas ulasan Anda!', 201);
};

// GET /api/reviews/latest?limit=5  (publik – "Kata pembeli" di beranda)
// Hanya ulasan "sangat positif": aktif (sudah ditampilkan admin), bukan data contoh, sentimen positif, bintang 5, teks minimal 40 karakter
// (agar tidak didominasi ulasan satu-dua kata). Urut skor sentimen tertinggi, lalu terbaru.
const MIN_TESTIMONIAL_LENGTH = 40;
exports.latest = async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 5);
  const rows = await query(
    `${SELECT} WHERE t.is_aktif = 1 AND t.sumber <> 'dummy' AND t.sentimen = 'positif' AND t.rating = 5
       AND CHAR_LENGTH(t.isi_testimoni) >= ${MIN_TESTIMONIAL_LENGTH}
     ORDER BY t.skor_sentimen DESC, t.created_at DESC, t.id_testimoni DESC LIMIT ${limit}`,
  );
  ok(res, rows.map(mapPublicReview));
};

// GET /api/reviews?search=&sentiment=positif|negatif|campuran|belum&rating=&source=asli|google|dummy&status=active|hidden  (admin)
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (q.rating) {
    where.push('t.rating = ?');
    params.push(Number(q.rating));
  }
  if (['asli', 'google', 'dummy'].includes(q.source)) {
    where.push('t.sumber = ?');
    params.push(q.source);
  }
  if (q.status === 'active') where.push('t.is_aktif = 1');
  if (q.status === 'hidden') where.push('t.is_aktif = 0');
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(t.nama_pemberi, ' ', t.isi_testimoni, ' ', COALESCE(t.profil, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  const rows = await query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY t.created_at DESC, t.id_testimoni DESC`, params);
  let reviews = rows.map(mapReview);

  // ringkasan dihitung sebelum filter sentimen agar kartu ringkasan tetap utuh
  const rated = reviews.filter((r) => r.rating);
  const summary = {
    total: reviews.length,
    positif: reviews.filter((r) => r.sentiment === 'positif').length,
    negatif: reviews.filter((r) => r.sentiment === 'negatif').length,
    campuran: reviews.filter((r) => r.sentiment === 'campuran').length,
    // ulasan dari website yang belum ditampilkan admin (ulasan baru selalu masuk tersembunyi)
    menungguTinjau: reviews.filter((r) => r.source === 'asli' && !r.isActive).length,
    belum: reviews.filter((r) => !r.sentiment).length,
    avgRating: rated.length ? Number((rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1)) : 0,
  };
  if (q.sentiment === 'belum') reviews = reviews.filter((r) => !r.sentiment);
  else if (q.sentiment) reviews = reviews.filter((r) => r.sentiment === q.sentiment);
  ok(res, { reviews, summary });
};

// PATCH /api/reviews/:id  { isActive }  – tampilkan / sembunyikan ulasan (admin)
exports.setActive = async (req, res) => {
  const isActive = toBool(req.body?.isActive, true);
  const result = await query('UPDATE testimoni SET is_aktif = ? WHERE id_testimoni = ?', [isActive ? 1 : 0, req.params.id]);
  if (!result.affectedRows) fail(404, 'Ulasan tidak ditemukan');
  const [row] = await query(`${SELECT} WHERE t.id_testimoni = ?`, [req.params.id]);
  ok(res, mapReview(row), isActive ? 'Ulasan ditampilkan' : 'Ulasan disembunyikan');
};

// POST /api/reviews/analyze  { all?: boolean } – analisis ulasan yang sentimennya masih kosong (admin)
exports.analyze = async (req, res) => {
  const all = toBool(req.body?.all);
  const rows = await query(`SELECT * FROM testimoni ${all ? '' : 'WHERE sentimen IS NULL OR skor_sentimen IS NULL'}`);
  const analyses = await analyzeMany(rows.map((r) => ({ text: r.isi_testimoni, rating: r.rating ? Number(r.rating) : null })), { admin: req.admin });
  let updated = 0;
  for (const [i, r] of rows.entries()) {
    const s = analyses[i];
    // label yang sudah diisi manual (mis. data dummy berlabel) dipertahankan, kecuali diminta analisis ulang semua
    const label = all || !r.sentimen ? s.label : r.sentimen;
    await query('UPDATE testimoni SET sentimen = ?, skor_sentimen = ?, model_sentimen = ?, dianalisis_at = ? WHERE id_testimoni = ?', [
      label,
      s.score,
      all || !r.sentimen ? s.model : r.model_sentimen || 'label-manual',
      nowSql(),
      r.id_testimoni,
    ]);
    updated += 1;
  }
  ok(res, { updated }, updated ? `${updated} ulasan dianalisis` : 'Semua ulasan sudah dianalisis');
};

// DELETE /api/reviews/:id  (admin)
exports.remove = async (req, res) => {
  const result = await query('DELETE FROM testimoni WHERE id_testimoni = ?', [req.params.id]);
  if (!result.affectedRows) fail(404, 'Ulasan tidak ditemukan');
  ok(res, null, 'Ulasan dihapus');
};
