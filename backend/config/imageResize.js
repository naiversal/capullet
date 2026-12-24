/**
 * Versi kecil foto upload untuk tampilan (kartu produk, kategori, keranjang).
 *
 * GET /uploads/images/<file>?w=320|640|960 → WebP selebar w px (tidak pernah diperbesar).
 * Hasilnya disimpan di <UPLOAD_ROOT>/_resized/ dan dibuat ulang bila foto aslinya berubah.
 * Hanya lebar di WIDTHS yang dilayani agar orang lain tidak bisa memenuhi disk dengan ukuran acak.
 * Tanpa ?w (atau bila sharp tidak tersedia) file asli dilayani seperti biasa oleh express.static.
 */
const fs = require('fs');
const path = require('path');
const { UPLOAD_ROOT, IMAGE_DIR } = require('./helpers');

let sharp = null;
try {
  sharp = require('sharp');
} catch {
  sharp = null;
}

const WIDTHS = [320, 640, 960];
const RESIZED_DIR = path.join(UPLOAD_ROOT, '_resized');
const SOURCE_DIR = path.join(UPLOAD_ROOT, IMAGE_DIR);
const RESIZABLE = /\.(jpe?g|png|webp)$/i;

const resizedName = (file, width) => `${file.replace(/\.[^.]+$/, '')}-w${width}.webp`;

/** Middleware untuk /uploads/images/:file */
async function serveResized(req, res, next) {
  const width = Number(req.query.w);
  if (!sharp || !WIDTHS.includes(width)) return next();
  const file = path.basename(req.params.file || '');
  if (!RESIZABLE.test(file)) return next();
  const source = path.join(SOURCE_DIR, file);
  const target = path.join(RESIZED_DIR, resizedName(file, width));
  try {
    const src = await fs.promises.stat(source);
    const done = await fs.promises.stat(target).catch(() => null);
    if (!done || done.mtimeMs < src.mtimeMs) {
      await fs.promises.mkdir(RESIZED_DIR, { recursive: true });
      // tulis ke file sementara lalu ganti nama: permintaan bersamaan tidak pernah membaca file setengah jadi
      const tmp = `${target}.${process.pid}-${Date.now()}-${Math.round(Math.random() * 1e6)}.tmp`;
      await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 75 }).toFile(tmp);
      await fs.promises.rename(tmp, target);
    }
    res.set('Cache-Control', 'public, max-age=604800');
    return res.type('image/webp').sendFile(target);
  } catch (err) {
    if (err.code === 'ENOENT') return next(); // foto tidak ada → 404 dari express.static
    console.warn('[gambar] gagal membuat versi kecil, memakai file asli:', err.message);
    return next();
  }
}

/** Hapus semua versi kecil sebuah foto (dipanggil saat foto diganti/dihapus). */
function removeResized(file) {
  const name = path.basename(file || '');
  if (!RESIZABLE.test(name)) return;
  WIDTHS.forEach((w) => fs.promises.unlink(path.join(RESIZED_DIR, resizedName(name, w))).catch(() => {}));
}

module.exports = { serveResized, removeResized, WIDTHS };
