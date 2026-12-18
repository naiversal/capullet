import { useEffect } from 'react';

/**
 * Bar melayang di bagian bawah layar HP (mis. "Pesan via WhatsApp" di Keranjang, "Tambah ke keranjang"
 * di Detail Produk) menutupi bagian bawah footer. Hook ini mengukur tinggi bar lalu menyimpannya di
 * variabel CSS --floating-bar-space pada <html>; Footer memakai nilai itu sebagai ruang kosong di bawahnya.
 * Di desktop bar tidak melayang (position bukan fixed), jadi variabel dihapus.
 *
 * @param {import('react').RefObject<HTMLElement>} ref  elemen bar
 * @param {boolean} [active=true]  false bila bar sedang tidak ditampilkan
 */
export function useFloatingBarSpace(ref, active = true) {
  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!active || !el) return undefined;
    const update = () => {
      if (getComputedStyle(el).position !== 'fixed') {
        root.style.removeProperty('--floating-bar-space');
        return;
      }
      // ruang = dari tepi atas bar sampai bawah layar (termasuk tab bawah di bawahnya), + jarak 12px
      const space = window.innerHeight - el.getBoundingClientRect().top + 12;
      root.style.setProperty('--floating-bar-space', `${Math.ceil(space)}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--floating-bar-space');
    };
  }, [ref, active]);
}
