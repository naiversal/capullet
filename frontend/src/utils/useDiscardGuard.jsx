import { useEffect, useRef, useState } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import { ConfirmDialog } from '../components/common/Modal';

/**
 * Cegah perubahan form hilang tanpa sengaja.
 * - Isi form dicatat saat pertama siap (`ready`); bila berbeda dari catatan itu, form dianggap "berubah".
 * - `confirmLeave(fn)`: jalankan fn langsung bila tidak ada perubahan; bila ada, tanya "Buang perubahan?" dulu.
 *   Pasang di tombol Batal, tombol ×, Esc / ketuk luar pop up, dan pindah tab.
 * - Selama ada perubahan, menutup / memuat ulang tab browser memunculkan peringatan bawaan browser.
 * - `markClean()`: panggil setelah berhasil menyimpan bila form tetap terbuka (mis. Konten toko);
 *   isi form dicatat ulang pada render berikutnya (setelah data dari server terpasang).
 *
 * @param {any} value  isi form (objek biasa; dibandingkan sebagai JSON)
 * @param {{ ready?: boolean }} [opts]  false selama data awal belum dimuat (form ubah produk, konten toko)
 */
export function useDiscardGuard(value, { ready = true } = {}) {
  const json = JSON.stringify(value);
  const snapshot = useRef(null);
  if (ready && snapshot.current === null) snapshot.current = json;
  const jsonRef = useRef(json);
  jsonRef.current = json;
  const dirty = ready && snapshot.current !== null && snapshot.current !== json;
  const [pending, setPending] = useState(null);
  const [, rerender] = useState(0);

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = ''; // browser menampilkan pesan bawaannya sendiri
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const confirmLeave = (fn) => {
    if (dirty) setPending(() => fn);
    else fn?.();
  };

  const markClean = () => {
    snapshot.current = null; // dicatat ulang saat render berikutnya
    setPending(null);
    rerender((n) => n + 1);
  };

  const dialog = (
    <ConfirmDialog
      open={Boolean(pending)}
      icon={FiAlertTriangle}
      title="Buang perubahan?"
      message="Perubahan yang belum disimpan akan hilang."
      cancelText="Lanjut mengedit"
      confirmText="Buang"
      safeFirst
      onClose={() => setPending(null)}
      onConfirm={() => {
        const fn = pending;
        snapshot.current = jsonRef.current; // tidak ditanya lagi setelah memilih Buang
        setPending(null);
        fn?.();
      }}
    />
  );

  return { dirty, confirmLeave, markClean, dialog };
}
