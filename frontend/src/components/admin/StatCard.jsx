import { Link } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi';
import { ICON_TONE, cn } from '../../utils/ui';

/**
 * tone: sky | amber | blue | navy | green | red | orange | soft
 * to (opsional): kartu menjadi link pintas ke halaman terkait (dipakai di Dashboard).
 */
export const StatCard = ({ label, value, hint, icon: Icon, tone = 'sky', to }) => {
  const Wrapper = to ? Link : 'div';
  return (
    <Wrapper
      {...(to ? { to } : {})}
      className={cn(
        'relative flex min-w-0 flex-col gap-1 rounded-card border border-line bg-white p-3 break-inside-avoid',
        to && 'group transition hover:border-sky hover:shadow-soft focus-visible:border-sky',
      )}
    >
      {to && (
        <FiChevronRight
          aria-hidden="true"
          className="absolute top-3 right-2.5 text-lg text-subtle transition group-hover:translate-x-0.5 group-hover:text-link"
        />
      )}
      {Icon && (
        <span className={cn('mb-2 grid size-[34px] place-items-center rounded-[10px] text-[17px]', ICON_TONE[tone])}>
          <Icon />
        </span>
      )}
      <p className="font-display text-xl font-bold break-words tabular-nums lg:text-2xl">{value}</p>
      <p className="text-[13px] text-muted">{label}</p>
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </Wrapper>
  );
};

export const StatGrid = ({ children }) => <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">{children}</div>;

/** Judul seksi kecil di halaman admin ("Ringkasan", "Pesanan terbaru"). */
export const SectionTitle = ({ title, action }) => (
  <div className="mt-1 mb-2.5 flex items-center justify-between gap-2.5">
    <h2 className="font-display text-lg font-bold">{title}</h2>
    {action}
  </div>
);

