import { Link } from 'react-router-dom';
import { LuBanknote } from 'react-icons/lu';
import { FiShoppingCart, FiClock, FiPackage, FiChevronRight, FiUser, FiTruck, FiBarChart2, FiFileText, FiShoppingBag } from 'react-icons/fi';
import { reportApi } from '../../services';
import { useAuth } from '../../components/common/AuthContext';
import { useFetch } from '../../utils/useFetch';
import { Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { card, cn, linkChev } from '../../utils/ui';
import { StatusBadge } from '../../components/common/Shared';
import LineChart from '../../components/admin/LineChart';
import { formatRupiah, formatDate } from '../../utils/format';

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => reportApi.dashboard());
  const { user } = useAuth();

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // menu pintas: hanya 4 halaman yang paling sering dibuka
  const menu = [
    { to: '/admin/produk', icon: FiPackage, title: 'Produk', sub: `${data.totalProducts} produk` },
    { to: '/admin/belanja', icon: FiTruck, title: 'Belanja bahan', sub: `${data.totalPurchases} catatan` },
    { to: '/admin/laporan/belanja', icon: FiFileText, title: 'Laporan belanja', sub: 'Pengeluaran bahan' },
    { to: '/admin/laporan/penjualan', icon: FiBarChart2, title: 'Laporan penjualan', sub: 'Omzet & terlaris' },
  ];

  const tile = 'flex min-w-0 items-center gap-2.5 rounded-card border p-3';
  const tileIcon = 'grid size-8 shrink-0 place-items-center rounded-[9px] text-base';

  return (
    <>
      <section className="relative mb-4 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(90deg,rgb(234_247_255/0.96)_55%,rgb(234_247_255/0.75))] px-4 py-3.5">
        <div>
          <small className="text-xs font-semibold text-link">{today}</small>
          <h2 className="font-display text-2xl font-bold">Halo, Admin!</h2>
          <p className="text-[11.5px] text-muted">Ini kondisi toko hari ini.</p>
        </div>
        {/* ikon profil admin (menggantikan tombol "Buat pesanan") */}
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full bg-navy text-[22px] text-sky ring-4 ring-white"
          role="img"
          aria-label={`Profil ${user?.name || 'admin'}`}
          title={user?.name ? `${user.name}${user.email ? ` · ${user.email}` : ''}` : 'Admin'}
        >
          <FiUser />
        </span>
      </section>

      <SectionTitle
        title="Ringkasan"
        action={
          <Link to="/admin/penjualan" className={linkChev}>
            Penjualan <FiChevronRight />
          </Link>
        }
      />
      <StatGrid>
        <StatCard icon={LuBanknote} tone="navy" value={formatRupiah(data.monthRevenue)} label="Penjualan bulan ini" />
        <StatCard icon={FiTruck} tone="sky" value={formatRupiah(data.monthSpending)} label="Belanja bulan ini" />
        <StatCard icon={FiClock} tone="amber" value={data.pendingOrders} label="Menunggu konfirmasi" />
        <StatCard icon={FiShoppingBag} tone="blue" value={formatRupiah(data.todayRevenue || 0)} label="Penjualan hari ini" />
      </StatGrid>

      <div className="lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-4">
        <div>
          <SectionTitle title="Menu" />
          <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:grid-cols-2">
            {menu.map((m) => (
              <Link key={m.to} to={m.to} className={cn(tile, 'border-line bg-white text-navy hover:border-sky')}>
                <span className={cn(tileIcon, 'bg-sky-soft text-link')}>
                  <m.icon />
                </span>
                <span className="min-w-0">
                  <strong className="block text-[12.5px]">{m.title}</strong>
                  <small className="block text-[11.5px] text-muted">{m.sub}</small>
                </span>
              </Link>
            ))}
          </div>

          <div className={cn(card, 'mb-4 p-3.5')}>
            <CardTitle
              title="Omzet 7 hari"
              subtitle="dalam ribu Rp"
              action={
                <Link to="/admin/laporan/penjualan" className={linkChev}>
                  Lihat laporan <FiChevronRight />
                </Link>
              }
            />
            <LineChart data={data.last7} label="Omzet" height={170} compact />
          </div>
        </div>

        <div>
          <SectionTitle
            title="Pesanan terbaru"
            action={
              <Link to="/admin/pesanan" className={linkChev}>
                Lihat semua <FiChevronRight />
              </Link>
            }
          />
          <div className="flex flex-col gap-2">
            {data.recentOrders.length === 0 && <p className={cn(card, 'p-3 text-xs text-muted')}>Belum ada pesanan online.</p>}
            {data.recentOrders.slice(0, 3).map((o) => (
              <Link key={o.id} to="/admin/pesanan" className={cn(card, 'flex items-center gap-2.5 p-3 text-navy')}>
                <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-[15px] text-link">
                  <FiShoppingCart />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block text-[12.5px]">{o.code}</strong>
                  <small className="text-xs text-muted">
                    {o.customerName} · {formatDate(o.createdAt)}
                  </small>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <strong className="text-[12.5px]">{formatRupiah(o.total)}</strong>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </div>

          {data.lowStock.length > 0 && (
            <div className={cn(card, 'mt-4 p-3.5')}>
              <CardTitle
                title="Stok menipis"
                action={
                  <Link to="/admin/produk" className={linkChev}>
                    Atur stok <FiChevronRight />
                  </Link>
                }
              />
              {data.lowStock.map((p) => (
                <div key={p.id} className="flex justify-between border-t border-line-3 py-2.5 text-xs">
                  <span>{p.name}</span>
                  <strong className={p.stock === 0 ? 'text-danger' : 'text-warning'}>{p.stock === 0 ? 'Habis' : `Sisa ${p.stock}`}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
