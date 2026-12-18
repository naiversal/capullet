import { Link, useLocation, useParams } from 'react-router-dom';
import { usePageTitle } from '../../utils/pageTitle';
import { FiCheck, FiMessageCircle } from 'react-icons/fi';
import { formatRupiah, formatDateTime } from '../../utils/format';
import { DELIVERY_METHODS, PAYMENT_METHODS, STORE } from '../../utils/config';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { Page } from '../../components/customer/PublicUI';
import { useContent } from '../../services/contentService';
import { btn, card, cn, priceText } from '../../utils/ui';

const Row = ({ label, children, total }) => (
  <div className={cn('flex justify-between gap-3 py-1 text-sm', total && 'mt-2 border-t border-dashed border-line-2 pt-3')}>
    <span className="text-muted">{label}</span>
    {total ? <strong className={cn(priceText, 'text-xl')}>{children}</strong> : <span className="text-right">{children}</span>}
  </div>
);

export default function OrderSuccessPage() {
  const { code } = useParams();
  usePageTitle(code ? `Pesanan ${code}` : null);
  const { state } = useLocation();
  const order = state?.order;
  const content = useContent();
  const waUrl = state?.waUrl || waLink(`Halo ${STORE.name}, saya ingin konfirmasi pesanan ${code}.`, content.whatsapp);

  return (
    <Page className="max-w-[560px]">
      <div className={cn(card, 'flex flex-col items-center gap-3 rounded-3xl px-5 py-8 text-center')}>
        <span className="grid size-20 place-items-center rounded-full bg-success-soft text-[38px] text-success">
          <FiCheck />
        </span>
        <h1 className="font-display text-[26px] font-bold">Pesanan dibuat!</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          No. pesanan <strong className="text-navy">{code}</strong>.{' '}
          {state?.opened
            ? 'Tekan Kirim di WhatsApp agar pesananmu diterima.'
            : 'Ketuk tombol di bawah untuk kirim pesanan lewat WhatsApp.'}
        </p>
        <a href={waUrl} target="_blank" rel="noreferrer" className={btn('wa', 'lg', 'w-full')}>
          <FiMessageCircle /> {state?.opened ? 'Buka WhatsApp lagi' : 'Pesan via WhatsApp'}
        </a>

        {order && (
          <div className="w-full rounded-2xl bg-bg p-4 text-left">
            <Row label="Tanggal">{formatDateTime(order.createdAt)}</Row>
            <Row label="Nama">{order.customerName}</Row>
            <Row label="Pengiriman">{DELIVERY_METHODS[order.deliveryMethod]}</Row>
            <Row label="Pembayaran">{PAYMENT_METHODS[order.paymentMethod]}</Row>
            <div className="mt-2 border-t border-dashed border-line-2 pt-2">
              {order.items.map((it) => (
                <Row key={`${it.productId}-${it.fried}`} label={`${it.name}${it.fried ? ' (digoreng)' : ''} × ${it.qty}`}>
                  {formatRupiah(it.subtotal)}
                </Row>
              ))}
            </div>
            <Row label="Total" total>
              {formatRupiah(order.total)}
            </Row>
          </div>
        )}
        <Link to="/produk" className={btn('ghost')}>
          Belanja lagi
        </Link>
      </div>
    </Page>
  );
}
