import { Link } from 'react-router-dom';
import { FiChevronRight, FiArrowLeft } from 'react-icons/fi';

/** Breadcrumb "Admin > ..." */
export const Breadcrumb = ({ items, root = { label: 'Admin', to: '/admin' } }) => (
  <nav className="mb-1 flex flex-wrap items-center gap-1 text-xs text-subtle" aria-label="Jejak halaman">
    {[root, ...items].map((c, i, all) => (
      <span key={c.label} className="contents">
        {i > 0 && <FiChevronRight aria-hidden />}
        {c.to && i < all.length - 1 ? (
          <Link to={c.to} className="text-subtle hover:text-link">
            {c.label}
          </Link>
        ) : (
          <strong className="font-semibold text-link">{c.label}</strong>
        )}
      </span>
    ))}
  </nav>
);

/** Header halaman admin: breadcrumb, judul, subjudul, tombol aksi. */
export const PageHeader = ({ title, subtitle, actions, crumbs, back, onBack }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div className="flex min-w-0 items-start gap-2.5">
      {back && (
        <Link
          to={back}
          // onBack (opsional): mis. tanya "Buang perubahan?" dulu sebelum kembali
          onClick={(e) => {
            if (!onBack) return;
            e.preventDefault();
            onBack();
          }}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-lg text-navy"
          aria-label="Kembali"
        >
          <FiArrowLeft />
        </Link>
      )}
      <div>
        {crumbs && <Breadcrumb items={crumbs} />}
        <h1 className="font-display text-2xl leading-tight font-bold lg:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted lg:text-sm">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex shrink-0 gap-2 print:hidden">{actions}</div>}
  </div>
);

