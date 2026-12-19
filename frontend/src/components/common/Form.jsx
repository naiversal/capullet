import { useId, useLayoutEffect, useRef, useState } from 'react';
import { FiMinus, FiPlus, FiStar, FiTrash2 } from 'react-icons/fi';
import { cn } from '../../utils/ui';

const CONTROL = '[role="radiogroup"], input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

/**
 * Baris isian form. `optional` menambahkan keterangan "(opsional)" di samping label.
 * Kolomnya (elemen ber-id `htmlFor`, atau isian pertama di dalamnya) otomatis diberi
 * aria-invalid & aria-describedby ke pesan error/petunjuk, agar dibacakan pembaca layar.
 */
export function Field({ label, error, hint, children, htmlFor, optional = false, className = '' }) {
  const boxRef = useRef(null);
  const autoId = useId();
  const msgId = `${htmlFor || autoId}-pesan`;
  const hasMsg = Boolean(error || hint);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const control = (htmlFor && box?.querySelector(`#${CSS.escape(htmlFor)}`)) || box?.querySelector(CONTROL);
    if (!control) return undefined;
    if (error) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    const others = (control.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== msgId);
    const ids = hasMsg ? [...others, msgId] : others;
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
    else control.removeAttribute('aria-describedby');
    return undefined;
  }, [error, hasMsg, htmlFor, msgId]);

  return (
    <div
      ref={boxRef}
      className={cn(
        'mb-4 flex flex-col gap-1.5',
        error && '[&_input]:border-danger [&_select]:border-danger [&_textarea]:border-danger [&>div]:border-danger',
        className,
      )}
    >
      {label && (
        <label className="text-[13px] font-semibold text-navy" htmlFor={htmlFor}>
          {label}
          {optional && <span className="font-normal text-subtle"> (opsional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={msgId} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={msgId} className="text-xs text-subtle">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Stepper jumlah: tombol − putih, tombol + biru (sesuai desain keranjang). */
export function QuantityInput({ value, onChange, min = 1, max = 99, size }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, Number.isNaN(v) ? min : v)));
  const lg = size === 'lg';
  // min = 0 (keranjang): saat jumlah tinggal 1, tombol kurang berubah jadi ikon hapus
  const willRemove = min === 0 && value <= 1;
  const btnCls = cn(
    'grid shrink-0 place-items-center rounded-full border-0 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35',
    lg ? 'size-11 text-lg' : 'size-9 text-base',
  );
  return (
    <div className="inline-flex items-center rounded-full border border-line-2 bg-white p-0.5">
      <button
        type="button"
        className={cn(btnCls, willRemove ? 'bg-transparent text-danger hover:bg-danger-soft' : 'bg-transparent text-navy hover:bg-bg')}
        onClick={() => set(value - 1)}
        disabled={value <= min}
        aria-label={willRemove ? 'Hapus produk' : 'Kurangi jumlah'}
      >
        {willRemove ? <FiTrash2 /> : <FiMinus />}
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          // kolom dikosongkan saat mengetik: abaikan, jangan langsung dianggap 0
          if (e.target.value !== '') set(parseInt(e.target.value, 10));
        }}
        aria-label="Jumlah"
        className={cn('[appearance:textfield] border-0 bg-transparent p-0 text-center font-semibold tabular-nums outline-none', lg ? 'h-11 w-10 text-base' : 'h-9 w-8 text-[15px]')}
      />
      <button type="button" className={cn(btnCls, 'bg-sky text-navy hover:bg-sky-hover')} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Tambah jumlah">
        <FiPlus />
      </button>
    </div>
  );
}

export function StarRating({ value = 0, count, size = 'md' }) {
  return (
    <span className={cn('inline-flex items-center gap-px text-line-2', size === 'sm' ? 'text-[11.5px]' : 'text-xs')}>
      {/* role="img" agar label "Rating x dari 5" dibaca pembaca layar (aria-label di <span> biasa diabaikan) */}
      <span role="img" aria-label={`Rating ${value} dari 5`} className="inline-flex items-center gap-px">
        {[1, 2, 3, 4, 5].map((n) => (
          <FiStar key={n} className={n <= Math.round(value) ? 'fill-star text-star' : ''} aria-hidden />
        ))}
      </span>
      {count !== undefined && <span className="ml-1 text-[11.5px] text-subtle">({count})</span>}
    </span>
  );
}

const STAR_LABELS = ['', 'Sangat buruk', 'Buruk', 'Cukup', 'Bagus', 'Sangat bagus'];

export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    // radiogroup: dibacakan sebagai pilihan "n bintang, terpilih"; bisa ditandai aria-invalid oleh <Field>
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          className={cn('grid size-11 place-items-center border-0 bg-transparent p-0 text-[28px]', n <= shown ? 'text-star [&_svg]:fill-star' : 'text-line-2')}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          aria-label={`${n} bintang`}
        >
          <FiStar />
        </button>
      ))}
      <span className="ml-1 text-[13px] text-subtle">{STAR_LABELS[shown] || 'Ketuk bintang untuk menilai'}</span>
    </div>
  );
}
