import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiX, FiTrash2, FiHelpCircle } from 'react-icons/fi';
import { btn, cn, iconBtn } from '../../utils/ui';

const SIZES = { sm: 'sm:max-w-[400px]', md: 'sm:max-w-[520px]', lg: 'sm:max-w-[720px]' };

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
// pop up yang sedang terbuka, urut dari bawah ke atas; hanya yang paling atas yang mengunci fokus
const trapStack = [];

/**
 * Kunci fokus keyboard di dalam pop up selama terbuka (Tab / Shift+Tab berputar di dalam panel),
 * lalu kembalikan fokus ke tombol yang membukanya saat ditutup.
 */
export function useFocusTrap(open, panelRef) {
  // Catat tombol pembuka saat pop up mulai digambar: kolom ber-autoFocus di dalam pop up
  // sudah mengambil fokus sebelum useEffect berjalan.
  const openerRef = useRef(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) openerRef.current = document.activeElement;
  wasOpen.current = open;

  useEffect(() => {
    if (!open) return undefined;
    const previous = openerRef.current;
    const entry = {};
    trapStack.push(entry);
    const onKey = (e) => {
      if (e.key !== 'Tab' || trapStack[trapStack.length - 1] !== entry) return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
      if (!items.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = panel.contains(active);
      if (e.shiftKey && (!inside || active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = trapStack.indexOf(entry);
      if (i >= 0) trapStack.splice(i, 1);
      // kembalikan fokus ke pemicu (bila masih ada di halaman, mis. bukan baris yang baru dihapus)
      if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [open, panelRef]);
}

/** Modal: bottom sheet di mobile, dialog di tengah layar mulai 600px. */
export function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useFocusTrap(open, panelRef);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('overflow-hidden');
    // biarkan kolom ber-autoFocus di dalam pop up tetap terfokus
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('overflow-hidden');
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[900] grid animate-fade place-items-end bg-[#1e2931]/50 sm:place-items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className={cn(
          'flex max-h-[92dvh] w-full animate-sheet flex-col rounded-t-3xl bg-white shadow-pop outline-none sm:animate-pop sm:rounded-3xl',
          SIZES[size],
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={panelRef}
      >
        {/* pegangan sheet (HP) */}
        <span className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line-2 sm:hidden" aria-hidden />
        <div className="flex items-center justify-between gap-3 border-b border-line-3 px-5 pt-3 pb-3 sm:pt-4">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button type="button" className={iconBtn()} onClick={onClose} aria-label="Tutup">
            <FiX />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line-3 px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:justify-end [&>a]:flex-1 [&>button]:flex-1 sm:[&>a]:flex-none sm:[&>button]:min-w-[110px] sm:[&>button]:flex-none">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Dialog konfirmasi bergaya SweetAlert (sesuai desain Figma).
 * - Esc = Batal; tidak ikut menutup pop up yang ada di bawahnya.
 * - `safeFirst`: tombol batal yang ditonjolkan (dipakai "Buang perubahan?" agar ketukan tak sengaja tetap aman).
 */
export function ConfirmDialog({ open, title = 'Ya, lanjutkan', message, confirmText = 'Hapus', cancelText = 'Batal', onConfirm, onClose, danger = true, safeFirst = false, icon }) {
  const [busy, setBusy] = useState(false);
  const panelRef = useRef(null);
  useFocusTrap(open, panelRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // jangan ikut menutup Modal di bawahnya
      if (!busyRef.current) closeRef.current?.();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open]);
  if (!open) return null;
  const Icon = icon || (danger ? FiTrash2 : FiHelpCircle);
  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[950] grid animate-fade place-items-center bg-[#1e2931]/50 p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose?.()}
    >
      <div className="w-full max-w-[340px] animate-pop rounded-[20px] bg-white shadow-pop outline-none" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panelRef}>
        <div className="flex flex-col items-center gap-2 px-5 pt-6 pb-2 text-center">
          <span className={cn('mb-1 grid size-14 place-items-center rounded-full text-[26px]', danger ? 'bg-danger-soft text-danger' : 'bg-sky-soft text-link')}>
            <Icon />
          </span>
          <h2 className="text-base font-extrabold">{title}</h2>
          {message && <p className="text-sm text-muted">{message}</p>}
        </div>
        <div className="flex gap-2 px-5 pt-4 pb-5">
          <button type="button" className={btn(safeFirst ? 'dark' : 'soft', 'md', 'flex-1')} onClick={onClose} disabled={busy}>
            {cancelText}
          </button>
          <button type="button" className={btn(safeFirst ? 'dangerSoft' : danger ? 'danger' : 'dark', 'md', 'flex-1')} onClick={handleConfirm} disabled={busy}>
            {busy ? 'Memproses…' : confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
