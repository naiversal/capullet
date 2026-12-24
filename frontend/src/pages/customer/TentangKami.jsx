import { FiTarget, FiUsers, FiStar } from 'react-icons/fi';
import { Page, Section, SectionHead } from '../../components/customer/PublicUI';
import { card, cn, eyebrow, tag } from '../../utils/ui';
import { assetUrl, imageSrcSet } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { whyIcon } from '../../utils/whyCapullet';
import productImg from '../../assets/about-product.webp';
import processImg from '../../assets/proses-produksi.webp';

const prose = 'text-[15px] leading-relaxed text-muted lg:text-[17px] lg:leading-[1.7]';
const paragraphs = (text = '') => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
const cardIcon = (title = '') => (/visi/i.test(title) ? FiTarget : /misi/i.test(title) ? FiUsers : FiStar);

/** Halaman Tentang Kami – isi dari tabel tentang_kami (urutan pertama = kisah utama, sisanya kartu). */
export default function TentangKami() {
  const { about, why } = useContent();
  const [story, ...cards] = about;
  const [first, ...rest] = paragraphs(story?.content);
  return (
    <Page className="pt-0 sm:pt-5 lg:pt-10">
      <div className="relative -mx-4 flex min-h-[260px] flex-col justify-end overflow-hidden px-5 pb-6 text-white sm:mx-0 sm:rounded-3xl lg:min-h-[340px] lg:p-10">
        <img src={productImg} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-navy-2/90 via-navy-2/35 to-transparent" />
        <h1 className="relative font-display text-[34px] leading-tight font-bold text-white lg:text-[56px]">Tentang kami</h1>
        <p className="relative mt-1 text-[15px] text-white/85 lg:text-lg">Cerita di balik rasa Capullet</p>
      </div>

      <Section className="pt-8 lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-12">
        <div>
          <p className={eyebrow}>Kisah Capullet</p>
          {story?.title && <h2 className="mt-1 mb-3 font-display text-2xl leading-tight font-bold lg:text-[34px]">{story.title}</h2>}
          {first && <p className={prose}>{first}</p>}
          <div className="my-6 grid grid-cols-2 gap-3">
            {[
              [story?.image ? assetUrl(story.image) : productImg, 'Produk', 'Produk Capullet', imageSrcSet(story?.image)],
              [processImg, 'Proses Produksi', 'Proses produksi keripik'],
            ].map(([src, label, alt, srcSet]) => (
              <figure key={label} className="relative m-0 aspect-[4/5] overflow-hidden rounded-2xl sm:aspect-[4/3]">
                <img src={src} srcSet={srcSet} sizes={srcSet ? '(min-width: 1024px) 320px, 50vw' : undefined} alt={alt} className="size-full object-cover" />
                <span className={cn(tag, 'absolute top-3 left-3')}>{label}</span>
              </figure>
            ))}
          </div>
          {rest.map((p) => (
            <p key={p.slice(0, 24)} className={cn(prose, 'mt-3 first-of-type:mt-0')}>
              {p}
            </p>
          ))}
        </div>

        <div className="pt-8 lg:pt-0">
          {cards.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {cards.map((c, i) => (
                <VisionCard key={c.id} dark={i === 0} icon={cardIcon(c.title)} title={c.title} text={c.content} image={c.image} wide={cards.length % 2 === 1 && i === cards.length - 1} />
              ))}
            </div>
          )}
          <Section className="pt-9 lg:pt-10">
            <SectionHead title="Kenapa Capullet?" />
            <ul className={cn(card, 'divide-y divide-line-3 overflow-hidden rounded-2xl')}>
              {/* isi dari Konten toko → Tentang → "Kenapa Capullet?" (pengaturan_toko.keunggulan) */}
              {why.map(({ icon, title, text }, i) => {
                const Icon = whyIcon(icon);
                return (
                  <li key={`${i}-${title}`} className="flex items-center gap-3.5 px-4 py-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sky-soft text-xl text-link">
                      <Icon aria-hidden />
                    </span>
                    <span>
                      <strong className="block text-[15px] font-semibold">{title}</strong>
                      {text && <span className="text-sm text-muted">{text}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Section>
        </div>
      </Section>
    </Page>
  );
}

function VisionCard({ dark, icon: Icon, title, text, image, wide }) {
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-2xl border p-5 lg:p-6', dark ? 'border-navy bg-navy text-white' : 'border-line bg-white', wide && 'sm:col-span-2')}>
      {image && <img src={assetUrl(image)} srcSet={imageSrcSet(image)} sizes="(min-width: 1024px) 400px, 100vw" alt="" loading="lazy" className="mb-2 h-32 w-full rounded-xl object-cover" />}
      <span className={cn('mb-2 grid size-11 place-items-center rounded-full text-xl', dark ? 'bg-sky text-navy' : 'bg-sky-soft text-link')}>
        <Icon />
      </span>
      {title && <h3 className={cn('font-display text-xl font-bold', dark && 'text-white')}>{title}</h3>}
      <p className={cn('text-[15px] leading-relaxed whitespace-pre-line', dark ? 'text-foot' : 'text-muted')}>{text}</p>
    </div>
  );
}
