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

/** Tab bawah di HP – keranjang ada di tengah agar mudah dijangkau jempol. */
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
      <header className="fixed inset-x-0 top-0 z-[200] border-b border-line/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between gap-4 px-4 lg:h-[72px] lg:px-8">
          <Link to="/" className="block h-8 w-[84px] shrink-0 lg:h-10 lg:w-[104px]" aria-label={`${STORE.name} – beranda`}>
            <img src="/logo.png" alt={`${STORE.name} – ${STORE.tagline}`} className="size-full object-contain object-left" />
          </Link>
          {/* Header HP hanya logo; pencarian ada di Katalog dan keranjang di tab bawah. Desktop: keranjang jadi menu terakhir. */}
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
            <NavLink
              to="/keranjang"
              aria-label={`Keranjang, ${totalQty} produk`}
              className={({ isActive }) =>
                cn(
                  'relative ml-2 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold transition',
                  isActive ? 'bg-navy text-white' : 'bg-sky-soft text-navy hover:bg-sky-soft-hover',
                )
              }
            >
              <FiShoppingBag aria-hidden /> Keranjang
              <CartBadge count={totalQty} className="-top-1.5 -right-1.5" />
            </NavLink>
          </nav>
        </div>
      </header>

      {!hidesTabBar(pathname) && (
        <nav
          className="fixed inset-x-0 bottom-0 z-[200] border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden"
          aria-label="Menu bawah"
        >
          <div className="mx-auto grid h-16 max-w-[560px] grid-cols-5">
            {TABS.map(({ to, label, icon: Icon, end, cart }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn('flex flex-col items-center justify-center gap-1 text-[11px] leading-none transition', isActive ? 'font-semibold text-navy' : 'font-medium text-subtle')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('relative grid h-8 w-14 place-items-center rounded-full text-[21px] transition', isActive && 'bg-sky')}>
                      <Icon aria-hidden />
                      {cart && <CartBadge count={totalQty} className="-top-1 right-2" />}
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
