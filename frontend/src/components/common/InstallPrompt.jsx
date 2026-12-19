import { useEffect, useState } from 'react';
import { FiDownload, FiPlusSquare, FiShare, FiX } from 'react-icons/fi';
import { btn, cn } from '../../utils/ui';

/**
 * Kartu ajakan "Pasang aplikasi" (PWA).
 * - Chrome/Edge/Android: memakai event beforeinstallprompt → tombol "Pasang" membuka dialog install bawaan.
 * - iPhone/iPad (Safari): tidak ada dialog install, jadi ditampilkan langkah "Bagikan → Tambahkan ke Layar Utama".
 * - Tidak muncul bila sudah ter-install. Setelah ditutup, kartu baru muncul lagi saat web dibuka ulang.
 */

// sessionStorage: status "ditutup" hanya berlaku selama tab ini terbuka.
const DISMISS_KEY = 'capullet:install-dismissed';

// Event bisa terpicu sebelum komponen dipasang, jadi ditangkap sejak modul dimuat.
let deferredPrompt = null;
const listeners = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    listeners.forEach((fn) => fn());
  });
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const wasDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

export default function InstallPrompt() {
  const [canPrompt, setCanPrompt] = useState(() => Boolean(deferredPrompt));
  const [visible, setVisible] = useState(false);
  const ios = typeof navigator !== 'undefined' && isIos();

  useEffect(() => {
    const sync = () => setCanPrompt(Boolean(deferredPrompt));
    listeners.add(sync);
    return () => listeners.delete(sync);
  }, []);

  useEffect(() => {
    if (isStandalone() || wasDismissed() || !(canPrompt || ios)) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), 2500); // jangan langsung menutupi konten
    return () => clearTimeout(t);
  }, [canPrompt, ios]);

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* abaikan */
    }
  };

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    setCanPrompt(false);
    if (outcome === 'accepted') setVisible(false);
    else dismiss();
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="install-title"
      className={cn(
        'fixed inset-x-3 z-[190] mx-auto max-w-[520px] print:hidden',
        'bottom-[calc(84px+env(safe-area-inset-bottom))]',
        'lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[360px]',
        'animate-sheet',
      )}
    >
      <div className="rounded-card border border-line bg-white p-4 shadow-[0_12px_32px_rgb(54_69_79/0.18),0_2px_6px_rgb(54_69_79/0.06)]">
        <div className="flex items-start gap-3">
          <img src="/icon-192.png" alt="" className="size-12 shrink-0 rounded-xl border border-line" />
          <div className="min-w-0 flex-1">
            <p id="install-title" className="font-display text-[15px] leading-snug font-bold text-navy">
              Pasang aplikasi Capullet
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">
              Buka katalog lebih cepat, langsung dari layar utama.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Tutup"
            className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-sky-soft hover:text-navy"
          >
            <FiX />
          </button>
        </div>

        {canPrompt ? (
          <div className="mt-3.5 flex gap-2">
            <button type="button" onClick={dismiss} className={btn('ghost', 'sm', 'flex-1')}>
              Nanti saja
            </button>
            <button type="button" onClick={install} className={btn('dark', 'sm', 'flex-[1.4]')}>
              <FiDownload /> Pasang
            </button>
          </div>
        ) : (
          <ol className="mt-3.5 space-y-2 rounded-xl bg-sky-soft/60 p-3 text-[13px] text-navy">
            <li className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-link"><FiShare /></span>
              Ketuk <b>Bagikan</b> di bar Safari
            </li>
            <li className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-link"><FiPlusSquare /></span>
              Pilih <b>Tambahkan ke Layar Utama</b>
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
