/**
 * SEO: sitemap.xml untuk mesin pencari (Google Search Console).
 * Disajikan di alamat website lewat frontend/vercel.json (/sitemap.xml → /api/sitemap.xml), jadi
 * daftar produk & kategori (beserta slug-nya) selalu terbaru tanpa perlu build ulang frontend.
 */
const { query } = require('../config/db');

// Halaman publik yang tetap ada. priority 0–1: seberapa penting dibanding halaman lain di website ini.
const STATIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/produk', changefreq: 'daily', priority: '0.9' },
  { path: '/tentang', changefreq: 'monthly', priority: '0.6' },
  { path: '/kontak', changefreq: 'monthly', priority: '0.6' },
  { path: '/kebijakan-privasi', changefreq: 'yearly', priority: '0.2' },
];

/** Alamat website: SITE_URL, atau alamat pertama di CORS_ORIGIN (wajib diisi di produksi). */
function siteUrl(req) {
  const configured = process.env.SITE_URL || (process.env.CORS_ORIGIN || '').split(',')[0];
  const base = (configured || `${req.protocol}://${req.get('host')}`).trim();
  return base.replace(/\/+$/, '');
}

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const dateOnly = (v) => (v ? String(v).slice(0, 10) : null);

// GET /api/sitemap.xml
exports.sitemap = async (req, res) => {
  const base = siteUrl(req);
  const [categories, products] = await Promise.all([
    query('SELECT slug, updated_at FROM kategori WHERE is_aktif = 1 ORDER BY id_kategori'),
    query(
      `SELECT p.slug, p.updated_at FROM produk p JOIN kategori k ON k.id_kategori = p.id_kategori
       WHERE p.is_aktif = 1 AND k.is_aktif = 1 ORDER BY p.id_produk`,
    ),
  ]);
  const urls = [
    ...STATIC_PAGES.map((p) => ({ loc: `${base}${p.path}`, changefreq: p.changefreq, priority: p.priority })),
    ...categories.map((c) => ({ loc: `${base}/produk?kategori=${encodeURIComponent(c.slug)}`, lastmod: dateOnly(c.updated_at), changefreq: 'weekly', priority: '0.7' })),
    ...products.map((p) => ({ loc: `${base}/produk/${encodeURIComponent(p.slug)}`, lastmod: dateOnly(p.updated_at), changefreq: 'weekly', priority: '0.8' })),
  ];
  const body = urls
    .map((u) =>
      [
        '  <url>',
        `    <loc>${xmlEscape(u.loc)}</loc>`,
        u.lastmod && `    <lastmod>${u.lastmod}</lastmod>`,
        `    <changefreq>${u.changefreq}</changefreq>`,
        `    <priority>${u.priority}</priority>`,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');
  res
    .type('application/xml')
    .set('Cache-Control', 'public, max-age=3600') // mesin pencari cukup membaca ulang tiap jam
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
};
