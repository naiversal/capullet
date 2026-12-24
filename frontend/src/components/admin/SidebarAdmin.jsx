import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FiGrid, FiTag, FiPackage, FiShoppingCart, FiShoppingBag, FiTruck, FiBarChart2, FiFileText, FiMessageSquare, FiLogOut, FiX, FiGlobe, FiEdit, FiActivity, FiChevronRight, FiCpu } from 'react-icons/fi';
import { STORE } from '../../utils/config';
import { btn, cn, iconBtn } from '../../utils/ui';
import { useFocusTrap } from '../common/Modal';

const DESKTOP_QUERY = '(min-width: 992px)';

/** true bila layar selebar desktop (sidebar selalu tampil). */
function useIsDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = (e) => setDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return desktop;
}

export const ADMIN_MENU = [
  { to: '/admin', label: 'Dashboard', icon: FiGrid, end: true },
  { to: '/admin/produk', label: 'Produk', icon: FiPackage },
  { to: '/admin/kategori', label: 'Kategori', icon: FiTag },
  { to: '/admin/pesanan', label: 'Pesanan', icon: FiShoppingCart, badge: 'pending' },
  { to: '/admin/penjualan', label: 'Penjualan', icon: FiShoppingBag },
  { to: '/admin/belanja', label: 'Belanja bahan', icon: FiTruck },
  { to: '/admin/laporan/penjualan', label: 'Laporan penjualan', icon: FiBarChart2 },
  { to: '/admin/laporan/belanja', label: 'Laporan belanja', icon: FiFileText },
  { to: '/admin/ulasan', label: 'Ulasan', icon: FiMessageSquare },
  { to: '/admin/konten', label: 'Konten toko', icon: FiEdit },
  { to: '/admin/riwayat-ai', label: 'Riwayat AI', icon: FiCpu },
  { to: '/admin/log', label: 'Log aktivitas', icon: FiActivity },
];

/** Admin Drawer Menu (Figma) – drawer di mobile, sidebar tetap di desktop. */
export default function SidebarAdmin({ open, onClose, pending = 0, user, onLogout }) {
  const initial = (user?.name || 'A').charAt(0).toUpperCase();
  const avatar = 'grid size-9 shrink-0 place-items-center rounded-full bg-navy text-[15px] font-bold text-sky';
  const asideRef = useRef(null);
  const closeRef = useRef(null);
  const desktop = useIsDesktop();
  const drawerOpen = open && !desktop;

  // Drawer HP: fokus terkunci di dalam menu selama terbuka, lalu kembali ke tombol "Buka menu"
  useFocusTrap(drawerOpen, asideRef);
  useEffect(() => {
    if (!drawerOpen) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, onClose]);

  return (
    <>
      {/* Admin Drawer Menu – sidebar tetap di desktop */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-[400] flex w-[285px] max-w-[86vw] flex-col gap-3 rounded-r-[18px] bg-white px-4 pt-3.5 pb-4 shadow-pop transition-transform duration-250',
          'lg:w-[260px] lg:max-w-none lg:translate-x-0 lg:rounded-none lg:border-r lg:border-line lg:shadow-none print:hidden',
          open ? 'translate-x-0' : '-translate-x-[102%]',
        )}
        id="menu-admin"
        ref={asideRef}
        aria-label="Menu admin"
        // HP: saat tertutup, link di dalam drawer tidak bisa difokus (tombol Tab tidak "hilang");
        // saat terbuka, berperan sebagai dialog. Desktop: sidebar biasa.
        inert={!desktop && !open}
        {...(drawerOpen && { role: 'dialog', 'aria-modal': true })}
      >
        <div className="flex items-center justify-between">
          <Link to="/admin" onClick={() => onClose()} aria-label={`${STORE.name} – ke dashboard`}>
            <img src="/logo-header.webp" alt={STORE.name} className="h-8 w-20 object-contain" />
          </Link>
          <button type="button" ref={closeRef} className={iconBtn('rounded-[10px] bg-bg lg:hidden')} onClick={() => onClose()} aria-label="Tutup menu">
            <FiX />
          </button>
        </div>
        {/* kartu profil → halaman Akun (ganti kata sandi) */}
        <Link to="/admin/akun" onClick={() => onClose()} className="group flex items-center gap-2.5 rounded-card bg-sky-soft p-3 text-navy transition hover:bg-sky-soft-hover" aria-label="Akun & ganti kata sandi">
          <span className={avatar}>{initial}</span>
          <div className="min-w-0 flex-1">
            <strong className="block text-[13px]">{user?.name}</strong>
            <small className="block truncate text-xs text-muted">{user?.weakPassword ? 'Ganti kata sandi!' : 'Akun & kata sandi'}</small>
          </div>
          {user?.weakPassword && <span className="size-2.5 shrink-0 rounded-full bg-amber" aria-hidden />}
          <FiChevronRight aria-hidden className="shrink-0 text-subtle transition group-hover:translate-x-0.5" />
        </Link>
        <p className="-mb-1 text-[11px] font-bold tracking-[0.8px] text-subtle">Menu</p>
        <nav className="-mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1">
          {ADMIN_MENU.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                // shrink-0: di layar pendek (mis. iPhone dengan bilah Safari) tombol tidak boleh menipis; daftar menu digulir
                cn('flex h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-[12.5px] text-navy transition lg:h-[42px]', isActive ? 'bg-sky font-bold' : 'font-medium hover:bg-bg')
              }
            >
              <Icon aria-hidden className="shrink-0 text-[17px]" />
              <span>{label}</span>
              {badge === 'pending' && pending > 0 && <span className="ml-auto rounded-full bg-amber px-[7px] py-px text-[11.5px] font-bold text-navy">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-col gap-2">
          <a href="/" target="_blank" rel="noreferrer" className={btn('outline', 'md', 'h-[42px] justify-start')}>
            <FiGlobe /> Lihat toko
          </a>
          <button type="button" className={btn('dangerSoft', 'md', 'h-[42px]')} onClick={() => onLogout()}>
            <FiLogOut /> Keluar
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-[350] animate-fade bg-[#1e2931]/45 lg:hidden" onClick={() => onClose()} aria-hidden />}

    </>
  );
}
