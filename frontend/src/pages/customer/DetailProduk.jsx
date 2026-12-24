import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiChevronRight, FiShoppingCart, FiArrowLeft, FiPackage } from 'react-icons/fi';
import { productApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useNoIndex, usePageDescription, usePageTitle } from '../../utils/pageTitle';
import { productSchema, useStructuredData } from '../../utils/structuredData';
import { useCart } from '../../components/customer/CartContext';
import { useToast } from '../../components/common/ToastContext';
import ProductImage from '../../components/customer/ProductImage';
import ProductCard from '../../components/customer/ProductCard';
import { FryOptions } from '../../components/customer/AddToCart';
import { Page, Section, SectionHead } from '../../components/customer/PublicUI';
import { QuantityInput } from '../../components/common/Form';
import { Loader, ErrorState, EmptyState } from '../../components/common/Feedback';
import { formatRupiah } from '../../utils/format';
import { useFloatingBarSpace } from '../../utils/floatingBar';
import { btn, cn, eyebrow, hScroll, iconBtn, priceText, tag } from '../../utils/ui';
import { categoryPath } from '../../utils/slug';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, qtyOf } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [fried, setFried] = useState(false);

  // /produk/<slug> atau /produk/<id> (link lama). Setelah dimuat lewat ID, alamat diganti ke slug
  // tanpa memuat ulang data (fetchKey tetap sama).
  const loadedVia = useRef(null);
  const fetchKey = loadedVia.current && id === loadedVia.current.slug ? loadedVia.current.key : id;
  const product = useFetch(() => productApi.get(fetchKey), [fetchKey]);
  useEffect(() => {
    const slug = product.data?.slug;
    if (slug && id !== slug) {
      loadedVia.current = { key: fetchKey, slug };
      navigate(`/produk/${slug}`, { replace: true });
    }
  }, [product.data?.slug, id, fetchKey, navigate]);
  usePageTitle(product.data?.name);
  // SEO: deskripsi produk di hasil pencarian, data harga/stok untuk Google, produk terhapus tidak diindeks
  const p0 = product.data;
  usePageDescription(p0 && (p0.description || `${p0.name} dari Capullet Samarinda – ${p0.categoryName}. Pesan mudah lewat WhatsApp.`));
  useStructuredData('produk', p0 ? productSchema(p0) : null);
  useNoIndex(product.error?.status === 404);
  const related = useFetch(
    () => (product.data ? productApi.list({ category: product.data.categorySlug || product.data.categoryId, sort: 'popular' }) : Promise.resolve([])),
    [product.data?.categorySlug, product.data?.categoryId],
  );

  // bar "Tambah ke keranjang" melayang di HP → beri ruang di bawah footer agar tautannya tidak tertutup
  const barRef = useRef(null);
  useFloatingBarSpace(barRef, Boolean(product.data));

  if (product.loading) return <Loader page />;
  // 404 = produk sudah dihapus / alamat salah → "Coba lagi" tidak ada gunanya, arahkan ke katalog
  if (product.error?.status === 404)
    return (
      <Page>
        <EmptyState
          icon={FiPackage}
          title="Produk ini sudah tidak tersedia"
          text="Mungkin produknya sudah dihapus atau alamatnya salah. Lihat produk lain di katalog."
          action={
            <Link to="/katalog" className={btn('dark', 'md')}>
              Lihat katalog
            </Link>
          }
        />
      </Page>
    );
  if (product.error)
    return (
      <Page>
        <ErrorState error={product.error} onRetry={product.reload} />
      </Page>
    );

  const p = product.data;
  const inCart = qtyOf(p.id);
  const maxQty = Math.max(0, p.stock - inCart);
  const soldOut = p.stock < 1;
  const price = p.price + (fried && p.canFry ? p.fryPrice : 0);
  const relatedList = (related.data || []).filter((x) => x.id !== p.id);

  const handleAdd = (goToCart) => {
    if (maxQty < 1) {
      toast.error(`Stok tinggal ${p.stock}, semuanya sudah di keranjang`);
      return;
    }
    addItem(p, Math.min(qty, maxQty), fried);
    setQty(1);
    if (goToCart) navigate('/keranjang');
    else toast.success(`${qty} ${p.name} masuk keranjang`);
  };

  return (
    <Page className="pt-0 sm:pt-5 lg:pt-10">
      <nav className="mb-4 hidden flex-wrap items-center gap-1 text-sm text-subtle sm:flex" aria-label="Breadcrumb">
        <Link to="/produk" className="text-subtle hover:text-link">
          Katalog
        </Link>
        <FiChevronRight />
        <Link to={categoryPath({ slug: p.categorySlug, id: p.categoryId })} className="text-subtle hover:text-link">
          {p.categoryName}
        </Link>
        <FiChevronRight />
        <span className="font-semibold text-link">{p.name}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-2 lg:gap-12 [&>*]:min-w-0">
        {/* Foto – penuh selebar layar di HP */}
        <div className="relative -mx-4 aspect-square overflow-hidden bg-sky-soft sm:mx-0 sm:aspect-[4/3] sm:rounded-3xl lg:aspect-square">
          <ProductImage product={p} priority sizes="(min-width: 1024px) 560px, 100vw" />
          {/* Tombol kembali melayang (HP): menempel di bawah navbar, tetap terlihat saat halaman di-scroll */}
          <button
            type="button"
            className={iconBtn('fixed top-[calc(56px+env(safe-area-inset-top)+12px)] left-3 z-[140] border border-line/60 bg-white/90 shadow-soft backdrop-blur-sm sm:hidden')}
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/produk'))}
            aria-label="Kembali"
          >
            <FiArrowLeft />
          </button>
          {p.isBestSeller && <span className={cn(tag, 'absolute top-4 right-4 sm:top-4 sm:left-4 sm:right-auto')}>Terlaris</span>}
        </div>

        <div className="lg:py-2">
          <p className={eyebrow}>{p.categoryName}</p>
          <h1 className="mt-1 font-display text-[28px] leading-tight font-bold lg:text-[40px]">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className={cn(priceText, 'text-[26px] lg:text-[32px]')}>{formatRupiah(price)}</p>
            <p
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold',
                soldOut ? 'bg-danger-soft text-danger' : p.stock <= 5 ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success',
              )}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {soldOut ? 'Stok habis' : `Sisa ${p.stock}`}
            </p>
            {p.sold > 0 && <p className="text-[13px] text-muted">{p.sold} terjual</p>}
          </div>
          <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-muted lg:text-base">{p.description}</p>

          {p.canFry && !soldOut && (
            <div className="mt-6">
              <p className="mb-2.5 text-[15px] font-semibold">Penyajian</p>
              <FryOptions product={p} value={fried} onChange={setFried} />
            </div>
          )}

          {inCart > 0 && (
            <p className="mt-4 text-sm text-muted">
              {inCart} item sudah di{' '}
              <Link to="/keranjang" className="font-semibold text-link">
                keranjang
              </Link>
              .
            </p>
          )}

          {/* Bar aksi – di HP berupa pil melayang setinggi tab bawah (74px) di halaman lain, biasa di desktop */}
          {!soldOut && (
            <div
              ref={barRef}
              className="fixed inset-x-3 bottom-[calc(8px+env(safe-area-inset-bottom))] z-[150] mx-auto max-w-[520px] rounded-[30px] border border-line/70 bg-white p-[11px] shadow-[0_10px_30px_rgb(54_69_79/0.16),0_2px_6px_rgb(54_69_79/0.06)] lg:static lg:mx-0 lg:mt-8 lg:max-w-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
            >
              <div className="flex items-center gap-1.5 lg:gap-3">
                <QuantityInput size="lg" value={Math.min(qty, Math.max(1, maxQty))} onChange={setQty} max={Math.max(1, maxQty)} />
                <button
                  type="button"
                  className={btn('soft', 'lg', 'w-12 shrink-0 px-0 lg:w-auto lg:flex-1 lg:px-6')}
                  onClick={() => handleAdd(false)}
                  disabled={maxQty < 1}
                  aria-label="Tambah ke keranjang"
                >
                  <FiShoppingCart /> <span className="hidden lg:inline">Keranjang</span>
                </button>
                {/* HP sangat sempit (<360px): teks dipendekkan jadi "Beli" agar tidak terpotong */}
                <button
                  type="button"
                  className={btn('dark', 'lg', 'min-w-0 flex-1 max-[359px]:px-3')}
                  onClick={() => handleAdd(true)}
                  disabled={maxQty < 1}
                  aria-label="Beli sekarang"
                >
                  <span className="max-[359px]:hidden">Beli sekarang</span>
                  <span className="min-[360px]:hidden">Beli</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {relatedList.length > 0 && (
        <Section>
          <SectionHead title="Mungkin kamu suka" to={categoryPath({ slug: p.categorySlug, id: p.categoryId })} linkLabel="Lihat semua" />
          <div className={cn(hScroll, 'sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4')} role="region" aria-label="Produk serupa" tabIndex={0}>
            {relatedList.slice(0, 4).map((x) => (
              <ProductCard key={x.id} product={x} className="w-[44vw] max-w-[220px] sm:w-auto sm:max-w-none" />
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}
