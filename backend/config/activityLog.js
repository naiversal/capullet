/**
 * Log aktivitas admin (tabel log_aktivitas).
 * - logActivity(): catat satu kejadian (login, logout, ganti kata sandi, dll.)
 * - auditTrail   : middleware global; mencatat otomatis setiap tambah/ubah/hapus data
 *                  yang BERHASIL dilakukan admin (method POST/PUT/PATCH/DELETE).
 * Pencatatan tidak boleh menggagalkan request: bila insert log gagal, cukup ditulis ke console.
 */
const { query } = require('./db');
const { clientIp: realClientIp } = require('./clientIp');

const RETENTION_DAYS = Number(process.env.ACTIVITY_LOG_DAYS) || 180;
const clip = (value, max) => (value === undefined || value === null ? null : String(value).slice(0, max));
const clientIp = (req) => (req ? clip(realClientIp(req), 45) : null);

let lastPrune = 0;
/** Hapus log yang lebih tua dari RETENTION_DAYS (paling sering sekali per jam). */
async function pruneOldLogs() {
  if (Date.now() - lastPrune < 60 * 60 * 1000) return;
  lastPrune = Date.now();
  await query('DELETE FROM log_aktivitas WHERE created_at < (UTC_TIMESTAMP() - INTERVAL ? DAY)', [RETENTION_DAYS]);
}

/**
 * @param {object} entry
 * @param {import('express').Request} [entry.req]
 * @param {{id:number,name:string}} [entry.admin]
 * @param {string} entry.aksi   login | login_gagal | logout | ganti_password | tambah | ubah | hapus | lainnya
 * @param {string} entry.modul  mis. 'Akun', 'Produk'
 */
async function logActivity({ req, admin, aksi, modul, idData = null, keterangan = null }) {
  try {
    await query(
      'INSERT INTO log_aktivitas (id_admin, nama_admin, aksi, modul, id_data, keterangan, ip) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [admin?.id || null, clip(admin?.name, 100), clip(aksi, 20), clip(modul, 50), clip(idData, 50), clip(keterangan, 500), clientIp(req)],
    );
    await pruneOldLogs();
  } catch (err) {
    console.warn('[log-aktivitas] gagal mencatat:', err.message);
  }
}

// ---------- pencatatan otomatis ----------
const MUTATING = { POST: 'tambah', PUT: 'ubah', PATCH: 'ubah', DELETE: 'hapus' };

/** Tentukan nama modul dari URL, mis. /api/content/faq/3 → 'FAQ'. null = tidak dicatat otomatis. */
function moduleOf(path) {
  const p = path.replace(/^\/api/, '');
  if (p.startsWith('/auth') || p.startsWith('/products/generate-description')) return null; // dicatat manual / bukan perubahan data
  if (p.startsWith('/reviews/analyze')) return 'Ulasan';
  if (p.startsWith('/products')) return 'Produk';
  if (p.startsWith('/categories')) return 'Kategori';
  if (p.startsWith('/orders')) return 'Pesanan';
  if (p.startsWith('/sales')) return 'Penjualan';
  if (p.startsWith('/purchases')) return 'Belanja bahan';
  if (p.startsWith('/reviews')) return 'Ulasan';
  if (p.startsWith('/content/faq')) return 'FAQ';
  if (p.startsWith('/content/about')) return 'Tentang kami';
  if (p.startsWith('/content')) return 'Konten toko';
  return 'Lainnya';
}

/** Ambil label data yang mudah dibaca dari respons (nama produk, kode pesanan, dll.). */
function labelOf(data) {
  if (!data || typeof data !== 'object') return '';
  return data.code || data.name || data.question || data.title || (data.date && `tanggal ${data.date}`) || '';
}

function auditTrail(req, res, next) {
  const aksi = MUTATING[req.method];
  if (!aksi) return next();

  // simpan isi respons JSON agar label data bisa dibaca setelah request selesai
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    res.locals.auditBody = body;
    return originalJson(body);
  };

  res.on('finish', () => {
    if (!req.admin || res.statusCode >= 400) return; // hanya aksi admin yang berhasil
    const modul = moduleOf(req.originalUrl.split('?')[0]);
    if (!modul) return;

    const data = res.locals.auditBody?.data;
    const id = req.params?.id || data?.id || null;
    const label = labelOf(data);
    let finalAksi = aksi;
    let keterangan;
    if (req.originalUrl.startsWith('/api/reviews/analyze')) {
      finalAksi = 'lainnya';
      keterangan = `Menjalankan analisis sentimen${data?.updated !== undefined ? ` (${data.updated} ulasan)` : ''}`;
    } else {
      const verb = { tambah: 'Menambah', ubah: 'Mengubah', hapus: 'Menghapus' }[aksi];
      keterangan = `${verb} ${modul.toLowerCase()}${label ? ` "${label}"` : id ? ` #${id}` : ''}`;
      if (req.body?.status && modul === 'Pesanan') keterangan += ` → status ${req.body.status}`;
      if (typeof req.body?.isActive === 'boolean' && modul === 'Ulasan') keterangan += req.body.isActive ? ' (ditampilkan)' : ' (disembunyikan)';
    }
    logActivity({ req, admin: req.admin, aksi: finalAksi, modul, idData: id, keterangan });
  });
  return next();
}

module.exports = { logActivity, auditTrail, RETENTION_DAYS };
