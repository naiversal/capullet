import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiBox, FiTag, FiImage, FiUpload, FiX, FiEye } from 'react-icons/fi';
import { categoryApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState, Badge } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import ProductImage from '../../components/customer/ProductImage';
import ImagePreview from '../../components/admin/ImagePreview';
import { adminTools, btn, inputCls, itemBtn, itemCard, listGrid } from '../../utils/ui';
import { useDiscardGuard } from '../../utils/useDiscardGuard';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';
import { previewSlug } from '../../utils/slug';

/** Use case: Kelola Kategori */
export default function KelolaKategori() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => categoryApi.list());
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = (data || []).filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async () => {
    try {
      await categoryApi.remove(deleting.id);
      toast.success('Kategori dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Kategori' }]}
        title="Kategori"
        subtitle="Kategori produk Capullet"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah kategori
          </button>
        }
      />
      <div className={adminTools}>
        <SearchBox value={search} onChange={setSearch} placeholder="Cari kategori…" />
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState icon={FiTag} title="Kategori tidak ditemukan" text="Coba kata lain atau tambah kategori." />
      ) : (
        <div className={listGrid}>
          {rows.map((c) => (
            <article key={c.id} className={itemCard}>
              <div className="flex items-start gap-2.5">
                {/* foto kategori setara thumbnail di Kelola Produk; tanpa foto → inisial nama */}
                <div className="size-14 shrink-0 overflow-hidden rounded-[10px] bg-sky-soft">
                  <ProductImage product={c} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[13px] font-bold">{c.name}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-line-3 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
                      <FiBox /> {c.productCount} produk
                    </span>
                  </div>
                  <p className="text-xs text-muted">{c.description || '–'}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span>
                      <span className="text-subtle">Slug:</span> <strong>{c.slug}</strong>
                    </span>
                    {!c.isActive && <Badge tone="neutral">Nonaktif</Badge>}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" className={itemBtn('soft')} onClick={() => setEditing(c)}>
                  <FiEdit2 /> Ubah
                </button>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(c)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <CategoryForm
          category={editing}
          takenSlugs={(data || []).map((c) => c.slug)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus kategori ini?"
        message={
          deleting?.productCount
            ? `"${deleting?.name}" masih berisi ${deleting.productCount} produk. Pindahkan produknya dulu atau nonaktifkan kategori.`
            : `"${deleting?.name}" akan dihapus dan tidak bisa dikembalikan.`
        }
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function CategoryForm({ category, takenSlugs = [], onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(category.id);
  const [form, setForm] = useState({ name: category.name || '', description: category.description || '', isActive: category.isActive ?? true, image: category.image || null });
  const [errors, setErrors] = useState({});
  // tanya dulu sebelum menutup bila ada isian yang sudah diubah (Batal, ×, Esc, ketuk di luar)
  const guard = useDiscardGuard(form);
  const close = () => guard.confirmLeave(onClose);
  const [saving, setSaving] = useState(false);
  const [fileName, setFileName] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  // slug dipakai di alamat katalog (/produk?kategori=<slug>); dibuat sekali saat ditambah, tidak ikut berubah saat nama diganti
  const slugHint = isEdit
    ? category.slug && `Slug: ${category.slug} (tetap, walau nama diganti)`
    : previewSlug(form.name, takenSlugs, 'kategori') && `Slug: ${previewSlug(form.name, takenSlugs, 'kategori')}`;

  const onImage = async (e) => {
    try {
      const dataUrl = await readImageFile(e.target.files?.[0], 800);
      if (dataUrl) {
        setForm((f) => ({ ...f, image: dataUrl }));
        setFileName(e.target.files?.[0]?.name || '');
      }
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Isi nama kategori' });
      focusFirstInvalid();
      return;
    }
    setSaving(true);
    try {
      if (isEdit) await categoryApi.update(category.id, form);
      else await categoryApi.create(form);
      toast.success(isEdit ? 'Kategori diperbarui' : 'Kategori ditambahkan');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal
      open
      title={isEdit ? 'Ubah kategori' : 'Kategori baru'}
      onClose={close}
      size="sm"
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={close}>
            Batal
          </button>
          <button type="submit" form="category-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate>
        {/* Foto di paling atas, sama seperti form produk */}
        <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-card border-2 border-dashed border-line-2 bg-bg">
          {form.image ? (
            <>
              {/* sama seperti form produk: arahkan kursor → overlay "Preview"; klik/ketuk → lihat foto penuh */}
              <button
                type="button"
                className="group block size-full cursor-zoom-in border-0 bg-transparent p-0 outline-none"
                onClick={() => setPreviewOpen(true)}
                aria-label="Lihat foto ukuran penuh"
              >
                <img src={assetUrl(form.image)} alt="Pratinjau kategori" className="size-full object-cover transition duration-200 group-hover:scale-[1.03]" />
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-navy/55 text-white opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <FiEye className="text-[26px]" aria-hidden />
                  <span className="text-sm font-semibold">Preview</span>
                </span>
                <span className="absolute bottom-2 left-2 hidden items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white [@media(hover:none)]:inline-flex">
                  <FiEye aria-hidden /> Preview
                </span>
              </button>
              <button
                type="button"
                className="absolute top-2 right-2 z-10 grid size-[30px] place-items-center rounded-full border-0 bg-black/55 text-white"
                onClick={() => {
                  setForm((f) => ({ ...f, image: null }));
                  setFileName('');
                }}
                aria-label="Hapus foto"
              >
                <FiX />
              </button>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-subtle">
              <FiImage className="text-3xl" />
              <span>Belum ada foto</span>
            </div>
          )}
        </div>
        <Field label="Foto kategori" optional hint="Muncul di Beranda">
          <label className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-line-2 p-[5px] text-xs text-subtle">
            <span className={btn('soft', 'md', 'h-[34px] rounded-[9px]')}>
              <FiUpload /> {form.image ? 'Ganti foto' : 'Pilih foto'}
            </span>
            <span className="truncate">{fileName || (form.image ? 'Foto saat ini' : 'Belum ada foto')}</span>
            <input type="file" accept="image/*" hidden onChange={onImage} />
          </label>
        </Field>
        <Field label="Nama kategori" error={errors.name} htmlFor="cat-name" hint={slugHint || undefined}>
          <input className={inputCls} id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mis. Keripik" maxLength={100} autoFocus />
        </Field>
        <Field label="Deskripsi" optional htmlFor="cat-desc">
          <textarea className={inputCls} id="cat-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Mis. Camilan renyah siap makan" maxLength={500} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Aktif (tampil di katalog pelanggan)
        </label>
      </form>
      {previewOpen && form.image && (
        <ImagePreview src={assetUrl(form.image)} name={fileName || form.name} label="Pratinjau foto kategori" onClose={() => setPreviewOpen(false)} />
      )}
      {guard.dialog}
    </Modal>
  );
}
