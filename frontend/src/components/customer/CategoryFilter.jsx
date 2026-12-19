import { FiSearch, FiX } from 'react-icons/fi';
import Select from '../common/Select';
import { SORT_OPTIONS } from '../../utils/config';
import { chip, cn, inputCls, noScrollbar } from '../../utils/ui';

/**
 * Kontrol "Lihat Produk" – <<extend>> Search, Filter, Sort.
 * Dipakai di Katalog (pelanggan) dan Manajemen Produk (admin).
 */
export function SearchBox({ value, onChange, placeholder = 'Cari camilan…', autoFocus, inputRef }) {
  return (
    <div className="relative min-w-0 flex-1">
      <FiSearch aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-lg text-subtle" />
      <input
        className={cn(inputCls, 'pr-10 pl-10')}
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
      />
      {value && (
        <button type="button" className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full border-0 bg-transparent text-lg text-subtle" onClick={() => onChange('')} aria-label="Hapus pencarian">
          <FiX />
        </button>
      )}
    </div>
  );
}

/** Dropdown urutan bergaya teks ("Terpopuler ⌄") sesuai desain. */
export function SortSelect({ value, onChange, extraOptions = [] }) {
  return (
    <Select
      variant="pill"
      aria-label="Urutkan"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={[...SORT_OPTIONS, ...extraOptions]}
    />
  );
}

/** Chip kategori: Semua (jumlah) + tiap kategori. */
export function CategoryChips({ categories = [], value, onChange }) {
  return (
    <div className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:px-0', noScrollbar)} role="tablist" aria-label="Kategori">
      <button type="button" role="tab" aria-selected={!value} className={chip(!value)} onClick={() => onChange('')}>
        Semua
      </button>
      {categories.map((c) => (
        <button
          type="button"
          role="tab"
          key={c.id}
          aria-selected={String(value) === String(c.id)}
          className={chip(String(value) === String(c.id))}
          onClick={() => onChange(String(c.id))}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}

/** Panel filter lanjutan (dibuka dari tombol filter). */
export function FilterPanel({ value, onChange, showStatus = false }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  return (
    <div>
      <div className="mb-4">
        <h2 className="mb-2.5 text-sm font-semibold">Harga</h2>
        <div className="flex items-center gap-2">
          <input className={inputCls} type="number" min="0" inputMode="numeric" placeholder="Rp min" value={value.minPrice} onChange={(e) => set('minPrice', e.target.value)} aria-label="Harga minimum" />
          <span className="text-subtle">–</span>
          <input className={inputCls} type="number" min="0" inputMode="numeric" placeholder="Rp maks" value={value.maxPrice} onChange={(e) => set('maxPrice', e.target.value)} aria-label="Harga maksimum" />
        </div>
      </div>
      {showStatus && (
        <div className="mb-4">
          <h2 className="mb-2.5 text-sm font-semibold">Status</h2>
          <div className="flex flex-wrap gap-2">
            {[
              ['', 'Semua'],
              ['active', 'Tampil'],
              ['inactive', 'Disembunyikan'],
            ].map(([v, l]) => (
              <button type="button" key={l} className={chip(value.status === v)} onClick={() => set('status', v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="mt-1 mb-2.5 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" className="size-5 accent-navy" checked={value.inStock} onChange={(e) => set('inStock', e.target.checked)} />
        <span>Hanya yang ada stok</span>
      </label>
    </div>
  );
}

export const EMPTY_FILTERS = { search: '', category: '', minPrice: '', maxPrice: '', inStock: false, sort: 'popular', status: '' };

export const countActiveFilters = (f) => [f.minPrice, f.maxPrice, f.inStock, f.status].filter(Boolean).length;

/** Ubah state filter menjadi query parameter API */
export const filtersToParams = (f) => ({
  search: f.search,
  category: f.category,
  minPrice: f.minPrice,
  maxPrice: f.maxPrice,
  inStock: f.inStock ? 'true' : '',
  sort: f.sort,
  status: f.status,
});
