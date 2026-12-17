import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
import { cn } from '../../utils/ui';

/**
 * Dropdown seragam pengganti <select> bawaan browser (menu bawaan tidak bisa diberi gaya).
 *
 * Pemakaian sama seperti <select>:
 *   <Select value={x} onChange={(e) => setX(e.target.value)} aria-label="…">
 *     <option value="">Semua</option>
 *     <option value="a">A</option>
 *   </Select>
 * atau lewat prop `options={[{ value, label, dot? }]}`.
 *
 * - `variant`: 'field' (selebar input form), 'pill' (urutkan di katalog), atau 'custom' (gaya dari `triggerClassName`).
 * - `menuTitle`: judul kecil di atas daftar pilihan (mis. "Ubah status").
 * - `dot`: class warna titik di depan pilihan (mis. 'bg-success'); `triggerDot={false}` menyembunyikannya di tombol.
 * Menu dirender di <body> dengan posisi tetap, jadi tidak terpotong modal/kartu.
 */
const TRIGGER = {
  field:
    'flex w-full min-h-12 items-center justify-between gap-2 rounded-xl border border-line-2 bg-white px-3.5 py-2.5 text-left text-base text-navy transition hover:border-subtle lg:min-h-11 lg:text-sm',
  pill: 'inline-flex h-10 items-center gap-2 rounded-full border border-line-2 bg-white pr-3 pl-4 text-sm font-medium text-navy transition hover:border-subtle',
  custom: '',
};
const OPEN_RING = 'border-link ring-3 ring-sky-soft';

const optionsFromChildren = (children) =>
  Children.toArray(children)
    .filter((c) => isValidElement(c) && c.type === 'option')
    .map((c) => ({ value: String(c.props.value ?? ''), label: c.props.children, disabled: c.props.disabled }));

export default function Select({
  value,
  onChange,
  options,
  children,
  variant = 'field',
  className = '',
  triggerClassName = '',
  menuTitle,
  triggerDot = true,
  placeholder = 'Pilih…',
  disabled = false,
  id,
  'aria-label': ariaLabel,
  name,
}) {
  const items = (options || optionsFromChildren(children)).map((o) => ({ ...o, value: String(o.value ?? '') }));
  const current = String(value ?? '');
  const selected = items.find((o) => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const listId = useId();

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 184);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    const below = window.innerHeight - r.bottom;
    const maxHeight = 320;
    // buka ke atas bila ruang di bawah tidak cukup
    const up = below < Math.min(maxHeight, items.length * 44 + 48) && r.top > below;
    setPos({ left, width, top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined, maxHeight: Math.min(maxHeight, (up ? r.top : below) - 14) });
  }, [items.length]);

  const openMenu = () => {
    if (disabled) return;
    place();
    setActive(Math.max(0, items.findIndex((o) => o.value === current)));
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) triggerRef.current?.focus();
  };
  const choose = (o) => {
    if (!o || o.disabled) return;
    close();
    if (o.value !== current) onChange?.({ target: { value: o.value, name } });
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!menuRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) close(false);
    };
    const onMove = (e) => {
      if (!menuRef.current?.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', onDoc);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) menuRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const step = (from, dir) => {
    for (let i = 1; i <= items.length; i += 1) {
      const next = (from + dir * i + items.length) % items.length;
      if (!items[next].disabled) return next;
    }
    return from;
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === 'ArrowDown') setActive((a) => step(a, 1));
    else if (e.key === 'ArrowUp') setActive((a) => step(a, -1));
    else if (e.key === 'Home') setActive(step(-1, 1));
    else if (e.key === 'End') setActive(step(items.length, -1));
    else if (e.key === 'Enter' || e.key === ' ') choose(items[active]);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.stopPropagation();
      close(e.key === 'Escape');
      return;
    } else if (e.key.length === 1) {
      // ketik huruf untuk lompat ke pilihan
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
      const hit = items.findIndex((o) => !o.disabled && String(o.label).toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div className={cn('relative min-w-0', variant === 'field' && 'w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          TRIGGER[variant],
          'cursor-pointer outline-none focus-visible:border-link focus-visible:ring-3 focus-visible:ring-sky-soft disabled:cursor-not-allowed disabled:opacity-50',
          open && variant !== 'custom' && OPEN_RING,
          triggerClassName,
        )}
      >
        <span className={cn('flex min-w-0 items-center gap-2 truncate', !selected && 'text-placeholder')}>
          {triggerDot && selected?.dot && <span className={cn('size-2 shrink-0 rounded-full', selected.dot)} aria-hidden />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <FiChevronDown aria-hidden className={cn('shrink-0 text-base opacity-70 transition-transform', open && 'rotate-180')} />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel || menuTitle}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            style={{ left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: pos.maxHeight }}
            className="animate-pop fixed z-[1000] max-w-[calc(100vw-16px)] overflow-y-auto rounded-2xl border border-line bg-white p-1.5 text-navy shadow-[0_12px_32px_rgb(54_69_79/0.16)]"
          >
            {menuTitle && <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted">{menuTitle}</p>}
            {items.map((o, i) => {
              const isSel = o.value === current;
              return (
                <div
                  key={o.value || `__${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={o.disabled || undefined}
                  onPointerEnter={() => !o.disabled && setActive(i)}
                  onClick={() => choose(o)}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors select-none lg:min-h-10',
                    isSel ? cn('font-semibold', o.selectedClass || 'bg-sky-soft') : i === active && 'bg-bg',
                    isSel && i === active && 'brightness-[0.97]',
                    o.disabled && 'cursor-not-allowed opacity-40',
                  )}
                >
                  {o.dot && <span className={cn('size-2 shrink-0 rounded-full', o.dot)} aria-hidden />}
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {isSel && <FiCheck aria-hidden className={cn('shrink-0 text-base', o.checkClass || 'text-link')} />}
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
