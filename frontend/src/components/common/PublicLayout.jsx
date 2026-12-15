import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Kerangka halaman publik: Navbar (atas & tab bawah di HP), konten, Footer. */
export default function PublicLayout() {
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
