/** Use case: Manajemen Produk & Lihat Produk (+ Filter, Search, Sort) – tabel produk */
const { query, withTransaction } = require('../config/db');
const {
  ok, fail, assertValid, trim, toNumber, toIso, imageUrl, resolveImage, removeUpload, uniqueSlug, insertWithUniqueSlug, isNumericId,
} = require('../config/helpers');
const { check } = require('../validators');
const { recordAi } = require('../config/aiHistory');
const S = require('../validators/schemas');

// jumlah terjual dari detail_penjualan (ulasan/testimoni berlaku untuk toko, bukan per produk)
const PRODUCT_SELECT = `
  SELECT p.*, k.nama_kategori, k.slug AS kategori_slug, k.is_aktif AS kategori_aktif,
    (SELECT COALESCE(SUM(dp.jumlah), 0) FROM detail_penjualan dp WHERE dp.id_produk = p.id_produk) AS sold
  FROM produk p LEFT JOIN kategori k ON k.id_kategori = p.id_kategori`;

const mapProduct = (r) => ({
  id: r.id_produk,
  categoryId: r.id_kategori,
  categoryName: r.nama_kategori || 'Tanpa Kategori',
  categorySlug: r.kategori_slug || '',
  name: r.nama_produk,
  slug: r.slug,
  mainIngredients: r.bahan_utama || '',
  description: r.deskripsi || '',
  descriptionByAi: Boolean(Number(r.deskripsi_dibuat_ai)),
  price: Number(r.harga),
  stock: Number(r.stok),
  image: imageUrl(r.gambar_utama),
  isActive: Boolean(Number(r.is_aktif)),
  isBestSeller: Boolean(Number(r.is_best_seller)),
  canFry: Boolean(Number(r.can_fry)),
  fryPrice: Number(r.fry_price || 0),
  sold: Number(r.sold || 0),
  createdAt: toIso(r.created_at),
});

const SORTS = {
  newest: 'created_at DESC, id_produk DESC',
  oldest: 'created_at ASC, id_produk ASC',
  price_asc: 'harga ASC',
  price_desc: 'harga DESC',
  name_asc: 'nama_produk ASC',
  name_desc: 'nama_produk DESC',
  popular: 'is_best_seller DESC, sold DESC, id_produk ASC',
  stock_asc: 'stok ASC',
};

/** Cari produk berdasarkan ID (angka) atau slug – link lama ber-ID tetap berfungsi. */
exports.findProduct = async (idOrSlug) => {
  const byId = isNumericId(idOrSlug);
  const rows = await query(`${PRODUCT_SELECT} WHERE ${byId ? 'p.id_produk' : 'p.slug'} = ?`, [byId ? Number(idOrSlug) : String(idOrSlug)]);
  return rows[0] ? { ...mapProduct(rows[0]), _row: rows[0] } : null;
};
const strip = ({ _row, ...p }) => p;

// GET /api/products?search=&category=&minPrice=&maxPrice=&inStock=&status=&sort=&includeInactive=
exports.list = async (req, res) => {
  const q = req.query;
  const where = [];
  const params = [];
  if (!(req.admin && q.includeInactive === 'true')) where.push('is_aktif = 1 AND COALESCE(kategori_aktif, 1) = 1');
  if (q.status === 'active') where.push('is_aktif = 1');
  if (q.status === 'inactive') where.push('is_aktif = 0');
  const search = trim(q.search).toLowerCase();
  if (search) {
    where.push("LOWER(CONCAT(nama_produk, ' ', COALESCE(deskripsi, ''), ' ', COALESCE(bahan_utama, ''), ' ', COALESCE(nama_kategori, ''))) LIKE ?");
    params.push(`%${search}%`);
  }
  // kategori boleh berupa ID atau slug (?category=1 atau ?category=keripik)
  if (q.category && isNumericId(q.category)) {
    where.push('id_kategori = ?');
    params.push(Number(q.category));
  } else if (q.category) {
    where.push('kategori_slug = ?');
    params.push(String(q.category));
  }
  if (toNumber(q.minPrice) > 0) {
    where.push('harga >= ?');
    params.push(Number(q.minPrice));
  }
  if (toNumber(q.maxPrice) > 0) {
    where.push('harga <= ?');
    params.push(Number(q.maxPrice));
  }
  if (q.inStock === 'true') where.push('stok > 0');
  const sql = `SELECT * FROM (${PRODUCT_SELECT}) AS t ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${SORTS[q.sort] || SORTS.newest}`;
  const rows = await query(sql, params);
  ok(res, rows.map(mapProduct));
};

// GET /api/products/:id  (admin dapat membuka produk nonaktif)
exports.detail = async (req, res) => {
  const product = await exports.findProduct(req.params.id);
  const visible = product && product.isActive && Number(product._row.kategori_aktif ?? 1) === 1;
  if (!product || (!visible && !req.admin)) fail(404, 'Produk tidak ditemukan');
  ok(res, strip(product));
};

const readProductBody = async (b) => {
  // Format & batas isian dicek skema Joi; keberadaan kategori dicek ke database
  const { value: data, errors } = check(S.product, b);
  if (!errors.categoryId) {
    const cat = await query('SELECT id_kategori FROM kategori WHERE id_kategori = ?', [data.categoryId]);
    if (!cat.length) errors.categoryId = 'Pilih kategori';
  }
  assertValid(errors, 'Data produk belum valid');
  data.fryPrice = data.canFry ? Math.max(0, data.fryPrice || 0) : 0;
  return data;
};

const productValues = (d, image, slug) => [
  d.categoryId,
  d.name,
  d.mainIngredients || null,
  d.description,
  d.descriptionByAi ? 1 : 0,
  d.price,
  image,
  slug,
  d.stock,
  d.isBestSeller ? 1 : 0,
  d.isActive ? 1 : 0,
  d.canFry ? 1 : 0,
  d.fryPrice,
];

// POST /api/products  (multipart/form-data, field gambar: image)
exports.create = async (req, res) => {
  const data = await readProductBody(req.body || {});
  const image = resolveImage(req);
  const result = await insertWithUniqueSlug(query, 'produk', 'id_produk', data.name, (slug) =>
    query(
      `INSERT INTO produk (id_kategori, nama_produk, bahan_utama, deskripsi, deskripsi_dibuat_ai, harga, gambar_utama, slug, stok,
         is_best_seller, is_aktif, can_fry, fry_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      productValues(data, image, slug),
    ),
  );
  ok(res, strip(await exports.findProduct(result.insertId)), 'Produk ditambahkan', 201);
};

// PUT /api/products/:id
exports.update = async (req, res) => {
  const current = await exports.findProduct(req.params.id);
  if (!current) fail(404, 'Produk tidak ditemukan');
  const data = await readProductBody(req.body || {});
  // slug tidak ikut berubah saat nama diganti, agar link yang sudah dibagikan tetap berfungsi
  const slug = current.slug || (await uniqueSlug(query, 'produk', 'id_produk', data.name, current.id));
  await query(
    `UPDATE produk SET id_kategori = ?, nama_produk = ?, bahan_utama = ?, deskripsi = ?, deskripsi_dibuat_ai = ?, harga = ?, gambar_utama = ?,
       slug = ?, stok = ?, is_best_seller = ?, is_aktif = ?, can_fry = ?, fry_price = ? WHERE id_produk = ?`,
    [...productValues(data, resolveImage(req, current._row.gambar_utama), slug), current.id],
  );
  ok(res, strip(await exports.findProduct(current.id)), 'Produk diperbarui');
};

// DELETE /api/products/:id
// Produk yang sudah tercatat di penjualan tidak bisa dihapus (FK detail_penjualan RESTRICT) → sarankan nonaktifkan.
exports.remove = async (req, res) => {
  const current = await exports.findProduct(req.params.id);
  if (!current) fail(404, 'Produk tidak ditemukan');
  const [used] = await query('SELECT COUNT(*) AS total FROM detail_penjualan WHERE id_produk = ?', [current.id]);
  if (Number(used.total)) {
    fail(409, `Produk sudah tercatat di ${used.total} transaksi penjualan sehingga tidak bisa dihapus. Nonaktifkan produk agar tidak tampil di katalog.`);
  }
  await withTransaction(async (conn) => {
    await query('UPDATE order_items SET id_produk = NULL WHERE id_produk = ?', [current.id], conn);
    await query('DELETE FROM produk WHERE id_produk = ?', [current.id], conn); // detail_belanja.id_produk menjadi NULL (ON DELETE SET NULL)
  });
  removeUpload(current._row.gambar_utama);
  ok(res, null, 'Produk dihapus');
};

// ---------- Generator Deskripsi Produk (Gen AI) ----------
// Meneruskan data produk ke ai-service (FastAPI, ai-service/api/main.py → POST /api/generate-description).
const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '');
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 30000;

/** Gabungkan hasil AI menjadi satu teks deskripsi (tagline + paragraf + poin keunggulan). */
const composeDescription = ({ tagline, description, highlights }) => {
  const withStop = (s) => (s && !/[.!?…]$/.test(s) ? `${s}.` : s);
  const head = [withStop(trim(tagline)), trim(description)].filter(Boolean).join(' ');
  const bullets = highlights.map((h) => `• ${h}`).join('\n');
  return [head, bullets].filter(Boolean).join('\n\n').slice(0, 2000);
};

// Kirim error langsung agar pesan 502/503 tetap terbaca admin (error handler global menyamarkan status ≥ 500).
const aiError = (res, status, message) => res.status(status).json({ success: false, message });

// POST /api/products/generate-description  { name, categoryId, price, mainIngredients }  (admin)
exports.generateDescription = async (req, res) => {
  const b = req.body || {};
  const { value, errors } = check(S.generateDescription, b);
  const { name, price, categoryId } = value;
  const highlights = String(errors.mainIngredients ? '' : value.mainIngredients || '')
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
  const cat = errors.categoryId ? [] : await query('SELECT nama_kategori FROM kategori WHERE id_kategori = ?', [categoryId]);
  if (!cat.length) errors.categoryId = 'Pilih kategori dulu';
  assertValid(errors, 'Lengkapi nama, kategori, dan harga sebelum membuat deskripsi AI');

  const payload = {
    name,
    category: cat[0].nama_kategori,
    price: Math.round(price),
    highlights,
    sentiment_summary: null,
    tone: 'ramah_kuliner',
  };
  const startedAt = Date.now();
  // Setiap hasil (berhasil/gagal) dicatat ke tabel riwayat_ai, lalu dikirim ke admin
  const failWith = async (status, message, model = null) => {
    await recordAi({ layanan: 'deskripsi', admin: req.admin, model, input: payload, success: false, error: message, startedAt });
    return aiError(res, status, message);
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${AI_SERVICE_URL}/api/generate-description`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(process.env.AI_SERVICE_KEY && { 'X-AI-Key': process.env.AI_SERVICE_KEY }),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    console.error('[ai-service]', err.message);
    return failWith(
      err.name === 'AbortError' ? 504 : 503,
      err.name === 'AbortError'
        ? 'Layanan AI terlalu lama merespons. Coba lagi sebentar lagi.'
        : 'Layanan AI tidak dapat dihubungi. Pastikan ai-service sudah berjalan.',
    );
  } finally {
    clearTimeout(timer);
  }

  let json = {};
  try {
    json = await response.json();
  } catch {
    /* respons tanpa body */
  }
  if (!response.ok) {
    console.error('[ai-service]', response.status, JSON.stringify(json.detail || json));
    const detail = typeof json.detail === 'string' ? json.detail : null;
    // 429 = kuota Gemini habis; 401 = AI_SERVICE_KEY backend & ai-service tidak sama
    if (response.status === 429) {
      return failWith(429, detail || 'Kuota AI gratis sedang habis. Coba lagi nanti, atau tulis deskripsi secara manual.');
    }
    if (response.status === 401) return failWith(503, 'Backend tidak diizinkan memakai layanan AI. Samakan AI_SERVICE_KEY di backend dan ai-service.');
    if (response.status === 422) return failWith(502, 'Data yang dikirim ke layanan AI tidak valid');
    return failWith(response.status === 503 ? 503 : 502, detail || 'AI gagal membuat deskripsi. Coba lagi sebentar lagi.');
  }

  const result = {
    tagline: trim(json.tagline),
    description: trim(json.description),
    highlights: Array.isArray(json.highlights_bullet) ? json.highlights_bullet.map((h) => trim(String(h))).filter(Boolean) : [],
  };
  if (!result.description) return failWith(502, 'Layanan AI tidak mengembalikan deskripsi. Coba lagi.', json.model || null);
  const text = composeDescription(result);
  await recordAi({ layanan: 'deskripsi', admin: req.admin, model: json.model || 'gemini', input: payload, output: { ...result, text }, success: true, startedAt });
  return ok(res, { ...result, text }, 'Deskripsi berhasil dibuat');
};
