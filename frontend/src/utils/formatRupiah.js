/** Format angka & mata uang Rupiah (id-ID). */
const rupiahFmt = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  // minimum harus ikut 0: Rupiah bawaannya 2 angka desimal, dan di browser lama (Safari / WebView Android lama)
  // kombinasi "minimal 2, maksimal 0" membuat Intl.NumberFormat melempar RangeError → seluruh web kosong
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatRupiah = (value) => rupiahFmt.format(Number(value) || 0);

export const formatNumber = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);

/** Rupiah ringkas untuk sumbu grafik: 1.250.000 -> "1,3 jt" */
export const formatRupiahShort = (value) => {
  const raw = Number(value) || 0;
  const sign = raw < 0 ? '-' : ''; // mis. laba negatif di grafik
  const n = Math.abs(raw);
  if (n >= 1_000_000) return `${sign}${(n / 1_000_000).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `${sign}${(n / 1_000).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} rb`;
  return `${sign}${n}`;
};
