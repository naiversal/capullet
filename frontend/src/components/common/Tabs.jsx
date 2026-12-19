import { useRef } from 'react';
import { chip, cn, noScrollbar } from '../../utils/ui';

/** id tab untuk dipakai panel di aria-labelledby. */
export const tabId = (idPrefix, key) => `${idPrefix}-tab-${key || 'semua'}`;

/**
 * Deretan tab (gaya chip) yang mengikuti pola tab ARIA:
 * - hanya tab aktif yang masuk urutan Tab; panah kiri/kanan, Home, End berpindah antar-tab;
 * - tiap tab terhubung ke panelnya (`panelId`) lewat aria-controls;
 * - di HP deretannya bisa digeser sendiri, jadi halaman tidak ikut melebar di layar sempit.
 * `activateOnFocus=false`: panah hanya memindah fokus, tab dipilih dengan Enter/Spasi
 * (dipakai bila pindah tab bisa memunculkan konfirmasi, mis. perubahan belum disimpan).
 */
export function TabList({ items, value, onChange, label, idPrefix, panelId, activateOnFocus = true, className = '' }) {
  const refs = useRef([]);
  const selectedIndex = Math.max(0, items.findIndex((it) => it.key === value));

  const onKeyDown = (e) => {
    const current = refs.current.indexOf(document.activeElement);
    if (current < 0) return;
    const last = items.length - 1;
    const next = { ArrowRight: current === last ? 0 : current + 1, ArrowLeft: current === 0 ? last : current - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const el = refs.current[next];
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // tab di luar layar (HP) ikut tergulir
    if (activateOnFocus) onChange(items[next].key);
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      // py-1: ruang untuk garis fokus keyboard (kontainer yang bisa digeser memotong outline)
      className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-1', noScrollbar, className)}
    >
      {items.map((it, i) => (
        <button
          key={it.key || 'semua'}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={tabId(idPrefix, it.key)}
          aria-selected={i === selectedIndex && it.key === value}
          aria-controls={panelId}
          tabIndex={i === selectedIndex ? 0 : -1}
          className={chip(it.key === value)}
          onClick={() => onChange(it.key)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
