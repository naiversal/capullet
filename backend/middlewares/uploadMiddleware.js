/**
 * Upload gambar dengan Multer. File disimpan di backend/uploads/images/
 * (di database ditulis "images/<nama-file>", sama seperti data awal capullet.sql)
 * dan dapat diakses publik lewat URL /uploads/images/<nama-file>.
 * Nama field form: "image".
 * Isi file diperiksa (bukan hanya Content-Type) dan metadata EXIF dihapus – lihat config/imageSanitizer.js.
 */
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { HttpError, UPLOAD_ROOT, IMAGE_DIR } = require('../config/helpers');
const { detectImageType, stripMetadata } = require('../config/imageSanitizer');

// sharp (opsional): perkecil foto & ubah ke WebP. Bila tidak terpasang, foto disimpan apa adanya (EXIF tetap dihapus).
let sharp = null;
try {
  sharp = require('sharp');
} catch {
  console.warn('[upload] sharp tidak terpasang: foto tidak diperkecil');
}
const MAX_SIDE = Number(process.env.UPLOAD_MAX_SIDE) || 1200;

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

/** @param {string} prefix awalan nama file, mis. 'produk' → images/produk-1712345678-123.jpg */
function uploadImage(prefix = 'img') {
  const dir = path.join(UPLOAD_ROOT, IMAGE_DIR);
  fs.mkdirSync(dir, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) => cb(null, `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}${EXT[file.mimetype] || '.jpg'}`),
    }),
    limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 2) * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED.includes(file.mimetype)) return cb(null, true);
      return cb(new HttpError(422, 'Format gambar harus JPG, PNG, WEBP, atau GIF', { image: 'Format gambar tidak didukung' }));
    },
  }).single('image');

  return (req, res, next) =>
    upload(req, res, (err) => {
      if (!err) return verifyAndClean(req, next);
      if (err instanceof HttpError) return next(err);
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new HttpError(422, `Ukuran gambar maksimal ${Number(process.env.UPLOAD_MAX_MB) || 2} MB`, { image: 'Ukuran gambar terlalu besar' }));
      }
      return next(new HttpError(422, 'Upload gambar gagal', { image: err.message }));
    });
}

/**
 * Setelah file tersimpan: pastikan ISI file benar-benar gambar yang sesuai (bukan hanya
 * Content-Type dari browser), lalu hapus metadata EXIF (lokasi GPS, dll.).
 */
async function verifyAndClean(req, next) {
  if (!req.file) return next();
  const filePath = req.file.path;
  try {
    const buf = await fs.promises.readFile(filePath);
    const actual = detectImageType(buf);
    if (!actual || actual !== req.file.mimetype) {
      await fs.promises.unlink(filePath).catch(() => {});
      req.file = undefined;
      return next(new HttpError(422, 'File bukan gambar yang valid atau isinya tidak sesuai formatnya', { image: 'Isi file bukan gambar JPG, PNG, WEBP, atau GIF' }));
    }
    // Foto (bukan GIF animasi): putar sesuai EXIF, perkecil sisi terpanjang ke MAX_SIDE, simpan WebP.
    // Metadata (lokasi GPS, dll.) otomatis tidak ikut. Tanpa sharp: EXIF saja yang dihapus (lihat bawah).
    if (sharp && actual !== 'image/gif') {
      try {
        const out = await sharp(buf).rotate().resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
        const webpPath = filePath.replace(/\.[^.\/]+$/, '') + '.webp';
        await fs.promises.writeFile(webpPath, out);
        if (webpPath !== filePath) await fs.promises.unlink(filePath).catch(() => {});
        Object.assign(req.file, { path: webpPath, filename: path.basename(webpPath), mimetype: 'image/webp', size: out.length });
        return next();
      } catch (err) {
        // Kepala file mirip gambar tapi isinya tidak bisa dibaca (rusak atau sisipan berbahaya) → tolak, jangan disimpan.
        console.warn('[upload] gambar ditolak karena tidak bisa dibaca:', err.message);
        await fs.promises.unlink(filePath).catch(() => {});
        req.file = undefined;
        return next(new HttpError(422, 'Gambar rusak atau tidak bisa dibaca. Coba simpan ulang fotonya lalu unggah lagi.', { image: 'Gambar rusak atau tidak bisa dibaca' }));
      }
    }
    // GIF (bisa animasi) tidak diubah ke WebP, tapi tetap dipastikan benar-benar bisa dibaca
    if (sharp && actual === 'image/gif') {
      try {
        await sharp(buf, { animated: true }).metadata();
      } catch (err) {
        console.warn('[upload] GIF ditolak karena tidak bisa dibaca:', err.message);
        await fs.promises.unlink(filePath).catch(() => {});
        req.file = undefined;
        return next(new HttpError(422, 'Gambar rusak atau tidak bisa dibaca. Coba simpan ulang fotonya lalu unggah lagi.', { image: 'Gambar rusak atau tidak bisa dibaca' }));
      }
    }
    const cleaned = stripMetadata(buf, actual);
    if (cleaned !== buf) await fs.promises.writeFile(filePath, cleaned);
    req.file.size = cleaned.length;
    return next();
  } catch (err) {
    await fs.promises.unlink(filePath).catch(() => {});
    req.file = undefined;
    return next(err);
  }
}

module.exports = { uploadImage };
