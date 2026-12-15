import { ICON_TONE, cn } from '../../utils/ui';

/** tone: sky | amber | blue | navy | green | red | soft */
export const StatCard = ({ label, value, hint, icon: Icon, tone = 'sky' }) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-card border border-line bg-white p-3 break-inside-avoid">
    {Icon && (
      <span className={cn('mb-2 grid size-[34px] place-items-center rounded-[10px] text-[17px]', ICON_TONE[tone])}>
        <Icon />
      </span>
    )}
    <p className="font-display text-xl font-bold break-words tabular-nums lg:text-2xl">{value}</p>
    <p className="text-[13px] text-muted">{label}</p>
    {hint && <p className="text-xs text-subtle">{hint}</p>}
  </div>
);

export const StatGrid = ({ children }) => <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">{children}</div>;

/** Judul seksi kecil di halaman admin ("Ringkasan", "Pesanan terbaru"). */
export const SectionTitle = ({ title, action }) => (
  <div className="mt-1 mb-2.5 flex items-center justify-between gap-2.5">
    <h2 className="font-display text-lg font-bold">{title}</h2>
    {action}
  </div>
);

