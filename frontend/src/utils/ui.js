/**
 * Kumpulan class Tailwind yang dipakai berulang (tombol, input, kartu, chip, badge).
 * Disimpan di satu tempat supaya tampilan konsisten dengan desain Figma "asah".
 */
export const cn = (...classes) => classes.flat().filter(Boolean).join(' ');

/* Kelompok utilitas yang saling menimpa, mis. h-11 (bawaan) vs h-9 (tambahan) */
const GROUPS = [
  [/^h-/, 'h'],
  [/^min-h-/, 'minh'],
  [/^w-/, 'w'],
  [/^max-w-/, 'maxw'],
  [/^size-/, 'size'],
  [/^rounded(-|$)/, 'rounded'],
  [/^px-/, 'px'],
  [/^py-/, 'py'],
  [/^p-/, 'p'],
  [/^gap-/, 'gap'],
  [/^text-(\[\d|xs$|sm$|base$|lg$|xl$|\dxl$)/, 'fs'],
  [/^bg-/, 'bg'],
  [/^(relative|absolute|fixed|sticky|static)$/, 'pos'],
  [/^pt-/, 'pt'],
  [/^pb-/, 'pb'],
];
const groupOf = (cls) => {
  const i = cls.lastIndexOf(':');
  const variant = i >= 0 ? cls.slice(0, i + 1) : '';
  const name = i >= 0 ? cls.slice(i + 1) : cls;
  const hit = GROUPS.find(([re]) => re.test(name));
  return hit ? variant + hit[1] : null;
};
/** Gabungkan class bawaan dengan tambahan; tambahan menang bila mengatur hal yang sama. */
export const merge = (base, extra = '') => {
  if (!extra) return base;
  const taken = new Set(extra.split(/\s+/).map(groupOf).filter(Boolean));
  return cn(base.split(/\s+/).filter((c) => !taken.has(groupOf(c))).join(' '), extra);
};

/* ---------- tombol ---------- */
const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-full border border-transparent font-semibold leading-none whitespace-nowrap no-underline transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:text-[1.1em]';
const BTN_SIZE = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
};
const BTN_VARIANT = {
  primary: 'bg-sky text-navy hover:bg-sky-hover',
  dark: 'bg-navy text-white hover:bg-navy-2',
  soft: 'bg-sky-soft text-link hover:bg-sky-soft-hover',
  dangerSoft: 'bg-danger-soft text-danger hover:bg-[#fbdada]',
  danger: 'bg-danger text-white hover:bg-[#cc3b3b]',
  outline: 'border-line-2 bg-white text-navy hover:border-navy',
  ghost: 'bg-transparent text-muted hover:bg-sky-soft hover:text-navy',
  wa: 'bg-wa text-white hover:bg-wa-dark',
  glass: 'bg-white/12 text-white hover:bg-white/20',
};
/** btn('dark' | 'primary' | 'soft' | 'dangerSoft' | 'danger' | 'outline' | 'ghost' | 'wa' | 'glass', 'sm' | 'md' | 'lg', extra) */
export const btn = (variant = 'dark', size = 'md', extra = '') => merge(cn(BTN_BASE, BTN_SIZE[size], BTN_VARIANT[variant]), extra);

/** Tombol ikon bulat 40px (search, keranjang, tutup). */
export const iconBtn = (extra = '') =>
  merge(
    'relative inline-grid size-10 shrink-0 place-items-center rounded-full border-0 bg-sky-soft text-lg text-navy transition hover:bg-sky-soft-hover disabled:cursor-not-allowed disabled:opacity-40',
    extra,
  );

/** Tombol ikon kotak 44px (filter, refresh captcha). */
export const squareBtn = (extra = '') =>
  merge('relative grid size-11 shrink-0 place-items-center rounded-xl border border-line-2 bg-white text-base text-navy transition hover:border-navy', extra);

/** Tombol + bulat di kartu produk (40px agar mudah disentuh). */
export const addBtn =
  'grid size-10 shrink-0 place-items-center rounded-full bg-sky text-lg text-navy transition hover:bg-sky-hover active:scale-95 disabled:cursor-not-allowed disabled:bg-line-2 disabled:text-subtle';

/** Grid produk: 2 kolom (mobile) → 3 (tablet) → 4 (desktop). */
export const productGrid = 'grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6';
/** Angka kecil di pojok tombol filter. */
export const countPill =
  'absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-[5px] text-[11px] font-bold text-white';

/* ---------- form ---------- */
// text-base (16px) di HP supaya iOS tidak zoom otomatis saat input disentuh
export const inputCls =
  'w-full min-h-12 rounded-xl border border-line-2 bg-white px-3.5 py-2.5 text-base text-navy outline-none transition placeholder:text-placeholder focus:border-link focus:ring-3 focus:ring-sky-soft lg:min-h-11 lg:text-sm';
export const selectCls = cn(inputCls, 'pr-9');
/** Pembungkus input dengan ikon di kiri (desain Figma: ikon user/phone/pin). */
export const inputIconWrap =
  'flex min-h-12 items-center gap-2.5 rounded-xl border border-line-2 bg-white px-3.5 transition focus-within:border-link focus-within:ring-3 focus-within:ring-sky-soft lg:min-h-11 [&>svg]:shrink-0 [&>svg]:text-lg [&>svg]:text-subtle';
export const inputBare = 'min-h-[46px] w-full border-0 bg-transparent p-0 text-base text-navy outline-none placeholder:text-placeholder lg:min-h-[42px] lg:text-sm';

/* ---------- permukaan ---------- */
export const card = 'rounded-card border border-line bg-white';
export const cardPad = cn(card, 'p-4');
/** Label kecil di atas judul (kategori produk, dsb). */
export const eyebrow = 'text-xs font-semibold text-link';
export const linkChev = 'inline-flex min-h-9 items-center gap-0.5 whitespace-nowrap border-0 bg-transparent p-0 text-sm font-semibold text-link [&_svg]:text-base';
export const tag = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-navy px-2.5 py-1 text-[11px] font-semibold text-white';
export const noScrollbar = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
/** Baris geser horizontal yang menembus tepi layar di HP (padding tetap sejajar konten). */
export const hScroll = cn(
  '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:scroll-px-0 lg:gap-5 lg:px-0 [&>*]:shrink-0 [&>*]:snap-start',
  noScrollbar,
);

export const chip = (active) =>
  cn(
    'inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition lg:h-9',
    active ? 'border-navy bg-navy text-white' : 'border-line-2 bg-white text-muted hover:border-navy',
  );

/** Kartu opsi radio (Ambil Sendiri / Pesan Kurir, QRIS / Transfer / Cash, Ya / Tidak). */
export const optionCard = (active, row = false) =>
  cn(
    'relative flex cursor-pointer rounded-xl bg-white transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-link',
    row ? 'flex-row items-center gap-3 px-3.5 py-3' : 'flex-col gap-1.5 p-3',
    active ? 'border-[1.5px] border-navy bg-sky-soft' : 'border border-line-2',
    active && (row ? 'px-[13.5px] py-[11.5px]' : 'p-[11.5px]'),
  );
export const radioDot = (active) =>
  cn(
    'relative size-4 shrink-0 rounded-full border-[1.5px]',
    active ? 'border-navy after:absolute after:inset-[2.5px] after:rounded-full after:bg-navy' : 'border-subtle',
  );

/* ---------- tone ---------- */
export const BADGE_TONE = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-sky-soft text-link',
  dark: 'bg-[#e9edf0] text-navy',
  purple: 'bg-purple-soft text-purple',
  neutral: 'bg-line-3 text-muted',
};
export const ICON_TONE = {
  sky: 'bg-sky text-navy',
  amber: 'bg-amber text-white',
  blue: 'bg-link text-white',
  navy: 'bg-navy text-sky',
  green: 'bg-success text-white',
  red: 'bg-danger text-white',
  orange: 'bg-mixed text-white',
  soft: 'bg-sky-soft text-link',
};
export const DOT_COLOR = {
  pending: 'bg-amber',
  dikonfirmasi: 'bg-link',
  selesai: 'bg-success',
  dibatalkan: 'bg-danger',
  positif: 'bg-success',
  belum: 'bg-neutral-dot',
  negatif: 'bg-danger',
  campuran: 'bg-mixed',
};

/** Dropdown status pesanan berwarna (kartu Pesanan): tombol + warna baris terpilih per status. */
export const STATUS_SELECT = {
  pending: { trigger: 'border-amber/60 bg-warning-soft text-warning', selected: 'bg-warning-soft', check: 'text-warning' },
  dikonfirmasi: { trigger: 'border-link/40 bg-sky-soft text-link', selected: 'bg-sky-soft', check: 'text-link' },
  selesai: { trigger: 'border-success/35 bg-success-soft text-success', selected: 'bg-success-soft', check: 'text-success' },
  dibatalkan: { trigger: 'border-danger/35 bg-danger-soft text-danger', selected: 'bg-danger-soft', check: 'text-danger' },
};

/* ---------- tipografi halaman ---------- */
export const pageTitle = 'font-display text-[26px] leading-tight font-bold tracking-[-0.01em] lg:text-[40px]';
export const pageSub = 'text-sm text-muted lg:text-base';
export const sectionTitle = 'font-display text-xl leading-tight font-bold lg:text-[28px]';
export const sectionSub = 'text-[13px] text-muted lg:text-[15px]';
/** Angka harga (Bitter, angka sejajar). */
export const priceText = 'font-display font-bold tabular-nums';

/* ---------- admin ---------- */
/** Grid kartu daftar admin: 1 kolom (mobile) → 2 (tablet) → 3 (desktop lebar). */
export const listGrid = 'grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0';
export const itemCard = 'flex min-w-0 flex-col gap-2.5 rounded-card border border-line bg-white p-2.5';
/** Tombol aksi di kartu daftar (Detail / Edit / Hapus). */
export const itemBtn = (variant) => btn(variant, 'sm', 'min-w-0 flex-1 rounded-[10px] px-2');
/** Pembungkus toolbar pencarian/filter di halaman admin. */
export const adminTools = 'mb-3 flex flex-col gap-2 lg:flex-row lg:items-center';
