import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiFilter, FiSearch, FiMessageCircle, FiInstagram } from 'react-icons/fi';
import { productApi, categoryApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import ProductCard from '../../components/customer/ProductCard';
import { SearchBox, SortSelect, FilterPanel, CategoryChips, EMPTY_FILTERS, countActiveFilters, filtersToParams } from '../../components/customer/CategoryFilter';
import { tabId } from '../../components/common/Tabs';
import { Modal } from '../../components/common/Modal';
import { Loader, ErrorState, EmptyState } from '../../components/common/Feedback';
import { STORE } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { CtaCard, Page, PageHead, Section, ctaBtn } from '../../components/customer/PublicUI';
import { btn, countPill, productGrid, squareBtn } from '../../utils/ui';
import { waLink } from '../../utils/formatLinkWhatsApp';

/** Use case: Lihat Produk (+ extend Search, Filter, Sort) – halaman "Katalog". */
export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const content = useContent();

  // State filter disimpan di URL supaya bisa dibagikan & tombol back tetap bekerja
  const filters = useMemo(
    () => ({
      ...EMPTY_FILTERS,
      search: searchParams.get('q') || '',
      category: searchParams.get('kategori') || '',
      minPrice: searchParams.get('min') || '',
      maxPrice: searchParams.get('max') || '',
      inStock: searchParams.get('tersedia') === '1',
      sort: searchParams.get('urut') || 'popular',
    }),
    [searchParams],
  );

  const setFilters = (next) => {
    const map = {
      q: next.search,
      kategori: next.category,
      min: next.minPrice,
      max: next.maxPrice,
      tersedia: next.inStock ? '1' : '',
      urut: next.sort === 'popular' ? '' : next.sort,
    };
    const params = new URLSearchParams();
    Object.entries(map).forEach(([k, v]) => v && params.set(k, v));
    setSearchParams(params, { replace: true });
  };

  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput);

  // pencarian dari tombol search di navbar mengubah ?q= -> sinkronkan ke input
  useEffect(() => {
    setSearchInput((current) => (current.trim() === filters.search ? current : filters.search));
  }, [filters.search]);

  useEffect(() => {
    if (debouncedSearch.trim() !== filters.search) setFilters({ ...filters, search: debouncedSearch.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const queryKey = JSON.stringify(filtersToParams(filters));
  const categories = useFetch(() => categoryApi.list());
  // link lama ?kategori=<id> → rapikan alamatnya ke slug (?kategori=keripik)
  useEffect(() => {
    const match = /^\d+$/.test(filters.category) && (categories.data || []).find((c) => String(c.id) === filters.category);
    if (match?.slug) setFilters({ ...filters, category: match.slug });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.data, filters.category]);
  const products = useFetch(() => productApi.list(filtersToParams(filters)), [queryKey]);

  const activeCount = countActiveFilters(filters);
  const reset = () => {
    setSearchInput('');
    setFilters({ ...EMPTY_FILTERS, sort: filters.sort });
  };

  return (
    <Page>
      <PageHead title="Katalog" subtitle="Semua camilan favorit dalam satu tempat!" />

      {/* Toolbar menempel di bawah header saat menggulir (HP) */}
      <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-[100] -mx-4 border-b border-transparent bg-bg/95 px-4 pt-1 pb-3 backdrop-blur-md lg:static lg:mx-0 lg:flex lg:items-center lg:gap-4 lg:bg-transparent lg:px-0 lg:pb-0 lg:backdrop-blur-none">
        <div className="flex gap-2 lg:w-[400px] lg:shrink-0">
          <SearchBox value={searchInput} onChange={setSearchInput} />
          <button type="button" className={squareBtn('size-12 rounded-full lg:size-11')} onClick={() => setFilterOpen(true)} aria-label="Saring">
            <FiFilter />
            {activeCount > 0 && <span className={countPill}>{activeCount}</span>}
          </button>
        </div>
        <div className="min-w-0 pt-3 lg:pt-0">
          <CategoryChips categories={categories.data || []} value={filters.category} onChange={(category) => setFilters({ ...filters, category })} panelId="katalog-produk" />
        </div>
      </div>

      <div className="mt-2 mb-4 flex items-center justify-between gap-3 text-sm text-muted lg:mt-6 [&_strong]:font-semibold [&_strong]:text-navy">
        <span>
          Menampilkan <strong>{products.data?.length ?? 0} produk</strong>
          {filters.search && (
            <>
              {' '}
              untuk “<strong>{filters.search}</strong>”
            </>
          )}
        </span>
        <SortSelect value={filters.sort} onChange={(sort) => setFilters({ ...filters, sort })} />
      </div>

      {/* panel milik tab kategori (CategoryChips) */}
      <div id="katalog-produk" role="tabpanel" aria-labelledby={tabId('kategori', filters.category)}>
        {products.loading ? (
          <Loader page />
        ) : products.error ? (
          <ErrorState error={products.error} onRetry={products.reload} />
        ) : products.data.length === 0 ? (
          <EmptyState
            icon={FiSearch}
            title="Camilan tidak ditemukan"
            text="Coba kata lain atau hapus saringan."
            action={
              <button type="button" className={btn('outline', 'sm')} onClick={reset}>
                Hapus pencarian
              </button>
            }
          />
        ) : (
          <div className={productGrid}>
            <h2 className="sr-only">Daftar produk</h2>
            {products.data.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 2} />
            ))}
          </div>
        )}
      </div>

      <Section>
        <CtaCard title="Siap pesan?" text={content.instagram ? 'Pesan lewat WhatsApp atau Instagram.' : 'Pesan lewat WhatsApp.'}>
          <a href={waLink(`Halo ${STORE.name}, saya mau pesan.`, content.whatsapp)} target="_blank" rel="noreferrer" className={ctaBtn('primary')}>
            <FiMessageCircle /> WhatsApp
          </a>
          {content.instagram && (
            <a href={`https://instagram.com/${content.instagram}`} target="_blank" rel="noreferrer" className={ctaBtn('glass')}>
              <FiInstagram /> Instagram
            </a>
          )}
        </CtaCard>
      </Section>

      <Modal
        open={filterOpen}
        title="Saring produk"
        onClose={() => setFilterOpen(false)}
        footer={
          <>
            <button type="button" className={btn('soft')} onClick={reset}>
              Atur ulang
            </button>
            <button type="button" className={btn('dark')} onClick={() => setFilterOpen(false)}>
              Tampilkan {products.data?.length ?? ''} produk
            </button>
          </>
        }
      >
        <FilterPanel value={filters} onChange={setFilters} />
      </Modal>
    </Page>
  );
}
