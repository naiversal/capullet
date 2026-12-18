/**
 * Judul tab browser (document.title) mengikuti halaman yang dibuka.
 * - <RouteTitle /> (dipasang sekali di App.jsx): judul tetap per alamat, lihat PAGE_TITLES.
 * - usePageTitle(judul): untuk halaman yang judulnya bergantung pada data (nama produk, kode pesanan).
 *   Dipanggil di halaman itu; begitu data termuat, judulnya menggantikan judul tetap.
 */
import { useEffect, useLayoutEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { STORE } from './config';

export const DEFAULT_TITLE = `${STORE.name} – ${STORE.tagline}`;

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

/** "Katalog" → "Katalog – Capullet"; halaman admin → "Produk – Admin Capullet". */
export const formatTitle = (title, admin = false) => (title ? `${title} – ${admin ? `Admin ${STORE.name}` : STORE.name}` : DEFAULT_TITLE);

function titleFor(pathname) {
  for (const [pattern, title, admin] of PAGE_TITLES) {
    if (matchPath({ path: pattern, end: true }, pathname)) return formatTitle(title, admin);
  }
  return formatTitle('Halaman tidak ditemukan', pathname.startsWith('/admin'));
}

/** Pasang sekali di dalam router: memperbarui judul tab setiap pindah halaman. */
export function RouteTitle() {
  const { pathname } = useLocation();
  // useLayoutEffect berjalan sebelum useEffect halaman, sehingga judul dari data (usePageTitle) tidak tertimpa
  useLayoutEffect(() => {
    document.title = titleFor(pathname);
  }, [pathname]);
  return null;
}

/** Judul dari data halaman, mis. usePageTitle(product?.name). Nilai kosong diabaikan (judul tetap dipakai). */
export function usePageTitle(title, { admin = false } = {}) {
  useEffect(() => {
    if (title) document.title = formatTitle(title, admin);
  }, [title, admin]);
}
