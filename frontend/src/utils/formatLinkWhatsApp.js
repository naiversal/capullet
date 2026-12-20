/** Susun link wa.me (checkout pesanan & kontak) untuk WhatsApp admin Capullet. */
import { WA_NUMBER, STORE, PAYMENT_METHODS, DELIVERY_METHODS } from './config';
import { formatRupiah } from './formatRupiah';
import { normalizePhone } from './format';

/** Susun pesan pesanan yang dikirim pelanggan ke WhatsApp admin Capullet. */
export function buildOrderMessage(order) {
  const lines = [
    `Halo ${STORE.name}, saya mau pesan:`,
    '',
    `*No. Pesanan:* ${order.code}`,
    '',
    ...order.items.map((it, i) => `${i + 1}. ${it.name}${it.fried ? ' (Digoreng)' : ''} x${it.qty} = ${formatRupiah(it.subtotal)}`),
    '',
    `*Total:* ${formatRupiah(order.total)}`,
    '',
    `*Nama:* ${order.customerName}`,
    `*No. WA:* ${order.phone}`,
    `*Pengiriman:* ${DELIVERY_METHODS[order.deliveryMethod] || order.deliveryMethod}`,
  ];
  if (order.deliveryMethod === 'kurir' && order.address) lines.push(`*Alamat:* ${order.address}`);
  lines.push(`*Pembayaran:* ${PAYMENT_METHODS[order.paymentMethod] || order.paymentMethod}`);
  if (order.note) lines.push(`*Catatan:* ${order.note}`);
  if (order.deliveryMethod === 'kurir') lines.push('_Ongkir menyusul._');
  lines.push('', 'Mohon konfirmasi stok dan totalnya ya. Terima kasih!');
  return lines.join('\n');
}

export const waLink = (text, number) =>
  `https://wa.me/${normalizePhone(number || WA_NUMBER)}?text=${encodeURIComponent(text)}`;

/** Link checkout ke WhatsApp admin; `number` diambil dari Kelola Konten (fallback .env). */
export const orderWaLink = (order, number) => waLink(buildOrderMessage(order), number || WA_NUMBER);

/** Link chat admin -> pelanggan (dipakai di panel admin). */
export const customerWaLink = (order) =>
  waLink(`Halo ${order.customerName}, terkait pesanan ${STORE.name} nomor ${order.code}...`, order.phone);

/**
 * Nomor WhatsApp → tampilan rapi untuk pembeli: "6282251004290" → "+62 822-5100-4290".
 * Selalu dibentuk dari nomor penerima pesanan, jadi nomor yang dilihat pembeli tidak mungkin
 * berbeda dengan nomor tujuan chat. Terima juga awalan 0 / 8 / +62.
 */
export function formatPhoneDisplay(number) {
  let digits = String(number || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  if (!digits.startsWith('62')) return `+${digits}`; // nomor luar negeri: tampilkan apa adanya
  const local = digits.slice(2);
  // kode operator (3 digit) lalu kelompok 4 digit; sisa ≤ 5 digit di kelompok terakhir
  const parts = [local.slice(0, 3)];
  let rest = local.slice(3);
  while (rest.length > 5) {
    parts.push(rest.slice(0, 4));
    rest = rest.slice(4);
  }
  if (rest) parts.push(rest);
  return `+62 ${parts.join('-')}`;
}
