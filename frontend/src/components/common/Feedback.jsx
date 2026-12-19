import { FiInbox, FiAlertCircle, FiRefreshCw } from 'react-icons/fi';
import { BADGE_TONE, btn, cn } from '../../utils/ui';

export const Spinner = () => <span className="size-8 animate-spin rounded-full border-3 border-sky-soft border-t-link" aria-hidden />;

const State = ({ children }) => <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">{children}</div>;
const StateIcon = ({ icon: Icon, danger }) => (
  <span className={cn('mb-1.5 grid size-16 place-items-center rounded-full text-[28px]', danger ? 'bg-danger-soft text-danger' : 'bg-sky-soft text-link')}>
    <Icon />
  </span>
);
const StateText = ({ children }) => <p className="mb-2 max-w-80 text-sm text-muted">{children}</p>;

/**
 * `page`: loader pengganti satu halaman penuh – diberi tinggi minimum agar footer tidak ikut
 * tampil lalu "melompat" ke bawah begitu data datang (mengurangi pergeseran tata letak / CLS).
 */
export const Loader = ({ text = 'Memuat…', page = false }) => (
  <div className={page ? 'flex min-h-[70vh] flex-col justify-center' : undefined}>
    <State>
      <Spinner />
      <StateText>{text}</StateText>
    </State>
  </div>
);

export const EmptyState = ({ icon = FiInbox, title = 'Belum ada data', text, action }) => (
  <State>
    <StateIcon icon={icon} />
    <h2 className="font-display text-lg font-bold">{title}</h2>
    {text && <StateText>{text}</StateText>}
    {action}
  </State>
);

export const ErrorState = ({ error, onRetry }) => (
  <State>
    <StateIcon icon={FiAlertCircle} danger />
    <h2 className="font-display text-lg font-bold">Data gagal dimuat</h2>
    <StateText>{error?.message || 'Cek koneksi internet, lalu coba lagi.'}</StateText>
    {onRetry && (
      <button type="button" className={btn('outline', 'sm')} onClick={onRetry}>
        <FiRefreshCw /> Coba lagi
      </button>
    )}
  </State>
);

/** tone: success | warning | danger | info | dark | purple | neutral */
export const Badge = ({ tone = 'neutral', children, icon: Icon, dot = true }) => (
  <span className={cn('inline-flex items-center gap-[5px] whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold', BADGE_TONE[tone])}>
    {Icon ? <Icon aria-hidden className="text-[11px]" /> : dot && <span className="size-1.5 rounded-full bg-current" />}
    {children}
  </span>
);


/** Judul kartu dengan ikon kecil (Trend Penjualan, Status Pesanan). */
export const CardTitle = ({ icon: Icon, title, subtitle, action }) => (
  <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
    <div className="flex items-center gap-2.5">
      {Icon && (
        <span className="grid size-[30px] place-items-center rounded-[9px] bg-sky-soft text-[15px] text-link">
          <Icon />
        </span>
      )}
      <div>
        <h2 className="text-sm font-extrabold">{title}</h2>
        {subtitle && <small className="block text-xs text-subtle">{subtitle}</small>}
      </div>
    </div>
    {action}
  </div>
);
