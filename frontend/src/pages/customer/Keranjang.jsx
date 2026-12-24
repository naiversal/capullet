import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiShoppingCart, FiUser, FiPhone, FiMapPin, FiShoppingBag, FiTruck, FiCreditCard, FiAlertTriangle, FiMessageCircle } from 'react-icons/fi';
import { LuQrCode, LuBanknote } from 'react-icons/lu';
import { useCart } from '../../components/customer/CartContext';
import { useToast } from '../../components/common/ToastContext';
import { productApi, orderApi } from '../../services';
import ProductImage from '../../components/customer/ProductImage';
import { QuantityInput, Field } from '../../components/common/Form';
import { EmptyState } from '../../components/common/Feedback';
import { ConfirmDialog } from '../../components/common/Modal';
import Honeypot from '../../components/common/Honeypot';
import { formatRupiah, isValidPhone } from '../../utils/format';
import { orderWaLink } from '../../utils/formatLinkWhatsApp';
import { useContent } from '../../services/contentService';
import { Page, PageHead } from '../../components/customer/PublicUI';
import { useFloatingBarSpace } from '../../utils/floatingBar';
import { isStandalone } from '../../utils/installApp';
import { btn, card, cn, inputBare, inputCls, inputIconWrap, linkChev, optionCard, priceText, radioDot } from '../../utils/ui';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';
import { productPath } from '../../utils/slug';

const FORM_KEY = 'capullet_checkout_form';
const DELIVERY = [
  { value: 'pickup', label: 'Ambil sendiri', note: 'Gratis', icon: FiShoppingBag },
  { value: 'kurir', label: 'Kurir', note: 'Ongkir menyusul', icon: FiTruck },
];
const PAYMENT = [
  { value: 'qris', label: 'QRIS', icon: LuQrCode },
  { value: 'transfer', label: 'Transfer bank', icon: FiCreditCard },
  { value: 'cash', label: 'Tunai', note: 'Saat ambil', icon: LuBanknote },
];

/**
 * Use case: Kelola Keranjang + Buat Pesanan + Checkout ke WhatsApp
 * (satu halaman sesuai desain Figma "06 · Keranjang").
 */
export default function CartPage() {
  const { items, updateQty, removeItem, clearCart, totalPrice, totalQty, syncWithProducts, hasUnavailable } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const placed = useRef(false);
  const content = useContent();
  const [form, setForm] = useState(() => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(FORM_KEY) || '{}');
    } catch {
      /* abaikan */
    }
    return {
      customerName: saved.customerName || '',
      phone: saved.phone || '',
      deliveryMethod: saved.deliveryMethod || 'pickup',
      address: saved.address || '',
      paymentMethod: 'qris',
      note: '',
    };
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  // produk yang menunggu konfirmasi hapus (dari tombol hapus atau jumlah dikurangi ke 0)
  const [removing, setRemoving] = useState(null);

  const confirmRemove = () => {
    removeItem(removing.key);
    toast.info(`${removing.name} dihapus dari keranjang`);
    setRemoving(null);
  };

  // Perbarui harga & stok terbaru dari server
  useEffect(() => {
    productApi
      .list()
      .then(syncWithProducts)
      .catch(() => {});
  }, [syncWithProducts]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const [website, setWebsite] = useState(''); // honeypot anti-bot
  // bar "Pesan via WhatsApp" melayang di HP → beri ruang di bawah footer agar tautannya tidak tertutup
  const barRef = useRef(null);
  useFloatingBarSpace(barRef, items.length > 0);

  if (!items.length && !placed.current) {
    return (
      <Page>
        <PageHead title="Keranjang" subtitle="Ringkasan pesanan & detail pemesanan" />
        <EmptyState
          icon={FiShoppingCart}
          title="Keranjang masih kosong"
          text="Yuk, pilih camilan dulu!"
          action={
            <Link to="/produk" className={btn('dark')}>
              Lihat katalog
            </Link>
          }
        />
      </Page>
    );
  }

  const validate = () => {
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'Isi nama kamu';
    if (!isValidPhone(form.phone)) errs.phone = 'Cek lagi nomor WhatsApp-mu, mis. 0812…';
    if (form.deliveryMethod === 'kurir' && form.address.trim().length < 10) errs.address = 'Tulis alamat lebih lengkap';
    setErrors(errs);
    focusFirstInvalid();
    return !Object.keys(errs).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (hasUnavailable) {
      toast.error('Hapus produk yang habis dulu');
      return;
    }
    if (!validate()) {
      toast.error('Lengkapi data pemesan dulu');
      return;
    }
    setSubmitting(true);
    // Buka tab lebih dulu (sinkron dengan klik) supaya tidak diblokir pop-up blocker.
    // Kecuali di aplikasi yang ter-install (PWA): di iPhone, tab kosong dari window.open bisa tertinggal
    // tanpa pernah membuka WhatsApp → di sana WhatsApp dibuka langsung setelah pesanan tersimpan.
    const standalone = isStandalone();
    const waWindow = standalone ? null : window.open('', '_blank');
    try {
      const order = await orderApi.create({
        ...form,
        website, // honeypot anti-bot (kosong untuk pembeli asli)
        items: items.map((it) => ({ productId: it.productId, qty: it.qty, fried: it.fried })),
      });
      const url = orderWaLink(order, content.whatsapp);
      if (waWindow) waWindow.location.href = url;
      localStorage.setItem(
        FORM_KEY,
        JSON.stringify({ customerName: form.customerName, phone: form.phone, deliveryMethod: form.deliveryMethod, address: form.address }),
      );
      placed.current = true;
      clearCart();
      navigate(`/pesanan/${order.code}`, { replace: true, state: { order, waUrl: url, opened: Boolean(waWindow) || standalone } });
      // halaman "Pesanan berhasil" sudah tampil lebih dulu dan punya tombol WhatsApp sebagai cadangan
      if (standalone) window.location.href = url;
    } catch (err) {
      waWindow?.close();
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (placed.current) return null;

  return (
    <Page>
      <PageHead title="Keranjang" subtitle="Ringkasan pesanan & detail pemesanan" />

      <form className="lg:grid lg:grid-cols-[1fr_420px] lg:items-start lg:gap-6" onSubmit={submit} noValidate>
        <div>
          {hasUnavailable && (
            <div className="mb-3 flex items-center gap-2.5 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning" role="alert">
              <FiAlertTriangle /> Ada produk yang habis. Hapus dulu untuk lanjut.
            </div>
          )}

          {/* Ringkasan pesanan */}
          <div className={cn(card, 'overflow-hidden rounded-3xl')}>
            {items.map((it, i) => (
              <div key={it.key} className={cn('flex gap-3.5 p-4', i > 0 && 'border-t border-line-3', it.unavailable && 'opacity-75')}>
                <Link to={productPath(it)} className="size-[84px] shrink-0 overflow-hidden rounded-2xl bg-sky-soft lg:size-24">
                  <ProductImage product={it} sizes="96px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted">{it.categoryName}</p>
                      <p className="text-[15px] leading-snug font-semibold lg:text-base">{it.name}</p>
                      {it.fried && <p className="mt-0.5 inline-flex rounded-full bg-sky-soft px-2 py-0.5 text-xs font-medium text-link">Digoreng</p>}
                      {it.unavailable && <p className="mt-0.5 text-xs font-semibold text-danger">Habis</p>}
                    </div>
                    <button
                      type="button"
                      className="-mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-full border-0 bg-transparent text-lg text-subtle hover:bg-danger-soft hover:text-danger"
                      onClick={() => setRemoving(it)}
                      aria-label={`Hapus ${it.name}`}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                  {/* Layar sempit: tombol jumlah turun ke baris berikutnya (rata kanan) agar tidak terpotong */}
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
                    <span className={cn(priceText, 'text-base lg:text-lg')}>{formatRupiah(it.price)}</span>
                    {!it.unavailable && (
                      <div className="ml-auto">
                        <QuantityInput value={it.qty} min={0} max={it.stock} onChange={(q) => (q < 1 ? setRemoving(it) : updateQty(it.key, q))} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-line-3 bg-sky-soft/60 px-4 py-3.5">
              <div>
                <span className="block text-sm text-muted">Estimasi Total ({totalQty} item)</span>
                <small className="block text-xs text-subtle">Belum termasuk ongkir</small>
              </div>
              <strong className={cn(priceText, 'text-xl')}>{formatRupiah(totalPrice)}</strong>
            </div>
          </div>
          <Link to="/produk" className={cn(linkChev, 'mt-2')}>
            + Tambah camilan
          </Link>
        </div>

        <div className="lg:sticky lg:top-[92px]">
          {/* Isi data pemesan */}
          <section className="mt-6 rounded-3xl border border-line bg-white p-4 pb-1 lg:mt-0 lg:p-5 lg:pb-2">
            <h2 className="mb-4 font-display text-xl font-bold">Data pemesan</h2>
            <Field label="Nama" error={errors.customerName} htmlFor="co-name">
              <div className={inputIconWrap}>
                <FiUser aria-hidden />
                <input className={inputBare} id="co-name" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Nama lengkap" autoComplete="name" maxLength={100} />
              </div>
            </Field>
            <Field label="Nomor WhatsApp" error={errors.phone} htmlFor="co-phone">
              <div className={inputIconWrap}>
                <FiPhone aria-hidden />
                <input
                  className={inputBare}
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  placeholder="0812…"
                  autoComplete="tel"
                />
              </div>
            </Field>
            <Field label="Pengiriman">
              <OptionGroup name="delivery" options={DELIVERY} value={form.deliveryMethod} onChange={(v) => set('deliveryMethod', v)} />
            </Field>
            {form.deliveryMethod === 'kurir' && (
              <Field label="Alamat lengkap" error={errors.address} htmlFor="co-address">
                <div className={cn(inputIconWrap, 'items-start pt-3')}>
                  <FiMapPin aria-hidden />
                  <textarea
                    className={cn(inputBare, 'min-h-[52px] resize-y')}
                    id="co-address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => set('address', e.target.value)}
                    placeholder="Jalan, nomor rumah, patokan"
                  />
                </div>
              </Field>
            )}
            <Field label="Pembayaran">
              <OptionGroup name="payment" options={PAYMENT} value={form.paymentMethod} onChange={(v) => set('paymentMethod', v)} />
            </Field>
            <Field label="Catatan" optional htmlFor="co-note">
              <textarea className={inputCls} id="co-note" rows={2} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Mis. level pedas, jam ambil" maxLength={300} />
            </Field>
            <Honeypot value={website} onChange={setWebsite} />
            <p className="text-xs leading-relaxed text-muted">
              Dengan memesan, kamu setuju data di atas dipakai untuk memproses pesanan dan menghubungimu lewat WhatsApp.{' '}
              <a href="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline-offset-2 hover:underline">
                Kebijakan Privasi
              </a>
            </p>
          </section>

          {/* Bar checkout – kartu melayang tepat di atas tab bawah (pil) pada HP */}
          <div ref={barRef} className="fixed inset-x-3 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[150] mx-auto max-w-[520px] rounded-[22px] border border-line/70 bg-white px-4 py-3 shadow-[0_10px_30px_rgb(54_69_79/0.16)] lg:static lg:mx-0 lg:mt-4 lg:max-w-none lg:rounded-3xl lg:border-line lg:p-4 lg:shadow-none">
            <div className="mx-auto flex max-w-[640px] items-center gap-3 lg:max-w-none">
              <div className="shrink-0">
                <span className="block text-xs text-muted">Total</span>
                <strong className={cn(priceText, 'text-lg whitespace-nowrap')}>{formatRupiah(totalPrice)}</strong>
              </div>
              {/* Teks menyesuaikan ruang tombol (bergantung panjang total & lebar layar):
                  cukup lebar → "Pesan via WhatsApp", sempit → "Pesan" (ikon WhatsApp tetap ada) */}
              <button type="submit" className={btn('wa', 'lg', '@container min-w-0 flex-1 px-4')} disabled={submitting || hasUnavailable} aria-label="Pesan via WhatsApp">
                <span className="flex min-w-0 items-center justify-center gap-2">
                  <FiMessageCircle aria-hidden className="shrink-0" />
                  {submitting ? (
                    'Memproses…'
                  ) : (
                    <>
                      <span className="hidden whitespace-nowrap @[10.5rem]:inline">Pesan via WhatsApp</span>
                      <span className="whitespace-nowrap @[10.5rem]:hidden">Pesan</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Hapus dari keranjang?"
        message={removing ? `${removing.name}${removing.fried ? ' (digoreng)' : ''} akan dihapus dari keranjang.` : ''}
        confirmText="Hapus"
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
    </Page>
  );
}

/** Grup kartu radio (opsi pengiriman / metode pembayaran). */
function OptionGroup({ name, options, value, onChange }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-2" role="radiogroup">
      {options.map((o) => (
        <label key={o.value} className={optionCard(value === o.value)}>
          <input type="radio" className="sr-only" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className="flex items-center justify-between text-xl">
            <o.icon aria-hidden />
            <span className={radioDot(value === o.value)} />
          </span>
          <strong className="text-sm leading-tight font-semibold">{o.label}</strong>
          {o.note && <small className="text-xs text-muted">{o.note}</small>}
        </label>
      ))}
    </div>
  );
}
