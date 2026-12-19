import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePageTitle } from '../../utils/pageTitle';
import { FiUpload, FiImage, FiX, FiCornerUpLeft, FiSave, FiEdit3, FiRotateCcw, FiEye, FiExternalLink } from 'react-icons/fi';
import { productApi, categoryApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { Loader, ErrorState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import ImagePreview from '../../components/admin/ImagePreview';
import { useDiscardGuard } from '../../utils/useDiscardGuard';
import Select from '../../components/common/Select';
import { Field } from '../../components/common/Form';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import { btn, cardPad, cn, inputCls, optionCard, radioDot } from '../../utils/ui';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';
import { previewSlug, productPath } from '../../utils/slug';

function YesNo({ name, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup">
      {[
        [true, 'Ya'],
        [false, 'Tidak'],
      ].map(([v, l]) => (
        <label key={l} className={optionCard(value === v, true)}>
          <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} />
          <span className={radioDot(value === v)} />
          <strong className="text-[12.5px]">{l}</strong>
        </label>
      ))}
    </div>
  );
}

const EMPTY = {
  name: '',
  mainIngredients: '',
  description: '',
  descriptionByAi: false,
  price: '',
  stock: '',
  categoryId: '',
  image: null,
  isBestSeller: false,
  isActive: true,
  canFry: false,
  fryPrice: '',
};

/** Use case: Manajemen Produk – halaman Tambah / Edit Produk (A10 & A11 di Figma). */
export default function FormProduk() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const categories = useFetch(() => categoryApi.list());
  const product = useFetch(() => (isEdit ? productApi.get(id) : Promise.resolve(null)), [id]);
  // slug yang sudah dipakai → pratinjau slug produk baru sama dengan yang akan disimpan (mis. -2)
  const existing = useFetch(() => (isEdit ? Promise.resolve([]) : productApi.list({ includeInactive: true })), [isEdit]);
  usePageTitle(isEdit && product.data?.name ? `Ubah ${product.data.name}` : null, { admin: true });
  const [form, setForm] = useState(EMPTY);
  const [fileName, setFileName] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  // deskripsi sebelum dibuat AI, supaya bisa dibatalkan
  const [prevDescription, setPrevDescription] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  // mode ubah: isi awal baru dicatat setelah data produk dimuat
  const [loaded, setLoaded] = useState(!isEdit);
  const guard = useDiscardGuard(form, { ready: loaded });
  const leave = () => guard.confirmLeave(() => navigate('/admin/produk'));

  useEffect(() => {
    if (product.data) {
      const p = product.data;
      setForm({
        name: p.name,
        mainIngredients: p.mainIngredients || '',
        description: p.description,
        descriptionByAi: p.descriptionByAi,
        price: p.price,
        stock: p.stock,
        categoryId: p.categoryId,
        image: p.image,
        isBestSeller: p.isBestSeller,
        isActive: p.isActive,
        canFry: p.canFry,
        fryPrice: p.fryPrice || '',
      });
      setFileName(p.image ? p.image.split('/').pop().slice(0, 40) : '');
      setPrevDescription(null);
      setLoaded(true);
    }
  }, [product.data]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const generateDescription = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Isi nama produk dulu';
    if (!form.categoryId) errs.categoryId = 'Pilih kategori dulu';
    if (!(Number(form.price) > 0)) errs.price = 'Isi harga dulu';
    if (Object.keys(errs).length) {
      setErrors((e) => ({ ...e, ...errs }));
      toast.error('Lengkapi nama, kategori, dan harga sebelum membuat deskripsi AI');
      return;
    }
    setGenerating(true);
    try {
      const result = await productApi.generateDescription({
        name: form.name,
        categoryId: Number(form.categoryId),
        price: Number(form.price),
        mainIngredients: form.mainIngredients,
      });
      setPrevDescription(form.description);
      setForm((f) => ({ ...f, description: result.text, descriptionByAi: true }));
      setErrors((e) => ({ ...e, description: undefined }));
    } catch (err) {
      if (err.errors) setErrors((e) => ({ ...e, ...err.errors }));
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const undoGenerate = () => {
    setForm((f) => ({ ...f, description: prevDescription ?? '', descriptionByAi: false }));
    setPrevDescription(null);
  };

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    try {
      const dataUrl = await readImageFile(file);
      if (dataUrl) {
        set('image', dataUrl);
        setFileName(file.name);
      }
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Isi nama produk';
    if (!form.categoryId) errs.categoryId = 'Pilih kategori';
    if (!(Number(form.price) > 0)) errs.price = 'Harga harus lebih dari 0';
    if (form.stock === '' || Number(form.stock) < 0) errs.stock = 'Isi stok (0 atau lebih)';
    if (form.canFry && !(Number(form.fryPrice) >= 0 && form.fryPrice !== '')) errs.fryPrice = 'Isi biaya goreng';
    setErrors(errs);
    focusFirstInvalid();
    if (Object.keys(errs).length) {
      toast.error('Ada isian yang belum benar');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        categoryId: Number(form.categoryId),
        fryPrice: Number(form.fryPrice) || 0,
      };
      if (isEdit) await productApi.update(id, payload);
      else await productApi.create(payload);
      toast.success(isEdit ? 'Produk diperbarui' : 'Produk ditambahkan');
      navigate('/admin/produk');
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && product.loading) return <Loader />;
  if (isEdit && product.error) return <ErrorState error={product.error} onRetry={product.reload} />;

  return (
    <>
      <PageHeader
        back="/admin/produk"
        onBack={leave}
        crumbs={[{ label: 'Produk', to: '/admin/produk' }, { label: isEdit ? 'Ubah' : 'Baru' }]}
        title={isEdit ? 'Ubah produk' : 'Produk baru'}
        subtitle={isEdit ? 'Perbarui data produk' : 'Lengkapi data produk baru'}
        actions={
          // buka halaman produk di toko (versi yang sudah tersimpan); produk tersembunyi belum tampil di toko
          isEdit &&
          product.data?.slug &&
          product.data.isActive && (
            <a href={productPath(product.data)} target="_blank" rel="noopener noreferrer" className={btn('soft', 'md')}>
              <FiExternalLink aria-hidden /> Lihat di toko
              <span className="sr-only"> (membuka tab baru)</span>
            </a>
          )
        }
      />

      <form className="flex flex-col gap-3 pb-20 lg:grid lg:grid-cols-[340px_1fr] lg:items-start lg:gap-4" onSubmit={submit} noValidate>
        <div className={cardPad}>
          <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-card border-2 border-dashed border-line-2 bg-bg">
            {form.image ? (
              <>
                {/* arahkan kursor → muncul overlay "Preview"; klik → lihat foto penuh */}
                <button
                  type="button"
                  className="group block size-full cursor-zoom-in border-0 bg-transparent p-0 outline-none"
                  onClick={() => setPreviewOpen(true)}
                  aria-label="Lihat foto ukuran penuh"
                >
                  <img src={assetUrl(form.image)} alt="Pratinjau produk" className="size-full object-cover transition duration-200 group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-navy/55 text-white opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <FiEye className="text-[26px]" aria-hidden />
                    <span className="text-sm font-semibold">Preview</span>
                  </span>
                  {/* layar sentuh (tanpa hover): tanda kecil bahwa foto bisa diketuk */}
                  <span className="absolute bottom-2 left-2 hidden items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white [@media(hover:none)]:inline-flex">
                    <FiEye aria-hidden /> Preview
                  </span>
                </button>
                <button
                  type="button"
                  className="absolute top-2 right-2 z-10 grid size-[30px] place-items-center rounded-full border-0 bg-black/55 text-white"
                  onClick={() => {
                    set('image', null);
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
          <Field label="Foto produk" optional>
            <label className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-line-2 p-[5px] text-xs text-subtle">
              <span className={btn('soft', 'md', 'h-[34px] rounded-[9px]')}>
                <FiUpload /> Pilih foto
              </span>
              <span className="truncate">{fileName || 'Belum ada foto'}</span>
              <input type="file" accept="image/*" hidden onChange={onImage} />
            </label>
          </Field>
        </div>

        <div className={cardPad}>
          <Field
            label="Nama produk"
            error={errors.name}
            htmlFor="pf-name"
            hint={
              // slug dipakai di alamat produk (/produk/<slug>); dibuat sekali saat ditambah, tidak ikut berubah saat nama diganti
              (isEdit
                ? product.data?.slug && `Slug: ${product.data.slug} (tetap, walau nama diganti)`
                : previewSlug(form.name, (existing.data || []).map((x) => x.slug)) && `Slug: ${previewSlug(form.name, (existing.data || []).map((x) => x.slug))}`) || undefined
            }
          >
            <input className={inputCls} id="pf-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Mis. Keripik usus pedas" maxLength={200} />
          </Field>
          <Field label="Bahan utama" optional error={errors.mainIngredients} hint="Dipakai untuk membuat deskripsi otomatis" htmlFor="pf-main">
            <input className={inputCls} id="pf-main" value={form.mainIngredients} onChange={(e) => set('mainIngredients', e.target.value)} placeholder="Mis. Usus ayam, bumbu mustofa" maxLength={255} />
          </Field>
          <Field label="Deskripsi" optional error={errors.description} htmlFor="pf-desc">
            {/* span (bukan div): Field memberi border merah ke div anak saat error */}
            <span className="relative block">
              <textarea
                className={cn(inputCls, 'block pb-12', generating && 'opacity-60')}
                id="pf-desc"
                rows={6}
                value={form.description}
                onChange={(e) => {
                  const text = e.target.value;
                  // dikosongkan → bukan lagi hasil AI; disunting → tetap tercatat dibantu AI
                  setForm((f) => ({ ...f, description: text, descriptionByAi: f.descriptionByAi && text.trim() !== '' }));
                  if (errors.description) setErrors((er) => ({ ...er, description: undefined }));
                }}
                placeholder="Ceritakan rasa dan keunggulannya, atau buat otomatis dengan AI"
                maxLength={2000}
                readOnly={generating}
                aria-describedby={form.descriptionByAi ? 'pf-desc-ai' : undefined}
              />
              <button
                type="button"
                onClick={generateDescription}
                disabled={generating}
                title="AI menyusun deskripsi dari nama, kategori, harga, dan bahan utama"
                className="absolute right-4 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-sky-soft px-3 py-1.5 text-xs font-semibold text-link transition hover:bg-sky-soft-hover disabled:cursor-wait disabled:opacity-70"
              >
                <FiEdit3 aria-hidden className={cn(generating && 'animate-pulse')} />
                {generating ? 'Membuat…' : form.description.trim() ? 'Buat ulang dengan AI' : 'Buat dengan AI'}
              </button>
            </span>
            {form.descriptionByAi && !generating && (
              <p id="pf-desc-ai" className="flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-subtle">
                <FiEdit3 aria-hidden className="shrink-0 text-link" />
                <span>Deskripsi disusun dengan bantuan AI. Periksa kembali sebelum disimpan.</span>
                {prevDescription !== null && (
                  <button type="button" onClick={undoGenerate} className="inline-flex items-center gap-1 font-semibold text-link hover:underline">
                    <FiRotateCcw aria-hidden /> Batalkan
                  </button>
                )}
              </p>
            )}
          </Field>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field label="Harga" error={errors.price} htmlFor="pf-price">
              <input className={inputCls} id="pf-price" type="number" min="0" step="500" inputMode="numeric" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="23000" />
            </Field>
            <Field label="Stok" error={errors.stock} htmlFor="pf-stock">
              <input className={inputCls} id="pf-stock" type="number" min="0" inputMode="numeric" value={form.stock} onChange={(e) => set('stock', e.target.value)} placeholder="100" />
            </Field>
          </div>
          <Field label="Kategori" error={errors.categoryId} htmlFor="pf-cat">
            <Select id="pf-cat" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">Pilih kategori</option>
              {(categories.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Terlaris">
            <YesNo name="bestseller" value={form.isBestSeller} onChange={(v) => set('isBestSeller', v)} />
          </Field>
          <Field label="Tampilkan di katalog" hint="Pilih “Tidak” untuk menyembunyikan produk.">
            <YesNo name="active" value={form.isActive} onChange={(v) => set('isActive', v)} />
          </Field>
          <Field label="Bisa digoreng (risol)">
            <YesNo name="canfry" value={form.canFry} onChange={(v) => set('canFry', v)} />
          </Field>
          {form.canFry && (
            <Field label="Biaya goreng" error={errors.fryPrice} htmlFor="pf-fry">
              <input className={inputCls} id="pf-fry" type="number" min="0" step="500" inputMode="numeric" value={form.fryPrice} onChange={(e) => set('fryPrice', e.target.value)} placeholder="3000" />
            </Field>
          )}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-[120] flex gap-2.5 border-t border-line bg-bg/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm lg:left-[260px] lg:justify-end lg:pr-7">
          <button type="button" className={btn('soft', 'lg', 'flex-1 lg:min-w-40 lg:flex-none')} onClick={leave}>
            <FiCornerUpLeft /> Batal
          </button>
          <button type="submit" className={btn('dark', 'lg', 'flex-[1.6] lg:min-w-40 lg:flex-none')} disabled={saving || generating}>
            <FiSave /> {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>

      {guard.dialog}
      {previewOpen && form.image && <ImagePreview src={assetUrl(form.image)} name={fileName} label="Pratinjau foto produk" onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
