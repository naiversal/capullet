import { useEffect, useRef, useState } from 'react';
import Select from '../../components/common/Select';
import { FiTrash2, FiMessageSquare, FiStar, FiSmile, FiMeh, FiFrown, FiPieChart, FiEye, FiEyeOff, FiCpu, FiInbox, FiInfo } from 'react-icons/fi';
import { reviewApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import Pagination from '../../components/common/Pagination';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, CardTitle, Badge } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { PageHeader } from '../../components/admin/PageHeader';
import { ConfirmDialog } from '../../components/common/Modal';
import { StarRating } from '../../components/common/Form';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import StatusBreakdown from '../../components/admin/StatusBreakdown';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { SentimentBadge } from '../../components/common/Shared';
import { formatDate } from '../../utils/format';
import { btn, cardPad, cn } from '../../utils/ui';

const rowBtn = 'grid size-9 place-items-center rounded-full border-0 bg-transparent text-[17px]';

/** Use case: Lihat Ulasan dan Sentimen (tabel testimoni) */
export default function UlasanSentimen() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [sentiment, setSentiment] = useState('');
  const [source, setSource] = useState('');
  const [rating, setRating] = useState('');
  const [status, setStatus] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const q = useDebounce(search);
  const params = { search: q, sentiment, source, rating, status };
  const reviews = useFetch(() => reviewApi.list(params), [JSON.stringify(params)]);
  const [deleting, setDeleting] = useState(null);

  // pagination di sisi klien: 10 ulasan per halaman, kembali ke halaman 1 saat saringan berubah
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const listRef = useRef(null);
  const allRows = reviews.data?.reviews || [];
  const totalPages = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages); // mis. setelah hapus ulasan terakhir di halaman terakhir
  const pageRows = allRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => setPage(1), [JSON.stringify(params)]); // eslint-disable-line react-hooks/exhaustive-deps
  const goToPage = (p) => {
    setPage(p);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const summary = reviews.data?.summary;
  const pct = (n) => (summary?.total ? `${Math.round((n / summary.total) * 100)}%` : '0%');

  const toggleActive = async (r) => {
    try {
      await reviewApi.setActive(r.id, !r.isActive);
      toast.success(r.isActive ? 'Ulasan disembunyikan' : 'Ulasan ditampilkan');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const analyze = async () => {
    setAnalyzing(true);
    try {
      const res = await reviewApi.analyze();
      toast.success(res.updated ? `${res.updated} ulasan dianalisis` : 'Semua ulasan sudah dianalisis');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async () => {
    try {
      await reviewApi.remove(deleting.id);
      toast.success('Ulasan dihapus');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Ulasan' }]}
        title="Ulasan"
        subtitle="Pantau kepuasan pembeli"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={analyze} disabled={analyzing}>
            <FiCpu /> {analyzing ? 'Menganalisis…' : 'Analisis ulasan'}
          </button>
        }
      />

      {/* Ulasan baru dari website masuk tersembunyi → admin perlu meninjau & menampilkannya (tombol mata) */}
      {summary?.menungguTinjau > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-card border border-sky bg-sky-soft/60 p-4 sm:flex-row sm:items-center">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-lg text-link">
            <FiInbox aria-hidden />
          </span>
          <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-navy">
            <b>{summary.menungguTinjau} ulasan dari website belum ditampilkan.</b> Ulasan baru masuk dalam keadaan tersembunyi.
            Periksa isinya, lalu tekan ikon mata untuk menampilkannya.
          </p>
          {!(status === 'hidden' && source === 'asli') && (
            <button
              type="button"
              className={btn('dark', 'sm', 'shrink-0 self-start sm:self-auto')}
              onClick={() => {
                setStatus('hidden');
                setSource('asli');
                document.getElementById('daftar-ulasan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              Tinjau sekarang
            </button>
          )}
        </div>
      )}

      {summary && (
        <>
          <StatGrid>
            <StatCard
              icon={FiStar}
              tone="amber"
              label="Rating rata²"
              value={summary.avgRating ? `${summary.avgRating}/5` : '–'}
              hint={`${summary.total} ulasan${summary.belum ? ` · ${summary.belum} belum dianalisis` : ''}`}
            />
            <StatCard icon={FiSmile} tone="green" label="Positif" value={summary.positif} hint={pct(summary.positif)} />
            {/* campuran = satu ulasan memuat pujian sekaligus keluhan (kelas ke-3 model sentimen) */}
            <StatCard icon={FiMeh} tone="orange" label="Campuran" value={summary.campuran || 0} hint={pct(summary.campuran || 0)} />
            <StatCard icon={FiFrown} tone="red" label="Negatif" value={summary.negatif} hint={pct(summary.negatif)} />
          </StatGrid>
          <div className={cardPad}>
            <CardTitle icon={FiPieChart} title="Proporsi sentimen" />
            <StatusBreakdown
              ariaLabel="Proporsi sentimen ulasan"
              format={pct}
              items={[
                { key: 'positif', label: 'Positif', value: summary.positif },
                { key: 'campuran', label: 'Campuran', value: summary.campuran || 0 },
                { key: 'negatif', label: 'Negatif', value: summary.negatif },
                { key: 'belum', label: 'Belum dianalisis', value: summary.belum },
              ]}
            />
            {/* penjelasan istilah – dibuka bila perlu, agar kartu tetap ringkas */}
            <details className="mt-3 rounded-xl bg-bg px-3 py-2.5 text-[13px] text-muted">
              <summary className="flex cursor-pointer items-center gap-1.5 font-semibold text-navy">
                <FiInfo aria-hidden /> Apa arti sentimen & skor?
              </summary>
              <ul className="mt-2 grid list-disc gap-1 pl-5">
                <li>
                  <strong>Sentimen</strong> adalah kesan isi ulasan yang dibaca AI: <strong>positif</strong> (puas), <strong>negatif</strong> (kecewa),
                  atau <strong>campuran</strong> (ada pujian sekaligus keluhan).
                </li>
                <li>
                  <strong>Skor</strong> dari −1 sampai +1: makin mendekati +1 makin positif, makin mendekati −1 makin negatif, sekitar 0 berarti netral
                  atau campuran.
                </li>
                <li>Bila AI kurang yakin (di bawah 60%), label mengikuti rating bintang yang diberikan pembeli.</li>
                <li>
                  <strong>Contoh</strong> = ulasan data awal untuk demo, bukan dari pembeli sungguhan.
                </li>
              </ul>
            </details>
          </div>
        </>
      )}

      <div id="daftar-ulasan" className="mt-4 scroll-mt-20">
        <SectionTitle title="Semua ulasan" />
      </div>
      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="lg:w-[360px] lg:shrink-0">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari ulasan…" />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2 lg:grid-cols-4">
          <Select value={sentiment} onChange={(e) => setSentiment(e.target.value)} aria-label="Saring sentimen">
            <option value="">Semua</option>
            <option value="positif">Positif</option>
            <option value="campuran">Campuran</option>
            <option value="negatif">Negatif</option>
            <option value="belum">Belum dianalisis</option>
          </Select>
          <Select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Saring rating">
            <option value="">Semua rating</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} bintang
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Saring tampilan">
            <option value="">Semua</option>
            <option value="active">Ditampilkan</option>
            <option value="hidden">Disembunyikan</option>
          </Select>
          <Select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Saring sumber">
            <option value="">Semua sumber</option>
            <option value="asli">Website</option>
            <option value="google">Google</option>
            <option value="dummy">Contoh</option>
          </Select>
        </div>
      </div>

      <div ref={listRef} className="scroll-mt-20 lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={reviews.loading}
          error={reviews.error}
          onRetry={reviews.reload}
          rows={pageRows}
          empty={<EmptyState icon={FiMessageSquare} title="Tidak ada ulasan" text="Coba ganti pilihan saringan." />}
          columns={[
            { key: 'name', label: 'Pembeli', render: (r) => <CellStack title={r.name} sub={[r.profile, formatDate(r.createdAt)].filter(Boolean).join(' · ')} /> },
            { key: 'rating', label: 'Rating', render: (r) => (r.rating ? <StarRating value={r.rating} size="sm" /> : <span className="text-subtle">–</span>) },
            {
              key: 'comment',
              label: 'Ulasan',
              render: (r) => (
                <div className="max-w-[340px] lg:max-w-none">
                  <p className={cn(!r.isActive && 'opacity-75')}>{r.comment}</p>
                  <div className="mt-1 flex flex-wrap justify-end gap-1 lg:justify-start">
                    {r.source === 'dummy' && <Badge tone="neutral">Contoh</Badge>}
                    {r.source === 'google' && <Badge tone="info">Google</Badge>}
                    {!r.isActive && <Badge tone="warning">Disembunyikan</Badge>}
                  </div>
                </div>
              ),
            },
            {
              key: 'sentiment',
              label: 'Sentimen',
              render: (r) => (
                <div className="flex flex-col items-end gap-0.5 lg:items-start">
                  <SentimentBadge sentiment={r.sentiment} />
                  {r.sentimentScore !== null && (
                    <small className="text-xs text-subtle">
                      skor {r.sentimentScore > 0 ? '+' : ''}
                      {r.sentimentScore}
                    </small>
                  )}
                </div>
              ),
            },
            {
              key: 'actions',
              label: 'Aksi',
              actions: true,
              render: (r) => (
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    className={cn(rowBtn, 'text-navy hover:bg-sky-soft')}
                    onClick={() => toggleActive(r)}
                    aria-label={r.isActive ? 'Sembunyikan ulasan' : 'Tampilkan ulasan'}
                    title={r.isActive ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {r.isActive ? <FiEyeOff /> : <FiEye />}
                  </button>
                  <button type="button" className={cn(rowBtn, 'text-subtle hover:bg-danger-soft hover:text-danger')} onClick={() => setDeleting(r)} aria-label="Hapus ulasan">
                    <FiTrash2 />
                  </button>
                </div>
              ),
            },
          ]}
        />
        <Pagination page={currentPage} pageSize={PAGE_SIZE} total={allRows.length} onChange={goToPage} label="ulasan" />
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus ulasan ini?"
        message="Hapus hanya untuk spam. Kalau sekadar tidak ingin tampil, sembunyikan saja."
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
