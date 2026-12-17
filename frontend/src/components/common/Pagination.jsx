import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { cn } from '../../utils/ui';

/** Nomor halaman yang ditampilkan: 1 … 4 5 6 … 12 (maks. ±1 di sekitar halaman aktif). */
function pageItems(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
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
export default function Pagination({ page, pageSize, total, onChange, label = 'data' }) {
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
        {pageItems(page, totalPages).map((p) =>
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
