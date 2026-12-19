import { useEffect, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { cn } from '../../utils/ui';

/**
 * Nomor halaman yang ditampilkan: 1 … 4 5 6 … 12 (±1 di sekitar halaman aktif).
 * Layar sempit (compact): 1 … 5 … 12 – maks. 3 nomor + tanda … agar tidak meluber di HP 320px.
 */
function pageItems(page, totalPages, compact) {
  const siblings = compact ? 0 : 1;
  if (totalPages <= (compact ? 5 : 7)) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const items = [1];
  // compact: satu nomor di tengah, digeser ke 2 / N-1 saat di ujung (1 2 … 12, 1 … 5 … 12, 1 … 11 12)
  const center = compact ? Math.min(Math.max(page, 2), totalPages - 1) : page;
  const start = Math.max(2, center - siblings);
  const end = Math.min(totalPages - 1, center + siblings);
  if (start > 2) items.push('gap-start');
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < totalPages - 1) items.push('gap-end');
  items.push(totalPages);
  return items;
}

/**
 * Navigasi halaman untuk daftar panjang.
 * page dimulai dari 1. Komponen tidak tampil bila hanya ada 1 halaman.
 */
const NARROW = '(max-width: 399px)';

export default function Pagination({ page, pageSize, total, onChange, label = 'data' }) {
  const [compact, setCompact] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const onChangeMq = (e) => setCompact(e.matches);
    mq.addEventListener('change', onChangeMq);
    return () => mq.removeEventListener('change', onChangeMq);
  }, []);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const navBtn = 'grid size-10 place-items-center rounded-[10px] border border-line-2 bg-white text-base text-navy transition hover:border-navy disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line-2';

  return (
    <nav className="flex flex-col items-center justify-between gap-3 px-1 py-3 sm:flex-row" aria-label={`Halaman ${label}`}>
      <p className="text-xs text-muted">
        Menampilkan <strong className="text-navy">{from}–{to}</strong> dari <strong className="text-navy">{total}</strong> {label}
      </p>
      <div className="flex items-center gap-1.5">
        <button type="button" className={navBtn} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Halaman sebelumnya">
          <FiChevronLeft />
        </button>
        {pageItems(page, totalPages, compact).map((p) =>
          typeof p === 'number' ? (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'h-10 min-w-10 rounded-[10px] px-2 text-[13px] font-semibold tabular-nums transition',
                p === page ? 'bg-navy text-white' : 'border border-line-2 bg-white text-navy hover:border-navy',
              )}
            >
              {p}
            </button>
          ) : (
            <span key={p} className="px-1 text-subtle" aria-hidden>
              …
            </span>
          ),
        )}
        <button type="button" className={navBtn} onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Halaman berikutnya">
          <FiChevronRight />
        </button>
      </div>
    </nav>
  );
}
