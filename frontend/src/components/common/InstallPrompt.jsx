import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FiDownload, FiPlusSquare, FiShare, FiX } from 'react-icons/fi';
import { Modal } from './Modal';
import { APPS, rememberDismiss, useInstallApp, wasDismissed } from '../../utils/installApp';
import { btn, cn } from '../../utils/ui';

/** Nama yang ditampilkan per aplikasi. */
const NAMES = { store: 'Capullet', admin: 'Capullet Admin' };

/** Langkah "Tambahkan ke Layar Utama" untuk iPhone/iPad (tidak ada tombol install otomatis di sana). */
export function IosInstallSteps({ className }) {
  return (
    <ol className={cn('space-y-2 rounded-xl bg-sky-soft/60 p-3 text-[13px] text-navy', className)}>
      <li className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-link">
          <FiShare aria-hidden />
        </span>
        <span>
          Ketuk ikon <b>Bagikan</b> (bila tidak terlihat, buka menu <b>•••</b>)
        </span>
      </li>
      <li className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-link">
          <FiPlusSquare aria-hidden />
        </span>
        <span>
          Pilih <b>Tambahkan ke Layar Utama</b>
        </span>
      </li>
    </ol>
  );
}

/** Lembar berisi cara memasang di iPhone/iPad (dibuka dari tombol "Cara pasang"). */
export function IosInstallSheet({ app = 'store', open, onClose }) {
  return (
    <Modal open={open} title={`Pasang ${NAMES[app]}`} onClose={onClose} size="sm">
      <div className="mb-3 flex items-center gap-3">
        <img src={APPS[app].icon} alt="" className="size-12 shrink-0 rounded-xl" />
        <p className="text-[13px] leading-snug text-muted">
          {app === 'admin'
            ? 'Buka panel admin langsung dari layar utama, terpisah dari aplikasi toko.'
            : 'Buka katalog Capullet langsung dari layar utama, seperti aplikasi.'}
        </p>
      </div>
      <IosInstallSteps />
    </Modal>
  );
}

/**
 * Status & aksi tombol pasang, dipakai kartu melayang dan tautan di footer.
 * - Chrome/Edge/Android: membuka dialog install bawaan browser.
 * - iPhone/iPad: membuka lembar berisi langkah "Bagikan → Tambahkan ke Layar Utama".
 * `available` = false bila sudah ter-install, di browser bawaan aplikasi lain, atau browser tidak mendukung.
 */
export function useInstallAction(app) {
  const { installed, canPrompt, ios, inApp, install } = useInstallApp(app);
  const [sheetOpen, setSheetOpen] = useState(false);
  const available = !installed && !inApp && (canPrompt || ios);
  const start = async () => {
    if (canPrompt) return install();
    setSheetOpen(true);
    return null;
  };
  const sheet = <IosInstallSheet app={app} open={sheetOpen} onClose={() => setSheetOpen(false)} />;
  return { available, canPrompt, start, sheet };
}

/**
 * Kartu melayang "Pasang aplikasi" (PWA) – satu baris ringkas.
 * - Tidak muncul bila: sudah ter-install, dibuka dari browser bawaan aplikasi lain (Instagram, dll.),
 *   halaman ada di `hideOn`, atau sudah ditutup (berlaku selama tab terbuka; muncul lagi saat web dibuka ulang).
 * - Di HP posisinya di atas tab bawah, atau di atas bar melayang (mis. "Beli sekarang") bila ada.
 *
 * @param {'store'|'admin'} app
 * @param {string[]} [hideOn]   awalan path tempat kartu tidak ditampilkan
 * @param {string}  [position] kelas posisi tambahan (default: di atas tab bawah)
 */
export default function InstallPrompt({ app = 'store', hideOn = [], position }) {
  const { pathname } = useLocation();
  const { available, canPrompt, start, sheet } = useInstallAction(app);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(() => wasDismissed(app));
  const hiddenHere = hideOn.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const eligible = available && !dismissed;

  useEffect(() => {
    if (!eligible) {
      setVisible(false);
      return undefined;
    }
    const t = setTimeout(() => setVisible(true), 2500); // jangan langsung menutupi konten
    return () => clearTimeout(t);
  }, [eligible]);

  const dismiss = () => {
    rememberDismiss(app);
    setDismissed(true);
  };

  const onInstall = async () => {
    const outcome = await start();
    if (outcome === 'dismissed') dismiss();
  };

  return (
    <>
      {visible && !hiddenHere && (
        <div
          role="dialog"
          aria-labelledby="install-title"
          className={cn(
            'fixed inset-x-3 z-[190] mx-auto max-w-[520px] print:hidden',
            position || 'bottom-[max(calc(84px+env(safe-area-inset-bottom)),var(--floating-bar-space,0px))]',
            'lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[380px]',
            'animate-sheet',
          )}
        >
          <div className="flex items-center gap-3 rounded-card border border-line bg-white py-2.5 pr-2 pl-2.5 shadow-[0_12px_32px_rgb(54_69_79/0.18),0_2px_6px_rgb(54_69_79/0.06)]">
            <img src={APPS[app].icon} alt="" className="size-10 shrink-0 rounded-xl" />
            <p id="install-title" className="min-w-0 flex-1 font-display text-[14px] leading-snug font-bold text-navy">
              Pasang aplikasi {NAMES[app]}
            </p>
            <button type="button" onClick={onInstall} className={btn('dark', 'sm', 'shrink-0 px-3.5')}>
              {canPrompt ? (
                <>
                  <FiDownload aria-hidden /> Pasang
                </>
              ) : (
                'Cara pasang'
              )}
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup"
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-sky-soft hover:text-navy"
            >
              <FiX />
            </button>
          </div>
        </div>
      )}
      {sheet}
    </>
  );
}
