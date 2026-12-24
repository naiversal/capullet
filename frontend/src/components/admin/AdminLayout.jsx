import { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMenu, FiAlertTriangle } from 'react-icons/fi';
import SidebarAdmin from './SidebarAdmin';
import { useAuth } from '../common/AuthContext';
import { useToast } from '../common/ToastContext';
import { ConfirmDialog } from '../common/Modal';
import { orderApi } from '../../services';
import { STORE } from '../../utils/config';
import { iconBtn } from '../../utils/ui';
import InstallPrompt from '../common/InstallPrompt';
import { Loader } from '../common/Feedback';


export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    orderApi
      .list({ status: 'pending' })
      .then((list) => setPending(list.length))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle('overflow-hidden', open);
    return () => document.body.classList.remove('overflow-hidden');
  }, [open]);

  const handleLogout = async () => {
    await logout();
    toast.info('Kamu sudah keluar');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg">
      <SidebarAdmin open={open} onClose={closeMenu} pending={pending} user={user} onLogout={() => setConfirmLogout(true)} />

      <div className="flex min-h-screen min-w-0 flex-col lg:ml-[260px]">
        <header className="sticky top-0 z-[150] flex h-14 items-center justify-between gap-3 border-b border-line bg-white px-4 lg:px-7 print:hidden">
          <button type="button" className={iconBtn('rounded-[10px] lg:hidden')} onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open} aria-controls="menu-admin">
            <FiMenu />
          </button>
          <Link to="/admin" className="lg:invisible" aria-label={`${STORE.name} – ke dashboard`}>
            <img src="/logo-header.webp" alt={STORE.name} className="h-[30px] w-[76px] object-contain" />
          </Link>
          {/* penyeimbang selebar tombol menu agar logo tetap di tengah */}
          <span aria-hidden className="size-10 shrink-0 lg:hidden" />
        </header>
        <main className="w-full max-w-[1280px] min-w-0 flex-1 px-4 pt-4 pb-2 lg:px-7 lg:pt-6">
          {/* Peringatan kata sandi bawaan/lemah – tampil di semua halaman sampai sandi diganti */}
          {user?.weakPassword && pathname !== '/admin/akun' && (
            <div className="mb-4 flex flex-col gap-2 rounded-card border border-warning/30 bg-warning-soft p-3 text-[13px] text-navy sm:flex-row sm:items-center sm:justify-between" role="alert">
              <p className="flex items-start gap-2.5">
                <FiAlertTriangle aria-hidden className="mt-0.5 shrink-0 text-base text-warning" />
                <span>
                  <strong>Kata sandi admin masih bawaan atau mudah ditebak.</strong> Ganti sebelum website dipakai pelanggan.
                </span>
              </p>
              <Link to="/admin/akun" className="shrink-0 self-start rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-white sm:self-auto">
                Ganti sekarang
              </Link>
            </div>
          )}
          {/* halaman admin dimuat terpisah: sidebar tetap tampil selama halaman dimuat */}
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="pt-5 pb-6 text-center text-[11.5px] text-subtle print:hidden">© {new Date().getFullYear()} Capullet. All rights reserved.</footer>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari admin?"
        message="Kamu perlu masuk lagi untuk mengelola toko."
        confirmText="Keluar"
        icon={FiLogOut}
        onConfirm={handleLogout}
        onClose={() => setConfirmLogout(false)}
      />

      {/* Ajakan memasang aplikasi "Capullet Admin" – hanya di dashboard agar tidak menutupi tombol simpan di halaman form */}
      {pathname === '/admin' && <InstallPrompt app="admin" position="bottom-[calc(16px+env(safe-area-inset-bottom))]" />}
    </div>
  );
}
