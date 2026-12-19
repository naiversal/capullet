import { Navigate, useLocation } from 'react-router-dom';
import { FiSmile, FiMeh, FiFrown, FiClock } from 'react-icons/fi';
import { useAuth } from './AuthContext';
import { Badge, Loader } from './Feedback';
import { ORDER_STATUS, SENTIMENT_META } from '../../utils/config';
import { toDateKey, addDays, startOfMonthKey } from '../../utils/format';
import { chip, cn, inputCls, merge, noScrollbar } from '../../utils/ui';

/** Lindungi halaman admin: wajib login (use case Login). */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Loader text="Sebentar…" />;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return children;
}

export const StatusBadge = ({ status }) => {
  const meta = ORDER_STATUS[status] || { label: status, tone: 'neutral' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
};

const SENTIMENT_ICONS = { positif: FiSmile, campuran: FiMeh, negatif: FiFrown, belum: FiClock };
export const SentimentBadge = ({ sentiment }) => {
  const meta = SENTIMENT_META[sentiment || 'belum'] || SENTIMENT_META.belum;
  return (
    <Badge tone={meta.tone} icon={SENTIMENT_ICONS[sentiment || 'belum']}>
      {meta.label}
    </Badge>
  );
};

export const DATE_PRESETS = [
  { key: '7', label: '7 hari', range: () => ({ start: toDateKey(addDays(new Date(), -6)), end: toDateKey() }) },
  { key: '30', label: '30 hari', range: () => ({ start: toDateKey(addDays(new Date(), -29)), end: toDateKey() }) },
  { key: 'month', label: 'Bulan ini', range: () => ({ start: startOfMonthKey(), end: toDateKey() }) },
];

/** Filter rentang tanggal dengan preset cepat. value: { start, end } */
export function DateRangeFilter({ value, onChange, allowEmpty = false }) {
  const activePreset = DATE_PRESETS.find((p) => {
    const r = p.range();
    return r.start === value.start && r.end === value.end;
  });
  // kolom tanggal selalu 2 kolom berdampingan (dulu turun bertumpuk di HP sempit);
  // appearance-none + rata kiri agar iOS tidak melebarkan kolom tanggal melewati kotaknya
  const dateCls = merge(
    inputCls,
    'min-w-0 appearance-none px-2.5 max-[359px]:text-sm [&::-webkit-date-and-time-value]:text-left [&::-webkit-calendar-picker-indicator]:ml-1',
  );
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
      <div className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 xl:mx-0 xl:px-0', noScrollbar)}>
        {allowEmpty && (
          <button type="button" className={chip(!value.start && !value.end)} onClick={() => onChange({ start: '', end: '' })}>
            Semua
          </button>
        )}
        {DATE_PRESETS.map((p) => (
          <button type="button" key={p.key} className={chip(activePreset?.key === p.key)} onClick={() => onChange(p.range())}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:max-w-[400px] xl:w-[360px] xl:shrink-0">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-medium text-subtle">Dari</span>
          <input className={dateCls} type="date" value={value.start} max={value.end || undefined} onChange={(e) => onChange({ ...value, start: e.target.value })} />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-medium text-subtle">Sampai</span>
          <input className={dateCls} type="date" value={value.end} min={value.start || undefined} onChange={(e) => onChange({ ...value, end: e.target.value })} />
        </label>
      </div>
    </div>
  );
}
