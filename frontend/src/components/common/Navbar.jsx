import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiShoppingBag, FiHome, FiGrid, FiPhone, FiInfo } from 'react-icons/fi';
import { useCart } from '../customer/CartContext';
import { STORE } from '../../utils/config';
import { cn } from '../../utils/ui';

/** Menu navbar desktop & footer */
export const NAV = [
  { to: '/', label: 'Beranda', icon: FiHome, end: true },
  { to: '/produk', label: 'Katalog', icon: FiGrid },
  { to: '/tentang', label: 'Tentang', icon: FiInfo },
  { to: '/kontak', label: 'Kontak', icon: FiPhone },
];

/** Tab bawah di HP (gaya pil melayang ala iOS) – keranjang ada di tengah agar mudah dijangkau jempol. */
const TABS = [
  { to: '/', label: 'Beranda', icon: FiHome, end: true },
  { to: '/produk', label: 'Katalog', icon: FiGrid },
  { to: '/keranjang', label: 'Keranjang', icon: FiShoppingBag, cart: true },
  { to: '/tentang', label: 'Tentang', icon: FiInfo },
  { to: '/kontak', label: 'Kontak', icon: FiPhone },
];

/** Halaman yang punya bar aksi sendiri di bawah (tab bar disembunyikan). */
export const hidesTabBar = (pathname) => /^\/produk\/[^/]+$/.test(pathname);

const CartBadge = ({ count, className = '' }) =>
  count > 0 ? (
    <span
      className={cn(
        'absolute grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-navy px-1 text-[10.5px] leading-none font-bold text-white',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  ) : null;

export default function Navbar() {
  const { totalQty } = useCart();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[200] border-b border-line/80 bg-white pt-[env(safe-area-inset-top)]">
        {/* Desktop: 3 kolom (logo | menu | keranjang) dengan sisi kiri & kanan sama lebar agar menu tepat di tengah */}
        <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between gap-4 px-4 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:px-8">
          <Link to="/" className="block h-8 w-[84px] shrink-0 lg:h-10 lg:w-[104px]" aria-label={`${STORE.name} – beranda`}>
            {/* logo-header.webp = logo.png diperkecil (420 px, ±10 KB) khusus untuk tampilan kecil */}
            <img src="/logo-header.webp" alt={`${STORE.name} – ${STORE.tagline}`} className="size-full object-contain object-left" />
          </Link>
          {/* Header HP hanya logo; pencarian ada di Katalog dan keranjang di tab bawah. */}
          <nav className="hidden gap-1 lg:flex" aria-label="Menu utama">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cn('rounded-full px-4 py-2 text-[15px] font-medium transition', isActive ? 'bg-sky text-navy' : 'text-muted hover:bg-sky-soft hover:text-navy')
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden justify-end lg:flex">
            <NavLink
              to="/keranjang"
              aria-label={`Keranjang, ${totalQty} produk`}
              className={({ isActive }) =>
                cn(
                  'relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold transition',
                  isActive ? 'bg-navy text-white' : 'bg-sky-soft text-navy hover:bg-sky-soft-hover',
                )
              }
            >
              <FiShoppingBag aria-hidden /> Keranjang
              <CartBadge count={totalQty} className="-top-1.5 -right-1.5" />
            </NavLink>
          </div>
        </div>
      </header>

      {!hidesTabBar(pathname) && (
        <nav
          className="fixed inset-x-3 bottom-[calc(8px+env(safe-area-inset-bottom))] z-[200] mx-auto max-w-[520px] rounded-[30px] border border-line/70 bg-white p-1.5 shadow-[0_10px_30px_rgb(54_69_79/0.16),0_2px_6px_rgb(54_69_79/0.06)] lg:hidden print:hidden"
          aria-label="Menu bawah"
        >
          <div className="grid h-[60px] grid-cols-5 gap-0.5">
            {TABS.map(({ to, label, icon: Icon, end, cart }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-col items-center justify-center gap-1 rounded-[24px] text-[10.5px] leading-none transition-colors duration-200',
                    isActive ? 'bg-sky-soft font-semibold text-navy' : 'font-medium text-subtle active:bg-bg',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('relative grid place-items-center text-[22px] transition-transform duration-200', isActive && 'scale-105 text-link')}>
                      <Icon aria-hidden strokeWidth={isActive ? 2.4 : 2} />
                      {cart && <CartBadge count={totalQty} className="-top-2 -right-3" />}
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
