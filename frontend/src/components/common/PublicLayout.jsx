import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Kerangka halaman publik: Navbar (atas & tab bawah di HP), konten, Footer. */
export default function PublicLayout() {
  // Latar <html> navy hanya di halaman publik (lihat index.css: html.public-root) – panel admin tidak terpengaruh
  useEffect(() => {
    document.documentElement.classList.add('public-root');
    return () => document.documentElement.classList.remove('public-root');
  }, []);
  return (
    <div className="flex min-h-dvh flex-col pt-[calc(56px+env(safe-area-inset-top))] lg:pt-[72px]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
