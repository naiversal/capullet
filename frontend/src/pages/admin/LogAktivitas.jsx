import { useEffect, useRef, useState } from 'react';
import { FiActivity } from 'react-icons/fi';
import { activityApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import { EmptyState, Badge } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { formatDateTime } from '../../utils/format';

const PAGE_SIZE = 20;

/** Label & warna untuk setiap jenis aksi (nilai kolom log_aktivitas.aksi). */
export const ACTIONS = {
  login: { label: 'Login', tone: 'info' },
  login_gagal: { label: 'Login gagal', tone: 'danger' },
  logout: { label: 'Keluar', tone: 'neutral' },
  ganti_password: { label: 'Ganti sandi', tone: 'purple' },
  tambah: { label: 'Tambah', tone: 'success' },
  ubah: { label: 'Ubah', tone: 'warning' },
  hapus: { label: 'Hapus', tone: 'danger' },
  lainnya: { label: 'Lainnya', tone: 'dark' },
};

/** Use case: Lihat log aktivitas admin (tabel log_aktivitas) */
export default function LogAktivitas() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const listRef = useRef(null);
  const q = useDebounce(search);
  const filters = { search: q, action };
  const logs = useFetch(() => activityApi.list({ ...filters, page, limit: PAGE_SIZE }), [JSON.stringify(filters), page]);

  // kembali ke halaman 1 saat saringan berubah
  useEffect(() => setPage(1), [JSON.stringify(filters)]); // eslint-disable-line react-hooks/exhaustive-deps

  const goToPage = (p) => {
    setPage(p);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const data = logs.data;
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Akun', to: '/admin/akun' }, { label: 'Log aktivitas' }]}
        title="Log aktivitas"
        subtitle={`Riwayat login dan perubahan data oleh admin${data?.retentionDays ? ` · disimpan ${data.retentionDays} hari` : ''}`}
      />

      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="lg:w-[360px] lg:shrink-0">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari admin, modul, keterangan, IP…" />
        </div>
        <div className="lg:w-[220px]">
          <Select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Saring jenis aktivitas">
            <option value="">Semua aktivitas</option>
            {Object.entries(ACTIONS).map(([value, a]) => (
              <option key={value} value={value}>
                {a.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div ref={listRef} className="scroll-mt-20 lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={logs.loading}
          error={logs.error}
          onRetry={logs.reload}
          rows={data?.logs || []}
          empty={<EmptyState icon={FiActivity} title="Belum ada aktivitas" text="Aktivitas admin akan tercatat di sini." />}
          columns={[
            { key: 'createdAt', label: 'Waktu', render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
            { key: 'admin', label: 'Admin', render: (r) => <CellStack title={r.adminName} sub={r.ip ? `IP ${r.ip}` : ''} /> },
            {
              key: 'action',
              label: 'Aktivitas',
              render: (r) => {
                const a = ACTIONS[r.action] || ACTIONS.lainnya;
                return (
                  <Badge tone={a.tone} dot={false}>
                    {a.label}
                  </Badge>
                );
              },
            },
            { key: 'module', label: 'Modul', render: (r) => r.module },
            { key: 'description', label: 'Keterangan', render: (r) => <span className="block max-w-[420px]">{r.description}</span> },
          ]}
        />
        {data && <Pagination page={data.page} pageSize={data.limit} total={data.total} onChange={goToPage} label="aktivitas" />}
      </div>
    </>
  );
}
