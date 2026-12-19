/**
 * Pratinjau slug di form admin – aturannya sama dengan backend (config/helpers.js → slugify).
 * Slug sebenarnya dibuat server (dibuat unik, mis. keripik-2 bila sudah dipakai).
 */
export const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Pratinjau slug yang akan disimpan server (sama dengan backend uniqueSlug): slug angka saja diberi
 * awalan nama tabel, dan bila sudah dipakai diberi nomor (keripik → keripik-2).
 * `taken` = daftar slug yang sudah ada.
 */
export function previewSlug(text, taken = [], table = 'produk') {
  let base = slugify(text);
  if (!base) return '';
  if (/^\d+$/.test(base)) base = `${table}-${base}`;
  const used = new Set(taken);
  let slug = base;
  for (let n = 2; used.has(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

/** Alamat publik produk & katalog per kategori (pakai slug; ID sebagai cadangan). */
export const productPath = (p) => `/produk/${p?.slug || p?.id || p?.productId}`;
export const categoryPath = (c) => `/produk?kategori=${encodeURIComponent(c?.slug || c?.id)}`;
