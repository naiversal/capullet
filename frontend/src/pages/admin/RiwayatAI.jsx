import { useEffect, useRef, useState } from 'react';
import { FiCpu, FiEdit3, FiMessageSquare } from 'react-icons/fi';
import { aiHistoryApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import { EmptyState, Badge } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';
import DetailList from '../../components/common/DetailList';
import { PageHeader } from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { formatDateTime, truncate } from '../../utils/format';
import { btn, cn } from '../../utils/ui';

const PAGE_SIZE = 20;

/** Jenis layanan AI (nilai kolom riwayat_ai.layanan). */
const SERVICES = {
  deskripsi: { label: 'Deskripsi produk', short: 'Deskripsi', icon: FiEdit3, tone: 'info' },
  sentimen: { label: 'Analisis sentimen', short: 'Sentimen', icon: FiMessageSquare, tone: 'purple' },
};
const STATUS = {
  berhasil: { label: 'Berhasil', tone: 'success' },
  gagal: { label: 'Gagal', tone: 'danger' },
};
const LABEL_NAMES = { positif: 'positif', campuran: 'campuran', negatif: 'negatif', netral: 'belum jelas' };

const formatDuration = (ms) => (ms === null || ms === undefined ? '–' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} detik`);

/** Ringkasan isi permintaan dalam satu baris. */
function inputSummary(r) {
  const input = r.input || {};
  if (r.service === 'deskripsi') return input.name ? `${input.name}${input.category ? ` · ${input.category}` : ''}` : '–';
  if (r.service === 'sentimen') return input.jumlahUlasan ? `${input.jumlahUlasan} ulasan` : '–';
  return '–';
}

/** Ringkasan hasil (atau pesan error) dalam satu baris. */
function outputSummary(r) {
  if (r.status === 'gagal' && r.service === 'deskripsi') return r.error || 'Gagal';
  const out = r.output || {};
  if (r.service === 'deskripsi') return truncate(out.text || out.description || '', 110);
  if (r.service === 'sentimen') {
    const parts = Object.entries(LABEL_NAMES)
      .filter(([k]) => out[k])
      .map(([k, name]) => `${out[k]} ${name}`);
    const summary = parts.join(' · ') || '–';
    return out.cadangan ? `${summary} (cadangan kamus kata)` : summary;
  }
  return '–';
}

/** Kartu ringkasan 30 hari terakhir per layanan. */
function SummaryCard({ service, stats }) {
  const s = SERVICES[service];
  const total = (stats?.berhasil || 0) + (stats?.gagal || 0);
  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-white p-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-soft text-lg text-link">
        <s.icon aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{s.label}</p>
        <p className="font-display text-lg leading-tight font-bold">{total}×</p>
        <p className="text-[11.5px] text-subtle">
          {stats?.berhasil || 0} berhasil · <span className={cn(stats?.gagal && 'text-danger')}>{stats?.gagal || 0} gagal</span>
        </p>
      </div>
    </div>
  );
}

/** Isi pop up detail: data lengkap yang dikirim ke AI dan hasilnya. */
function DetailBody({ item }) {
  const s = SERVICES[item.service] || {};
  const input = item.input || {};
  const out = item.output || {};
  const block = 'rounded-xl bg-bg px-3 py-2.5 text-[13px] leading-relaxed whitespace-pre-line text-navy';
  return (
    <>
      <DetailList
        rows={[
          ['Waktu', formatDateTime(item.createdAt)],
          ['Layanan', s.label],
          ['Model AI', <ModelName key="m" model={item.model} />],
          ['Dipicu oleh', item.adminName || 'Pelanggan (ulasan baru)'],
          ['Lama proses', formatDuration(item.durationMs)],
          ['Status', <Badge key="s" tone={STATUS[item.status]?.tone} dot={false}>{STATUS[item.status]?.label}</Badge>],
        ]}
      />
      {item.error && <p className="mb-3 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] text-danger">{item.error}</p>}

      <h3 className="mb-1.5 text-[13px] font-semibold">Data yang dikirim</h3>
      {item.service === 'deskripsi' ? (
        <DetailList
          rows={[
            ['Nama produk', input.name],
            ['Kategori', input.category],
            ['Harga', input.price ? `Rp${Number(input.price).toLocaleString('id-ID')}` : null],
            ['Bahan utama', input.highlights?.length ? input.highlights.join(', ') : '–'],
          ]}
        />
      ) : (
        <>
          <DetailList rows={[['Jumlah ulasan', input.jumlahUlasan]]} />
          {input.contoh?.length > 0 && (
            <ul className="mb-3 flex flex-col gap-1.5">
              {input.contoh.map((t, i) => (
                <li key={i} className={block}>
                  “{t}”
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {(out.text || out.description || item.service === 'sentimen') && (
        <>
          <h3 className="mb-1.5 text-[13px] font-semibold">Hasil</h3>
          {item.service === 'deskripsi' ? <p className={block}>{out.text || out.description}</p> : <p className={block}>{outputSummary(item)}</p>}
        </>
      )}
    </>
  );
}

/** Nama model AI + keterangan singkat, karena nama teknisnya (mis. logreg-tfidf-…) sulit dipahami. */
function ModelName({ model }) {
  if (!model) return '–';
  const m = String(model).toLowerCase();
  const desc = m.startsWith('gemini')
    ? 'Gemini dari Google – menulis deskripsi produk'
    : m.startsWith('logreg')
      ? 'Model analisis sentimen buatan tim (Logistic Regression, 3 kelas)'
      : m.startsWith('nb-') || m.startsWith('naive')
        ? 'Model analisis sentimen versi lama (Naive Bayes)'
        : m.startsWith('leksikon')
          ? 'Cadangan kamus kata – dipakai saat layanan AI tidak dapat dihubungi'
          : null;
  return (
    <span>
      <span className="break-all">{model}</span>
      {desc && <span className="block text-xs text-subtle">{desc}</span>}
    </span>
  );
}

/** Use case: Lihat riwayat pemakaian layanan AI (tabel riwayat_ai) */
export default function RiwayatAI() {
  const [search, setSearch] = useState('');
  const [service, setService] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const listRef = useRef(null);
  const q = useDebounce(search);
  const filters = { search: q, service, status };
  const history = useFetch(() => aiHistoryApi.list({ ...filters, page, limit: PAGE_SIZE }), [JSON.stringify(filters), page]);

  // kembali ke halaman 1 saat saringan berubah
  useEffect(() => setPage(1), [JSON.stringify(filters)]); // eslint-disable-line react-hooks/exhaustive-deps

  const goToPage = (p) => {
    setPage(p);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const data = history.data;
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Akun', to: '/admin/akun' }, { label: 'Riwayat AI' }]}
        title="Riwayat AI"
        subtitle={`Setiap pemakaian deskripsi AI dan analisis sentimen${data?.retentionDays ? ` · disimpan ${data.retentionDays} hari` : ''}`}
      />

      {data?.stats && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold text-subtle">30 hari terakhir</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <SummaryCard service="deskripsi" stats={data.stats.deskripsi} />
            <SummaryCard service="sentimen" stats={data.stats.sentimen} />
          </div>
        </div>
      )}

      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="lg:w-[320px] lg:shrink-0">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari produk, admin, model, error…" />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:flex">
          <div className="lg:w-[200px]">
            <Select value={service} onChange={(e) => setService(e.target.value)} aria-label="Saring layanan AI">
              <option value="">Semua layanan</option>
              {Object.entries(SERVICES).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="lg:w-[170px]">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Saring status">
              <option value="">Semua status</option>
              {Object.entries(STATUS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div ref={listRef} className="scroll-mt-20 lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={history.loading}
          error={history.error}
          onRetry={history.reload}
          rows={data?.items || []}
          empty={<EmptyState icon={FiCpu} title="Belum ada riwayat" text="Pemakaian deskripsi AI dan analisis sentimen akan tercatat di sini." />}
          columns={[
            { key: 'createdAt', label: 'Waktu', render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
            {
              key: 'service',
              label: 'Layanan',
              render: (r) => (
                <Badge tone={SERVICES[r.service]?.tone || 'neutral'} dot={false}>
                  {SERVICES[r.service]?.short || r.service}
                </Badge>
              ),
            },
            { key: 'input', label: 'Permintaan', render: (r) => <span className="block max-w-[220px]">{inputSummary(r)}</span> },
            {
              key: 'output',
              label: 'Hasil',
              render: (r) => <span className={cn('block max-w-[360px]', r.status === 'gagal' && r.service === 'deskripsi' && 'text-danger')}>{outputSummary(r)}</span>,
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) => (
                <Badge tone={STATUS[r.status]?.tone} dot={false}>
                  {STATUS[r.status]?.label || r.status}
                </Badge>
              ),
            },
            { key: 'by', label: 'Oleh', render: (r) => r.adminName || <span className="text-subtle">Pelanggan</span> },
            {
              key: 'actions',
              label: 'Detail',
              actions: true,
              render: (r) => (
                <button type="button" className={btn('soft', 'sm')} onClick={() => setDetail(r)}>
                  Lihat
                </button>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} pageSize={data.limit} total={data.total} onChange={goToPage} label="riwayat" />}
      </div>

      <Modal open={Boolean(detail)} title="Detail riwayat AI" onClose={() => setDetail(null)} size="lg">
        {detail && <DetailBody item={detail} />}
      </Modal>
    </>
  );
}
