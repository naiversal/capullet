// Konfigurasi global aplikasi. Nilai diambil dari file .env (lihat .env.example).
import { DEFAULT_SCHEDULE } from './openingHours';
const env = import.meta.env || {};

// Default '/api' → diteruskan Vite ke backend Express (http://localhost:5000). Lihat vite.config.js.
export const API_URL = env.VITE_API_URL || '/api';

// Cadangan bila pengaturan 'whatsapp' belum diisi di Kelola Konten
export const WA_NUMBER = env.VITE_WA_NUMBER || '6282251004290';

/** Identitas merek (tetap). Info kontak, alamat, jam buka, dsb. diatur admin lewat Kelola Konten. */
export const STORE = {
  name: 'Capullet',
  legalName: 'Capullet Pangan Lumintu',
  tagline: 'A Taste To Remember',
  /** Halaman Capullet di Google Maps (format Maps URLs resmi; place ID dari data Outscraper).
   *  Di HP otomatis membuka aplikasi Google Maps bila terpasang. */
  googleReviewsUrl:
    'https://www.google.com/maps/search/?api=1&query=Keripik%20usus%20dan%20kulit%20samarinda%20Capullet&query_place_id=ChIJjWXISLV_9i0RYfprZEsAsOc',
};

/** Nilai awal konten situs – dipakai bila backend belum mengirim / key belum diisi. */
export const DEFAULT_CONTENT = {
  whatsapp: '6282251004290',
  instagram: 'capull3t.smd',
  email: 'info@capullet.com',
  address: 'Jl. Subulussalam I no. 9, Sidomulyo, Kec. Samarinda Ilir, Kota Samarinda, Kalimantan Timur 75116',
  maps_name: 'Keripik Usus dan Kulit Samarinda Capulet',
  maps_url: 'https://www.google.com/maps/search/?api=1&query=Keripik+Usus+dan+Kulit+Samarinda+Capulet',
  footer_description: 'Capullet Pangan Lumintu memproduksi olahan keripik dan frozen food berkualitas.',
  // section Tentang Kami (tabel tentang_kami): urutan pertama = kisah utama, sisanya kartu (Visi, Misi, ...)
  about: [
    {
      id: 'd1',
      title: 'Kreasi keripik & frozen food dari Samarinda',
      content:
        'Capullet adalah sebuah perusahaan yang membuat kreasi makanan olahan keripik dan frozen food. Dengan tim yang berpengalaman, kami menyiapkan proses produksi higienis, kontrol kualitas ketat, dan pengiriman yang rapi agar setiap pesanan tiba dalam kondisi terbaik.',
      image: null,
    },
    { id: 'd2', title: 'Visi', content: 'Menjadi berkat melalui pemberdayaan, inovasi, dan kepemimpinan.', image: null },
    { id: 'd3', title: 'Misi', content: 'Memberdayakan perempuan agar mampu berkarya dan mandiri.', image: null },
  ],
  hours: DEFAULT_SCHEDULE, // Senin–Sabtu 08.00–17.00, Minggu libur (lihat utils/openingHours.js)
  status: 'buka', // 'tutup' = sakelar "Tutup sementara" di Konten toko
  faq: [
    { q: 'Apakah semua produk Capullet halal?', a: 'Ya, seluruh produk Capullet 100% halal, dibuat homemade dengan bahan premium.' },
    {
      q: 'Bagaimana cara memesan?',
      a: 'Pilih produk di Katalog, masukkan ke keranjang, isi data pemesan, lalu ketuk “Pesan via WhatsApp”. Admin akan mengonfirmasi pesananmu.',
    },
    { q: 'Metode pembayaran apa saja yang tersedia?', a: 'Kami menerima QRIS, transfer bank, dan cash saat pengambilan.' },
    { q: 'Kapan jam operasional Capullet?', a: 'Senin–Sabtu, 08.00–17.00 WITA. Minggu tutup.' },
  ],
};

/** URL gambar dari backend (mis. "/uploads/products/x.jpg"). Path relatif dibiarkan agar lewat proxy Vite. */
export const ASSET_BASE = env.VITE_ASSET_URL || '';
export const assetUrl = (path) => (!path || /^(https?:|data:|blob:)/.test(path) ? path : `${ASSET_BASE}${path}`);

/**
 * srcset versi kecil foto upload (dibuat backend: config/imageResize.js, lebar 320/640/960 px WebP).
 * Browser memilih ukuran sesuai lebar tampil (`sizes`) & layar, jadi kartu tidak memuat foto ukuran penuh.
 * Selain foto di /uploads/images (gambar bawaan frontend, blob pratinjau) → undefined.
 */
const RESIZE_WIDTHS = [320, 640, 960];
export const imageSrcSet = (path) => {
  if (!path || !/^\/uploads\/images\/[^?]+\.(jpe?g|png|webp)(\?|$)/i.test(path)) return undefined;
  const url = assetUrl(path);
  const sep = url.includes('?') ? '&' : '?';
  return RESIZE_WIDTHS.map((w) => `${url}${sep}w=${w} ${w}w`).join(', ');
};

/** Status pesanan website (4 status; pesanan lama "diproses/dikirim" dibaca backend sebagai dikonfirmasi). */
export const ORDER_STATUS = {
  pending: { label: 'Menunggu', tone: 'warning' },
  dikonfirmasi: { label: 'Dikonfirmasi', tone: 'info' },
  selesai: { label: 'Selesai', tone: 'success' },
  dibatalkan: { label: 'Dibatalkan', tone: 'danger' },
};

export const PAYMENT_METHODS = {
  qris: 'QRIS',
  transfer: 'Transfer bank',
  cash: 'Tunai',
};

export const DELIVERY_METHODS = {
  pickup: 'Ambil sendiri',
  kurir: 'Kurir',
};

/** Saran satuan bahan baku (boleh diisi bebas) */
export const UNITS = ['kg', 'gram', 'liter', 'ml', 'butir', 'ikat', 'pak', 'jar', 'pcs', 'botol', 'karung'];

export const SORT_OPTIONS = [
  { value: 'popular', label: 'Terpopuler' },
  { value: 'newest', label: 'Terbaru' },
  { value: 'price_asc', label: 'Termurah' },
  { value: 'price_desc', label: 'Termahal' },
  { value: 'name_asc', label: 'Nama A–Z' },
];


export const SENTIMENT_META = {
  positif: { label: 'Positif', tone: 'success' },
  negatif: { label: 'Negatif', tone: 'danger' },
  campuran: { label: 'Campuran', tone: 'warning' }, // memuat pujian sekaligus keluhan
  belum: { label: 'Belum dianalisis', tone: 'neutral' },
};
