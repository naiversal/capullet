import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronRight, FiCheck, FiAward, FiHeart, FiMessageCircle, FiExternalLink } from 'react-icons/fi';
import { productApi, categoryApi, reviewApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import ProductCard from '../../components/customer/ProductCard';
import ProductImage from '../../components/customer/ProductImage';
import AddToCart from '../../components/customer/AddToCart';
import ReviewModal from '../../components/customer/ReviewModal';
import { Loader, ErrorState } from '../../components/common/Feedback';
import { formatRupiah } from '../../utils/format';
import { STORE, assetUrl, imageSrcSet } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { waLink } from '../../utils/formatLinkWhatsApp';
import heroImg from '../../assets/hero-image.webp'; // 1600px WebP (sebelumnya JPG 1,9 MB)
import aboutImg from '../../assets/about-home.webp';
import { Container, CtaCard, Faq, Section, SectionHead, ctaBtn } from '../../components/customer/PublicUI';
import { btn, cn, eyebrow, hScroll, linkChev, priceText, tag } from '../../utils/ui';
import { categoryPath, productPath } from '../../utils/slug';
import { useStructuredData, websiteSchema } from '../../utils/structuredData';

const BADGES = [
  { icon: FiCheck, label: '100% Halal' },
  { icon: FiAward, label: 'Premium' },
  { icon: FiHeart, label: 'Homemade' },
];

export default function HomePage() {
  // nama situs "Capullet" di hasil pencarian Google (data WebSite hanya di beranda)
  useStructuredData('situs', websiteSchema());
  const bestSellers = useFetch(() => productApi.list({ sort: 'popular' }));
  // "Terlaris" = produk yang dicentang Terlaris oleh admin (sama dengan label di kartu produk).
  // Bila belum ada yang dicentang, tampilkan 3 produk dengan penjualan terbanyak.
  const flagged = (bestSellers.data || []).filter((p) => p.isBestSeller);
  const topSellers = flagged.length
    ? flagged
    : (bestSellers.data || []).filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 3);
  const newest = useFetch(() => productApi.list({ sort: 'newest' }));
  const categories = useFetch(() => categoryApi.list());
  const testimonials = useFetch(() => reviewApi.latest(5));
  const content = useContent();
  const [reviewOpen, setReviewOpen] = useState(false);
  const newProduct = newest.data?.[0];

  return (
    <Container>
      {/* Hero – foto produk penuh dengan tagline merek */}
      <div className="lg:mt-6 lg:grid lg:grid-cols-[1.55fr_1fr] lg:gap-6">
        <section className="relative -mx-4 flex min-h-[420px] flex-col justify-end overflow-hidden px-5 pt-24 pb-6 text-white sm:mx-0 sm:mt-4 sm:rounded-3xl lg:mt-0 lg:min-h-[520px] lg:p-12">
          <img className="absolute inset-0 size-full object-cover object-[80%_50%] scale-125 -translate-y-[6%]" src={heroImg} alt="" fetchPriority="high" />
          <div className="absolute inset-0 bg-linear-to-t from-navy-2/95 via-navy-2/55 to-navy-2/0" />
          <p className="relative text-sm font-medium text-sky">Capullet Pangan Lumintu</p>
          <h1 className="relative mt-2 font-display text-[44px] leading-[0.98] font-extrabold tracking-[-0.02em] text-white lg:text-[76px]">
            A Taste
            <br />
            To Remember.
          </h1>
          <p className="relative mt-3 max-w-[360px] text-[15px] leading-relaxed text-white/85 lg:text-lg">Keripik dan frozen food yang renyah, lezat, dan selalu segar.</p>
          <div className="relative mt-5 flex gap-2.5">
            <Link to="/produk" className={btn('primary', 'lg', 'min-w-0 flex-1 px-4 sm:flex-none sm:px-6')}>
              Lihat menu <FiArrowRight />
            </Link>
            <a
              href={waLink(`Halo ${STORE.name}, saya mau pesan.`, content.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className={btn('glass', 'lg', 'min-w-0 flex-1 px-4 backdrop-blur-sm sm:flex-none sm:px-6')}
            >
              <FiMessageCircle /> Chat kami
            </a>
          </div>
        </section>

        {/* Nilai produk + tentang singkat */}
        <div className="flex flex-col gap-5 pt-5 lg:pt-0">
          {/* Selalu sebaris: di HP sempit (<400px) ukurannya dirapatkan, di HP sangat kecil (<340px) ikon pindah ke atas teks */}
          <ul className="flex justify-between gap-x-2 rounded-2xl border border-line bg-white px-3 py-3 min-[400px]:gap-x-3 min-[400px]:px-4 min-[400px]:py-3.5 lg:justify-around">
            {BADGES.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold whitespace-nowrap max-[339px]:flex-1 max-[339px]:flex-col max-[339px]:gap-1 max-[339px]:text-[11.5px] min-[400px]:text-[13px] lg:gap-2 lg:text-sm"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sky-soft text-[13px] text-link min-[400px]:size-7 min-[400px]:text-sm">
                  <Icon aria-hidden />
                </span>
                {label}
              </li>
            ))}
          </ul>

          <Link to="/tentang" className="group hidden overflow-hidden rounded-3xl bg-white lg:flex lg:flex-1 lg:flex-col">
            <img src={aboutImg} alt="Produk minuman Capullet" className="h-48 w-full object-cover" />
            <div className="flex flex-1 flex-col gap-2 p-6">
              <p className={eyebrow}>Tentang Capullet</p>
              <h2 className="font-display text-2xl leading-tight font-bold">Cita rasa otentik, dibuat dengan hati.</h2>
              <p className="text-[15px] leading-relaxed text-muted">Keripik dan frozen food yang renyah, lezat, dan selalu segar.</p>
              <span className={cn(linkChev, 'mt-auto')}>
                Kenali kami <FiArrowRight />
              </span>
            </div>
          </Link>
        </div>
      </div>

      {/* Kategori */}
      <Section className="pt-8">
        <SectionHead title="Katalog" subtitle="Semua camilan di satu tempat" to="/produk" linkLabel="Lihat semua" />
        <div className="grid grid-cols-3 gap-3 lg:gap-6">
          {(categories.data || []).map((c) => (
            <Link key={c.id} to={categoryPath(c)} className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-sky-soft sm:aspect-[4/3]">
              {c.image ? (
                <img src={assetUrl(c.image)} srcSet={imageSrcSet(c.image)} sizes="(min-width: 1024px) 380px, 33vw" alt="" className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-105" />
              ) : (
                <span className="absolute inset-0 grid place-items-center font-display text-5xl font-bold text-sky">{c.name.charAt(0)}</span>
              )}
              <span className="absolute inset-0 bg-linear-to-t from-navy-2/85 via-navy-2/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex flex-col p-3 text-white lg:p-5">
                <strong className="font-display text-base leading-tight font-bold lg:text-2xl">{c.name}</strong>
                <span className="text-xs text-white/80 lg:text-sm">{c.productCount} menu</span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* Produk terlaris – geser di HP, grid di desktop; disembunyikan bila tidak ada */}
      {(bestSellers.loading || bestSellers.error || topSellers.length > 0) && (
      <Section>
        <SectionHead title="Terlaris" subtitle="Selalu habis duluan!" to="/produk" linkLabel="Lihat semua" />
        {bestSellers.loading ? (
          <Loader />
        ) : bestSellers.error ? (
          <ErrorState error={bestSellers.error} onRetry={bestSellers.reload} />
        ) : (
          <div className={cn(hScroll, 'lg:grid lg:grid-cols-4 lg:overflow-visible')} role="region" aria-label="Produk terlaris" tabIndex={0}>
            {topSellers.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} className="w-[44vw] max-w-[220px] lg:w-auto lg:max-w-none" />
            ))}
          </div>
        )}
      </Section>
      )}

      {/* Menu baru */}
      {newProduct && (
        <Section>
          <SectionHead title="Menu baru!" />
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-sky to-sky-2 sm:flex sm:items-stretch">
            <Link to={productPath(newProduct)} className="block aspect-[16/10] overflow-hidden sm:aspect-auto sm:w-[44%] sm:shrink-0 lg:w-[38%]">
              <ProductImage product={newProduct} sizes="(min-width: 1024px) 460px, (min-width: 640px) 44vw, 100vw" />
            </Link>
            <div className="flex flex-1 flex-col gap-2 p-5 lg:justify-center lg:p-10">
              <span className={cn(tag, 'self-start')}>Baru</span>
              <h3 className="font-display text-2xl leading-tight font-bold lg:text-[34px]">{newProduct.name}</h3>
              <p className="text-[15px] leading-relaxed text-navy/80 lg:max-w-[460px] lg:text-base">{newProduct.description}</p>
              <div className="mt-2 flex items-center justify-between gap-3 lg:justify-start lg:gap-6">
                <strong className={cn(priceText, 'text-2xl lg:text-[28px]')}>{formatRupiah(newProduct.price)}</strong>
                <AddToCart product={newProduct} variant="button" label="Tambah" />
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* Tentang singkat (HP & tablet) */}
      <Section className="lg:hidden">
        <Link to="/tentang" className="flex items-center gap-4 rounded-3xl bg-white p-3 pr-4">
          <img src={aboutImg} alt="Produk minuman Capullet" className="size-28 shrink-0 rounded-2xl object-cover" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className={eyebrow}>Tentang Capullet</p>
            <h2 className="font-display text-lg leading-tight font-bold">Cita rasa otentik, dibuat dengan hati.</h2>
            <p className="text-sm leading-snug text-muted">Keripik dan frozen food yang renyah, lezat, dan selalu segar.</p>
            <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-link">
              Kenali kami <FiArrowRight />
            </span>
          </div>
        </Link>
      </Section>

      {/* Testimoni */}
      <Section>
        <SectionHead
          title="Kata pembeli"
          subtitle="Kebahagiaan pelanggan adalah prioritas kami."
          action={
            <button type="button" className={linkChev} onClick={() => setReviewOpen(true)}>
              Tulis ulasan <FiChevronRight />
            </button>
          }
        />
        <div className={hScroll} role="region" aria-label="Ulasan pembeli" tabIndex={0}>
          {(testimonials.data || []).map((r) => (
            <figure key={r.id} className="flex w-[78vw] max-w-[300px] flex-col gap-3 rounded-2xl border border-line bg-white p-5 lg:w-[340px] lg:max-w-none">
              <p className="text-base tracking-[2px] text-star" aria-label={`${r.rating} bintang`}>
                {'★'.repeat(r.rating)}
              </p>
              <blockquote className="line-clamp-6 flex-1 text-[15px] leading-relaxed text-body" title={r.comment}>“{r.comment}”</blockquote>
              <figcaption className="flex items-center gap-2.5 border-t border-line-3 pt-3 text-sm font-semibold">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky text-sm text-navy">{r.name.charAt(0).toUpperCase()}</span>
                <span className="min-w-0">
                  <span className="block truncate">{r.name}</span>
                  <small className="block truncate text-xs font-normal text-subtle">{r.source === 'google' ? 'Ulasan Google' : 'Pembeli Capullet'}</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 flex justify-center">
          <a
            href={STORE.googleReviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-2 bg-white px-5 text-sm font-semibold text-navy transition hover:border-navy"
          >
            Lihat semua ulasan di Google Maps <FiExternalLink aria-hidden />
          </a>
        </div>
      </Section>

      {/* FAQ + "Siap pesan?": desktop sejajar – kartu dimulai di baris yang sama dengan daftar FAQ dan sama tinggi */}
      <Section>
        <div className="lg:grid lg:grid-cols-[1.2fr_1fr] lg:gap-x-8">
          <div className="lg:col-start-1 lg:row-start-1">
            <SectionHead title="FAQ" subtitle="Sering ditanyakan" />
          </div>
          <div className="lg:col-start-1 lg:row-start-2">
            <Faq />
          </div>
          <div className="pt-9 lg:col-start-2 lg:row-start-2 lg:pt-0">
          <CtaCard title="Siap pesan?" text="Pilih camilan, lalu kirim pesanan lewat WhatsApp." stack className="lg:h-full lg:justify-center">
            <Link to="/produk" className={ctaBtn('primary')}>
              Lihat katalog
            </Link>
            <Link to="/kontak" className={ctaBtn('glass')}>
              Chat kami
            </Link>
          </CtaCard>
          </div>
        </div>
      </Section>

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} onCreated={testimonials.reload} />
    </Container>
  );
}
