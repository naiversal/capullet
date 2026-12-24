import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * PWA: Capullet punya dua aplikasi yang bisa di-install dari web yang sama.
 * - "store": toko untuk pelanggan (semua halaman publik)  → manifest.webmanifest
 * - "admin": panel admin (/admin/...)                    → manifest-admin.webmanifest
 * Manifest, favicon, ikon iPhone, dan nama aplikasi di <head> ditukar sesuai halaman yang sedang dibuka,
 * jadi install dari halaman admin menghasilkan aplikasi "Capullet Admin" yang langsung membuka dashboard.
 */
export const APPS = {
  store: {
    manifest: '/manifest.webmanifest',
    favicon: '/favicon.ico',
    faviconPng: '/favicon-32.png',
    appleIcon: '/apple-touch-icon.png',
    title: 'Capullet',
    icon: '/icon-192.png',
  },
  admin: {
    manifest: '/manifest-admin.webmanifest',
    // favicon biru tua: tab admin mudah dibedakan dari tab toko
    favicon: '/favicon-admin.ico',
    faviconPng: '/favicon-admin-32.png',
    appleIcon: '/apple-touch-icon-admin.png',
    title: 'Capullet Admin',
    icon: '/icon-admin-192.png',
  },
};

export const appForPath = (pathname) => (pathname === '/admin' || pathname.startsWith('/admin/') ? 'admin' : 'store');

// ---------- event install (Chrome / Edge / Android) ----------
// Event bisa terpicu sebelum komponen dipasang, jadi ditangkap sejak modul dimuat.
// Setiap event dicatat untuk aplikasi mana (manifest yang aktif saat event muncul).
let deferred = null; // { event, app }
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = { event: e, app: appForPath(window.location.pathname) };
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

// Aplikasi milik HTML yang sedang dimuat (/admin → admin.html, selain itu index.html; lihat vite.config.js).
const LOADED_APP = typeof window !== 'undefined' ? appForPath(window.location.pathname) : 'store';

/**
 * Pasang manifest yang sesuai halaman. Dipanggil sekali di App (di dalam Router).
 * Pindah antara toko dan admin (link, tombol kembali, dll.) selalu memuat ulang halaman: Safari iPhone
 * memakai manifest dari HTML yang dimuat, bukan hasil tukaran JavaScript, sehingga tanpa muat ulang
 * "Tambah ke Layar Utama" di /admin yang dibuka dari toko akan memasang aplikasi toko.
 */
export function AppManifest() {
  const { pathname } = useLocation();
  const app = appForPath(pathname);
  useLayoutEffect(() => {
    if (app !== LOADED_APP) {
      window.location.reload(); // alamat sudah berganti; server mengirim HTML yang sesuai (admin.html / index.html)
      return;
    }
    const cfg = APPS[app];
    const set = (selector, attr, value) => {
      const el = document.head.querySelector(selector);
      if (el && el.getAttribute(attr) !== value) el.setAttribute(attr, value);
    };
    const before = document.head.querySelector('link[rel="manifest"]')?.getAttribute('href');
    set('link[rel="manifest"]', 'href', cfg.manifest);
    set('link[rel="icon"][sizes="48x48"]', 'href', cfg.favicon);
    set('link[rel="icon"][sizes="32x32"]', 'href', cfg.faviconPng);
    set('link[rel="apple-touch-icon"]', 'href', cfg.appleIcon);
    set('meta[name="apple-mobile-web-app-title"]', 'content', cfg.title);
    // event install milik aplikasi lain tidak boleh dipakai lagi; browser akan memicu event baru untuk manifest ini
    if (before !== cfg.manifest && deferred && deferred.app !== app) {
      deferred = null;
      notify();
    }
  }, [app]);
  return null;
}

// ---------- deteksi lingkungan ----------
export const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

export const isIos = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/**
 * Browser bawaan aplikasi lain (Instagram, Facebook, TikTok, LINE, dll.) tidak bisa meng-install web.
 * Catatan: browser bawaan WhatsApp di iPhone tidak bisa dibedakan dari Safari, jadi tetap dianggap Safari.
 */
export const isInAppBrowser = () =>
  typeof navigator !== 'undefined' &&
  /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|BytedanceWebview|Twitter|Snapchat|Pinterest|; wv\)/i.test(navigator.userAgent);

// ---------- "Nanti saja" / tutup ----------
// Disimpan di sessionStorage: hanya berlaku selama tab ini terbuka, jadi kartu muncul lagi setiap web dibuka ulang.
const dismissKey = (app) => `capullet:install-dismissed:${app}`;

export const wasDismissed = (app) => {
  try {
    return sessionStorage.getItem(dismissKey(app)) === '1';
  } catch {
    return false;
  }
};

export const rememberDismiss = (app) => {
  try {
    sessionStorage.setItem(dismissKey(app), '1');
  } catch {
    /* abaikan (mode privat) */
  }
};

/**
 * Status install untuk satu aplikasi.
 * @returns {{ installed: boolean, canPrompt: boolean, ios: boolean, inApp: boolean, install: () => Promise<'accepted'|'dismissed'|null> }}
 */
export function useInstallApp(app) {
  const [, force] = useState(0);
  useEffect(() => {
    const sync = () => force((n) => n + 1);
    listeners.add(sync);
    return () => listeners.delete(sync);
  }, []);

  const canPrompt = Boolean(deferred && deferred.app === app);
  const install = async () => {
    if (!deferred || deferred.app !== app) return null;
    const { event } = deferred;
    event.prompt();
    const { outcome } = await event.userChoice;
    deferred = null;
    notify();
    return outcome;
  };

  return { installed: isStandalone(), canPrompt, ios: isIos(), inApp: isInAppBrowser(), install };
}
