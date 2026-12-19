import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useFocusTrap } from '../common/Modal';

/**
 * Pop up gambar ukuran penuh (klik latar / tombol X / Esc untuk menutup).
 * Dipakai di form produk dan form kategori. Aman dibuka di atas pop up lain:
 * Esc hanya menutup pratinjau ini, dan kunci scroll halaman tidak dilepas bila pop up lain masih terbuka.
 */
export default function ImagePreview({ src, name, label = 'Pratinjau foto', onClose }) {
  const closeRef = useRef(onClose);
  const panelRef = useRef(null);
  useFocusTrap(true, panelRef);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // jangan sampai ikut menutup pop up di bawahnya
      closeRef.current();
    };
    const body = document.body;
    const wasLocked = body.classList.contains('overflow-hidden');
    document.addEventListener('keydown', onKey, true);
    body.classList.add('overflow-hidden');
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (!wasLocked) body.classList.remove('overflow-hidden');
    };
  }, []);
  return createPortal(
    <div
      className="fixed inset-0 z-[950] flex animate-fade flex-col bg-[#11181d]/95 p-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))] sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      ref={panelRef}
      tabIndex={-1}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="mb-3 flex items-center justify-between gap-3 text-white">
        <span className="min-w-0 truncate text-sm">{name || label}</span>
        <button
          type="button"
          className="grid size-10 shrink-0 place-items-center rounded-full border-0 bg-white/15 text-lg text-white transition hover:bg-white/25"
          onClick={onClose}
          aria-label="Tutup pratinjau"
          autoFocus
        >
          <FiX />
        </button>
      </div>
      {/* foto dibentangkan memenuhi area yang tersedia, proporsinya tetap */}
      <div className="relative min-h-0 flex-1" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <img src={src} alt={name || label} className="absolute inset-0 size-full animate-pop object-contain" />
      </div>
    </div>,
    document.body,
  );
}
