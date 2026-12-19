/**
 * Judul tab browser (document.title) & meta SEO mengikuti halaman yang dibuka.
 * - <RouteTitle /> (dipasang sekali di App.jsx): judul tetap per alamat (PAGE_TITLES), deskripsi
 *   (PAGE_DESCRIPTIONS), alamat kanonik, dan noindex untuk halaman admin / tidak ditemukan.
 * - usePageTitle(judul): untuk halaman yang judulnya bergantung pada data (nama produk, kode pesanan).
 *   Dipanggil di halaman itu; begitu data termuat, judulnya menggantikan judul tetap.
 * - usePageDescription(teks) / useNoIndex(): deskripsi dari data (mis. produk) & sembunyikan dari Google.
 */
import { useEffect, useLayoutEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { STORE } from './config';

// Judul beranda memuat kata yang dicari orang (sinyal terkuat SEO); sama dengan <title> di index.html
export const SEO_TITLE = `${STORE.name} – Keripik Usus & Risol Frozen Samarinda`;
export const DEFAULT_TITLE = SEO_TITLE;

/** Urutan penting: pola yang lebih spesifik ditulis lebih dulu. null = judul bawaan (beranda). */
const PAGE_TITLES = [
  // halaman pembeli
  ['/', null],
  ['/produk', 'Katalog'],
  ['/produk/:id', 'Detail produk'],
  ['/keranjang', 'Keranjang'],
  ['/pesanan/:code', 'Pesanan berhasil'],
  ['/tentang', 'Tentang kami'],
  ['/kontak', 'Kontak'],
  ['/kebijakan-privasi', 'Kebijakan Privasi'],
  // panel admin
  ['/admin/login', 'Masuk admin'],
  ['/admin', 'Dashboard', true],
  ['/admin/produk/tambah', 'Tambah produk', true],
  ['/admin/produk/:id/edit', 'Ubah produk', true],
  ['/admin/produk', 'Produk', true],
  ['/admin/kategori', 'Kategori', true],
  ['/admin/pesanan', 'Pesanan', true],
  ['/admin/penjualan', 'Penjualan', true],
  ['/admin/belanja', 'Belanja bahan', true],
  ['/admin/laporan/penjualan', 'Laporan penjualan', true],
  ['/admin/laporan/belanja', 'Laporan belanja', true],
  ['/admin/ulasan', 'Ulasan & sentimen', true],
  ['/admin/konten', 'Konten toko', true],
  ['/admin/akun', 'Akun', true],
  ['/admin/log', 'Log aktivitas', true],
  ['/admin/riwayat-ai', 'Riwayat AI', true],
];

/** Deskripsi di hasil pencarian Google per halaman publik (beranda memakai deskripsi bawaan index.html). */
const PAGE_DESCRIPTIONS = [
  ['/produk', `Katalog ${STORE.name}: keripik usus & kulit, risol frozen, dan minuman segar dari Samarinda. Lihat harga & stok, lalu pesan lewat WhatsApp.`],
  ['/tentang', `Kenali ${STORE.legalName}, UMKM Samarinda pembuat keripik usus & kulit, risol frozen, dan minuman segar homemade.`],
  ['/kontak', `Alamat, jam buka, WhatsApp, dan Instagram ${STORE.name} di Samarinda. Pesan atau tanya produk kami.`],
  ['/kebijakan-privasi', `Kebijakan privasi website ${STORE.name}: data apa yang dikumpulkan saat memesan & memberi ulasan, dan cara menghapusnya.`],
];

// halaman yang tidak perlu muncul di Google
const NOINDEX_PATTERNS = ['/keranjang', '/pesanan/:code'];

const head = () => document.head;
let defaultDescription = null;
function setMeta(name, content) {
  let el = head().querySelector(`meta[name="${name}"]`);
  if (!content) return el?.remove();
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    head().appendChild(el);
  }
  el.setAttribute('content', content);
}
function setCanonical(href) {
  let el = head().querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    head().appendChild(el);
  }
  el.setAttribute('href', href);
}
/** Potong deskripsi ±155 karakter di batas kata (batas tampilan Google). */
const clip = (text, max = 155) => {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1) > 80 ? t.lastIndexOf(' ', max - 1) : max - 1)}…`;
};

/** "Katalog" → "Katalog – Capullet"; halaman admin → "Produk – Admin Capullet". */
export const formatTitle = (title, admin = false) => (title ? `${title} – ${admin ? `Admin ${STORE.name}` : STORE.name}` : DEFAULT_TITLE);

function titleFor(pathname) {
  for (const [pattern, title, admin] of PAGE_TITLES) {
    if (matchPath({ path: pattern, end: true }, pathname)) return formatTitle(title, admin);
  }
  return formatTitle('Halaman tidak ditemukan', pathname.startsWith('/admin'));
}

const matches = (pattern, pathname) => Boolean(matchPath({ path: pattern, end: true }, pathname));

/** Pasang sekali di dalam router: memperbarui judul tab & meta SEO setiap pindah halaman. */
export function RouteTitle() {
  const { pathname, search } = useLocation();
  // useLayoutEffect berjalan sebelum useEffect halaman, sehingga judul/deskripsi dari data tidak tertimpa
  useLayoutEffect(() => {
    document.title = titleFor(pathname);
    if (defaultDescription === null) defaultDescription = head().querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const desc = PAGE_DESCRIPTIONS.find(([pattern]) => matches(pattern, pathname));
    setMeta('description', desc ? desc[1] : defaultDescription);
    // alamat kanonik: satu alamat resmi per halaman (mis. /produk/1 dan /produk/<slug> dihitung satu)
    const kategori = pathname === '/produk' ? new URLSearchParams(search).get('kategori') : null;
    setCanonical(`${window.location.origin}${pathname}${kategori ? `?kategori=${encodeURIComponent(kategori)}` : ''}`);
    // admin, keranjang, halaman pesanan & alamat tak dikenal tidak dimasukkan ke hasil pencarian
    const known = PAGE_TITLES.some(([pattern]) => matches(pattern, pathname));
    const hidden = !known || pathname.startsWith('/admin') || NOINDEX_PATTERNS.some((pattern) => matches(pattern, pathname));
    setMeta('robots', hidden ? 'noindex' : null);
  }, [pathname, search]);
  return null;
}

/** Deskripsi dari data halaman, mis. usePageDescription(product?.description). Kosong → deskripsi tetap. */
export function usePageDescription(text) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (text) setMeta('description', clip(text));
  }, [text, pathname]);
}

/**
 * Sembunyikan halaman ini dari hasil pencarian (mis. produk yang sudah dihapus).
 * Tidak perlu dilepas: <RouteTitle /> mengatur ulang meta robots setiap pindah halaman.
 */
export function useNoIndex(active = true) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (active) setMeta('robots', 'noindex');
  }, [active, pathname]);
}

/** Judul dari data halaman, mis. usePageTitle(product?.name). Nilai kosong diabaikan (judul tetap dipakai). */
export function usePageTitle(title, { admin = false } = {}) {
  // pathname ikut jadi pemicu: bila alamat berganti di halaman yang sama (mis. /produk/1 → /produk/<slug>),
  // <RouteTitle /> mengatur ulang judul, jadi judul dari data perlu dipasang lagi
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = formatTitle(title, admin);
  }, [title, admin, pathname]);
}
