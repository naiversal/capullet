import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronRight, FiChevronDown } from 'react-icons/fi';
import { useContent } from '../../services/contentService';
import { btn, cn, linkChev, merge, pageSub, pageTitle, sectionSub, sectionTitle } from '../../utils/ui';

/** Pembungkus halaman publik (lebar maks 1200px, jarak tepi 16px di HP). */
export const Container = ({ className = '', children }) => <div className={merge('mx-auto w-full max-w-[1200px] px-4 lg:px-8', className)}>{children}</div>;
/** Halaman publik standar. */
export const Page = ({ className = '', children }) => <Container className={merge('pt-5 pb-4 lg:pt-10', className)}>{children}</Container>;

export const PageHead = ({ title, subtitle, children }) => (
  <div className="mb-5 flex flex-col gap-1 lg:mb-8">
    <h1 className={pageTitle}>{title}</h1>
    {subtitle && <p className={pageSub}>{subtitle}</p>}
    {children}
  </div>
);

export const Section = ({ className = '', children, ...rest }) => (
  <section className={merge('pt-9 lg:pt-16', className)} {...rest}>
    {children}
  </section>
);

export function SectionHead({ title, subtitle, to, linkLabel, action }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 lg:mb-6">
      <div className="min-w-0">
        <h2 className={sectionTitle}>{title}</h2>
        {subtitle && <p className={cn(sectionSub, 'mt-1')}>{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className={linkChev}>
          {linkLabel} <FiChevronRight />
        </Link>
      )}
      {action}
    </div>
  );
}

export const ctaBtn = (variant) => btn(variant, 'md', 'flex-1 lg:min-w-[160px] lg:flex-none');

/** Kartu ajakan gelap (Siap memesan? / Ingin berkolaborasi?). */
export function CtaCard({ title, text, icon: Icon, stack = false, className = '', children }) {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1.5 overflow-hidden rounded-3xl bg-navy p-5 text-white lg:p-9',
        !stack && 'lg:flex-row lg:items-center lg:justify-between lg:gap-8',
        className,
      )}
    >
      <span className="absolute -top-10 -right-8 size-40 rounded-full bg-sky/12" aria-hidden />
      <span className="absolute -right-2 -bottom-16 size-28 rounded-full bg-sky/8" aria-hidden />
      <div className="relative">
        {Icon && (
          <span className="mb-3 grid size-11 place-items-center rounded-full bg-sky text-xl text-navy">
            <Icon />
          </span>
        )}
        <h3 className="font-display text-xl font-bold text-white lg:text-[28px]">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-foot lg:max-w-[520px] lg:text-base">{text}</p>
      </div>
      <div className="relative flex gap-2.5 pt-3 lg:shrink-0 lg:pt-0">{children}</div>
    </div>
  );
}

/** FAQ – data dari tabel faq (Kelola Konten). */
export function Faq() {
  const { faq } = useContent();
  const [open, setOpen] = useState(-1); // semua pertanyaan tertutup saat halaman dibuka
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {faq.map(({ q, a }, i) => (
        <div key={q}>
          <button
            type="button"
            className="flex min-h-14 w-full items-center justify-between gap-3 border-0 bg-transparent px-4 py-3.5 text-left text-[15px] font-semibold lg:px-5 lg:text-base"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            {q}
            <FiChevronDown aria-hidden className={cn('shrink-0 text-lg text-subtle transition-transform', open === i && 'rotate-180 text-navy')} />
          </button>
          {open === i && <p className="-mt-1 px-4 pb-4 text-sm leading-relaxed text-muted lg:px-5 lg:text-[15px]">{a}</p>}
        </div>
      ))}
    </div>
  );
}
