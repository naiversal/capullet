import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import InstallPrompt from './InstallPrompt';
import { useContent } from '../../services/contentService';
import { storeSchema, useStructuredData } from '../../utils/structuredData';

/** Kerangka halaman publik: Navbar (atas & tab bawah di HP), konten, Footer. */
export default function PublicLayout() {
  // keterangan resmi toko untuk Google (nama, alamat, WhatsApp, Instagram) – mengikuti Konten toko
  const content = useContent();
  useStructuredData('toko', storeSchema(content));

  // Latar <html> hanya diatur di halaman publik (lihat index.css: html.public-root) – panel admin tidak terpengaruh.
  // Saat di paruh atas halaman latarnya terang (menyatu dengan navbar), di paruh bawah navy (menyatu dengan footer).
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('public-root');
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      const y = window.scrollY; // bisa negatif / melebihi max saat memantul di iPhone
      root.classList.toggle('at-bottom', max > 0 ? y > max / 2 : y > 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      root.classList.remove('public-root', 'at-bottom');
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col pt-[calc(56px+env(safe-area-inset-top))] lg:pt-[72px]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {/* Keranjang: tidak ditampilkan agar tidak mengganggu saat mengisi data pesanan */}
      <InstallPrompt app="store" hideOn={['/keranjang']} />
    </div>
  );
}
