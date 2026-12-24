import { useEffect, useState } from 'react';
import { FiSave, FiPhone, FiClock, FiInfo, FiHelpCircle, FiPlus, FiTrash2, FiEdit2, FiImage, FiUpload, FiX, FiEyeOff, FiShield, FiArrowUp, FiArrowDown, FiExternalLink, FiRotateCcw, FiAlertTriangle, FiCopy, FiThumbsUp } from 'react-icons/fi';
import { contentApi, faqApi, aboutApi } from '../../services';
import { invalidateContent, parseContent } from '../../services/contentService';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { Loader, ErrorState, CardTitle, EmptyState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import { TabList, tabId } from '../../components/common/Tabs';
import { isValidPhone, normalizePhone, truncate } from '../../utils/format';
import { formatPhoneDisplay } from '../../utils/formatLinkWhatsApp';
import { DAY_NAMES, validateSchedule } from '../../utils/openingHours';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import { btn, cardPad, cn, inputCls } from '../../utils/ui';
import { PRIVACY_PLACEHOLDERS } from '../../utils/privacyPolicy';
import { WHY_ICONS, WHY_LIMITS, whyIcon } from '../../utils/whyCapullet';
import Select from '../../components/common/Select';
import { useDiscardGuard } from '../../utils/useDiscardGuard';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';

const CONTACT_FIELDS = [
  // [kunci, label, contoh isian, opsional?, petunjuk]
  ['whatsapp', 'WhatsApp penerima pesanan', '6282251004290', false],
  ['instagram', 'Instagram (tanpa @)', 'capull3t.smd', true],
  ['email', 'Email', 'info@capullet.com', true],
  ['maps_name', 'Nama di Maps', '', true, 'Nama tempat di kartu lokasi halaman Kontak, sama seperti di Google Maps'],
  ['maps_url', 'Link Maps', 'https://maps.app.goo.gl/...', true, 'Untuk tombol "Buka di Maps": Google Maps → cari toko → Bagikan → Salin link'],
];
const TABS = [
  ['toko', 'Info toko'],
  ['tentang', 'Tentang'],
  ['faq', 'FAQ'],
  ['privasi', 'Privasi'],
];

/** Kelola Konten – pengaturan toko (pengaturan_toko), section Tentang Kami (tentang_kami), FAQ (faq) dan Kebijakan Privasi. */
export default function KelolaKonten() {
  const [tab, setTab] = useState('toko');
  // tab Info toko & Privasi melapor bila ada perubahan belum disimpan → tanya dulu sebelum pindah tab
  const [dirty, setDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);
  const switchTab = (k) => {
    if (k === tab) return;
    if (dirty) setPendingTab(k);
    else setTab(k);
  };
  return (
    <>
      <PageHeader crumbs={[{ label: 'Konten' }]} title="Konten toko" subtitle="Info toko yang dilihat pembeli" />
      {/* panah hanya memindah fokus (Enter/Spasi memilih), karena pindah tab bisa memunculkan konfirmasi */}
      <TabList
        items={TABS.map(([key, label]) => ({ key, label }))}
        value={tab}
        onChange={switchTab}
        label="Bagian konten"
        idPrefix="konten"
        panelId="konten-panel"
        activateOnFocus={false}
        className="mb-2"
      />
      <div id="konten-panel" role="tabpanel" aria-labelledby={tabId('konten', tab)}>
        {tab === 'toko' && <StoreSettings onDirtyChange={setDirty} />}
        {tab === 'tentang' && (
          <div className="flex flex-col gap-3">
            <AboutSections />
            <WhyEditor onDirtyChange={setDirty} />
          </div>
        )}
        {tab === 'faq' && <FaqManager />}
        {tab === 'privasi' && <PrivacyEditor onDirtyChange={setDirty} />}
      </div>
      <ConfirmDialog
        open={Boolean(pendingTab)}
        icon={FiAlertTriangle}
        title="Buang perubahan?"
        message="Perubahan yang belum disimpan akan hilang."
        cancelText="Lanjut mengedit"
        confirmText="Buang"
        safeFirst
        onClose={() => setPendingTab(null)}
        onConfirm={() => {
          setDirty(false);
          setTab(pendingTab);
          setPendingTab(null);
        }}
      />
    </>
  );
}

/* ---------------- Info toko ---------------- */
function StoreSettings({ onDirtyChange }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => contentApi.get());
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const guard = useDiscardGuard(form, { ready: form !== null });
  useEffect(() => {
    onDirtyChange?.(guard.dirty);
  }, [guard.dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  useEffect(() => {
    if (data) setForm(parseContent(data));
  }, [data]);

  if (loading && !form) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!form) return null;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const setHour = (day, field, value) => set('hours', form.hours.map((row) => (row.day === day ? { ...row, [field]: value } : row)));
  // isi jam Senin ke semua hari buka lainnya (tidak perlu mengetik 6 kali)
  const copyMonday = () => {
    const mon = form.hours[0];
    set('hours', form.hours.map((row) => (row.closed ? row : { ...row, open: mon.open, close: mon.close })));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isValidPhone(form.whatsapp)) errs.whatsapp = 'Cek lagi nomor WhatsApp, mis. 0812…';
    if (!form.address?.trim()) errs.address = 'Isi alamat toko';
    for (const [day, msg] of Object.entries(validateSchedule(form.hours))) errs[`hours-${day}`] = msg;
    setErrors(errs);
    focusFirstInvalid();
    if (Object.keys(errs).length) {
      toast.error('Ada isian yang belum benar');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...Object.fromEntries([...CONTACT_FIELDS.map(([k]) => k), 'address', 'footer_description'].map((k) => [k, form[k] || ''])),
        whatsapp: normalizePhone(form.whatsapp),
        hours: JSON.stringify(form.hours.map(({ day, open, close, closed }) => ({ day, open, close, closed }))),
        status: form.status === 'tutup' ? 'tutup' : 'buka',
      };
      await contentApi.update(payload);
      invalidateContent();
      guard.markClean();
      toast.success('Info toko disimpan');
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="grid gap-3 pb-20 lg:grid-cols-2 lg:items-start" onSubmit={submit} noValidate>
      <section className={cardPad}>
        <CardTitle icon={FiPhone} title="Kontak & lokasi" />
        <div className="grid gap-x-3 sm:grid-cols-2">
          {CONTACT_FIELDS.map(([key, label, ph, optional, hint]) => (
            <Field
              key={key}
              label={label}
              optional={optional}
              error={errors[key]}
              hint={
                key === 'whatsapp'
                  ? // nomor tampilan dibuat otomatis dari nomor ini → tunjukkan hasilnya langsung
                    `Dipakai semua tombol WhatsApp di website. Tampil ke pembeli sebagai ${formatPhoneDisplay(form.whatsapp) || '…'}`
                  : hint
              }
              htmlFor={`ct-${key}`}
            >
              <input className={inputCls} id={`ct-${key}`} value={form[key] || ''} onChange={(e) => set(key, e.target.value)} placeholder={ph} />
            </Field>
          ))}
        </div>
        <Field label="Alamat" error={errors.address} hint="Peta di halaman Kontak dibuat otomatis dari alamat ini" htmlFor="ct-address">
          <textarea className={inputCls} id="ct-address" rows={2} value={form.address || ''} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label="Deskripsi singkat toko" optional htmlFor="ct-footer">
          <textarea className={inputCls} id="ct-footer" rows={2} value={form.footer_description || ''} onChange={(e) => set('footer_description', e.target.value)} />
        </Field>
      </section>

      <section className={cardPad}>
        <CardTitle
          icon={FiClock}
          title="Jam buka"
          action={
            <button type="button" className={btn('soft', 'sm')} onClick={copyMonday}>
              <FiCopy /> Samakan dengan Senin
            </button>
          }
        />
        {/* libur mendadak (Lebaran, stok habis, dll.) tanpa mengubah jadwal mingguan */}
        <label className={cn('mb-3 flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5', form.status === 'tutup' ? 'bg-danger-soft' : 'bg-bg')}>
          <input
            type="checkbox"
            className="mt-0.5 size-[18px] shrink-0 accent-navy"
            checked={form.status === 'tutup'}
            onChange={(e) => set('status', e.target.checked ? 'tutup' : 'buka')}
          />
          <span>
            <span className="block text-sm font-semibold">Tutup sementara</span>
            <span className="block text-xs text-muted">
              Untuk libur mendadak. Halaman Kontak & footer menampilkan &quot;Tutup sementara&quot;; jadwal di bawah tidak berubah dan berlaku lagi saat
              dimatikan.
            </span>
          </span>
        </label>
        <p className="mb-1 text-xs text-muted">Status Buka/Tutup di halaman Kontak dihitung otomatis dari jadwal ini (waktu WITA).</p>
        <div className="flex flex-col">
          {form.hours.map((h) => {
            const name = DAY_NAMES[h.day - 1];
            const err = errors[`hours-${h.day}`];
            const errId = `jam-${h.day}-pesan`;
            return (
              // HP: [hari | Libur] lalu jam selebar kartu di bawahnya; layar lebar: hari | jam | Libur dalam satu baris
              <div key={h.day} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 border-t border-line-3 py-2.5 sm:grid-cols-[4.5rem_1fr_auto]">
                <span className="text-sm font-semibold">{name}</span>
                <div className={cn('col-span-2 row-start-2 flex items-center gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1', h.closed && 'opacity-50')}>
                  <input
                    type="time"
                    className={cn(inputCls, 'min-w-0 flex-1')}
                    value={h.open}
                    disabled={h.closed}
                    onChange={(e) => setHour(h.day, 'open', e.target.value)}
                    aria-label={`Jam buka ${name}`}
                    aria-invalid={err ? true : undefined}
                    aria-describedby={err ? errId : undefined}
                  />
                  <span aria-hidden>–</span>
                  <input
                    type="time"
                    className={cn(inputCls, 'min-w-0 flex-1')}
                    value={h.close}
                    disabled={h.closed}
                    onChange={(e) => setHour(h.day, 'close', e.target.value)}
                    aria-label={`Jam tutup ${name}`}
                    aria-invalid={err ? true : undefined}
                    aria-describedby={err ? errId : undefined}
                  />
                </div>
                <label className="col-start-2 row-start-1 flex items-center gap-1.5 text-sm sm:col-start-3">
                  <input type="checkbox" className="size-4 accent-navy" checked={h.closed} onChange={(e) => setHour(h.day, 'closed', e.target.checked)} /> Libur
                  <span className="sr-only"> hari {name}</span>
                </label>
                {err && (
                  <p id={errId} className="col-span-full text-xs font-medium text-danger" role="alert">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <SaveBar saving={saving} label="Simpan" />
    </form>
  );
}

/* ---------------- Kebijakan Privasi ---------------- */
const PRIVACY_LIMITS = { sections: 20, title: 120, content: 4000 };

function PrivacyEditor({ onDirtyChange }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => contentApi.get());
  const [sections, setSections] = useState(null);
  const [isCustom, setIsCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!data) return;
    const parsed = parseContent(data);
    setSections(parsed.privacy.map((s, i) => ({ ...s, key: `s${i}-${Date.now()}` })));
    setIsCustom(parsed.privacyCustom);
  }, [data]);

  // "key" hanya penanda baris untuk React, tidak dihitung sebagai perubahan
  const guard = useDiscardGuard(sections && sections.map(({ title, content }) => ({ title, content })), { ready: sections !== null });
  useEffect(() => {
    onDirtyChange?.(guard.dirty);
  }, [guard.dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  if (loading && !sections) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!sections) return null;

  const update = (i, field, value) => {
    setSections((list) => list.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)));
    setFormError('');
  };
  const move = (i, dir) =>
    setSections((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (i) => setSections((list) => list.filter((_, idx) => idx !== i));
  const add = () => setSections((list) => [...list, { title: '', content: '', key: `n${Date.now()}` }]);

  const save = async (payload, message) => {
    setSaving(true);
    try {
      const saved = await contentApi.update({ privacy_policy: payload });
      invalidateContent();
      const parsed = parseContent(saved);
      setSections(parsed.privacy.map((s, i) => ({ ...s, key: `s${i}-${Date.now()}` })));
      setIsCustom(parsed.privacyCustom);
      guard.markClean();
      toast.success(message);
    } catch (err) {
      setFormError(err.errors?.privacy_policy || err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const filled = sections.map(({ title, content }) => ({ title: title.trim(), content: content.trim() })).filter((s) => s.title || s.content);
    if (!filled.length) {
      setFormError('Isi minimal satu bagian');
      return;
    }
    if (filled.some((s) => !s.content)) {
      setFormError('Setiap bagian yang berjudul harus ada isinya');
      return;
    }
    save(filled, 'Kebijakan Privasi disimpan');
  };

  return (
    <form className="flex flex-col gap-3 pb-24" onSubmit={submit} noValidate>
      <section className={cardPad}>
        <CardTitle
          icon={FiShield}
          title="Kebijakan Privasi"
          subtitle={isCustom ? 'Memakai teks yang sudah diubah admin' : 'Memakai teks bawaan website'}
          action={
            <a href="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className={btn('soft', 'sm')}>
              <FiExternalLink /> Lihat halaman
            </a>
          }
        />
        <div className="rounded-xl bg-bg p-3 text-xs leading-relaxed text-muted">
          <p className="mb-1 font-semibold text-navy">Cara menulis isi</p>
          <ul className="flex list-disc flex-col gap-0.5 pl-4">
            <li>Baris kosong = paragraf baru. Awali baris dengan <code className="rounded bg-white px-1">- </code> untuk membuat poin.</li>
            <li>
              Apit teks dengan <code className="rounded bg-white px-1">**dua bintang**</code> untuk cetak tebal.
            </li>
            <li>
              Kode berikut otomatis diganti data dari tab Info toko:{' '}
              {PRIVACY_PLACEHOLDERS.map((p) => (
                <code key={p} className="mr-1 rounded bg-white px-1">
                  {p}
                </code>
              ))}
            </li>
            <li>Bagian tanpa judul tampil sebagai paragraf pembuka. Tombol "Hubungi lewat WhatsApp" selalu tampil di akhir halaman.</li>
          </ul>
        </div>
        {formError && (
          <p className="mt-3 text-xs font-medium text-danger" role="alert">
            {formError}
          </p>
        )}
      </section>

      {sections.map((s, i) => (
        <section key={s.key} className={cardPad}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <strong className="text-[13px] text-muted">Bagian {i + 1}</strong>
            <div className="flex">
              <IconBtn label="Pindah ke atas" onClick={() => move(i, -1)}>
                <FiArrowUp />
              </IconBtn>
              <IconBtn label="Pindah ke bawah" onClick={() => move(i, 1)}>
                <FiArrowDown />
              </IconBtn>
              <IconBtn label="Hapus bagian ini" danger onClick={() => remove(i)}>
                <FiTrash2 />
              </IconBtn>
            </div>
          </div>
          <Field label="Judul" optional hint="Kosongkan untuk paragraf pembuka" htmlFor={`pv-title-${i}`}>
            <input
              className={inputCls}
              id={`pv-title-${i}`}
              value={s.title}
              maxLength={PRIVACY_LIMITS.title}
              onChange={(e) => update(i, 'title', e.target.value)}
              placeholder="Mis. Data yang kami kumpulkan"
            />
          </Field>
          <Field label="Isi" hint={`${s.content.length}/${PRIVACY_LIMITS.content}`} htmlFor={`pv-content-${i}`} className="mb-0">
            <textarea
              className={cn(inputCls, 'font-[inherit] leading-relaxed')}
              id={`pv-content-${i}`}
              rows={Math.min(14, Math.max(4, s.content.split('\n').length + 1))}
              value={s.content}
              maxLength={PRIVACY_LIMITS.content}
              onChange={(e) => update(i, 'content', e.target.value)}
            />
          </Field>
        </section>
      ))}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn('soft', 'md')} onClick={add} disabled={sections.length >= PRIVACY_LIMITS.sections}>
          <FiPlus /> Tambah bagian
        </button>
        {isCustom && (
          <button type="button" className={btn('outline', 'md')} onClick={() => setConfirmReset(true)} disabled={saving}>
            <FiRotateCcw /> Kembalikan teks bawaan
          </button>
        )}
      </div>

      <SaveBar saving={saving} label="Simpan kebijakan" />
      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan teks bawaan?"
        message="Semua perubahan pada Kebijakan Privasi akan diganti dengan teks bawaan website."
        confirmText="Kembalikan"
        danger={false}
        icon={FiRotateCcw}
        onConfirm={() => {
          setConfirmReset(false);
          save(null, 'Kebijakan Privasi kembali ke teks bawaan');
        }}
        onClose={() => setConfirmReset(false)}
      />
    </form>
  );
}

/* ---------------- Kenapa Capullet? (pengaturan_toko.keunggulan) ---------------- */
const whyRows = (list) => list.map((it, i) => ({ ...it, key: `w${i}-${Date.now()}` }));
const WHY_ICON_OPTIONS = Object.entries(WHY_ICONS).map(([value, { label }]) => ({ value, label }));

function WhyEditor({ onDirtyChange }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => contentApi.get());
  const [items, setItems] = useState(null);
  const [isCustom, setIsCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!data) return;
    const parsed = parseContent(data);
    setItems(whyRows(parsed.why));
    setIsCustom(parsed.whyCustom);
  }, [data]);

  // "key" hanya penanda baris untuk React, tidak dihitung sebagai perubahan
  const guard = useDiscardGuard(items && items.map(({ icon, title, text }) => ({ icon, title, text })), { ready: items !== null });
  useEffect(() => {
    onDirtyChange?.(guard.dirty);
  }, [guard.dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  if (loading && !items) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!items) return null;

  const update = (i, field, value) => {
    setItems((list) => list.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)));
    setErrors((e) => ({ ...e, [`${field}-${i}`]: undefined, form: undefined }));
  };
  const move = (i, dir) =>
    setItems((list) => {
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (i) => {
    setItems((list) => list.filter((_, idx) => idx !== i));
    setErrors({});
  };
  const add = () => setItems((list) => [...list, { icon: 'star', title: '', text: '', key: `n${Date.now()}` }]);

  const save = async (payload, message) => {
    setSaving(true);
    try {
      const saved = await contentApi.update({ keunggulan: payload });
      invalidateContent();
      const parsed = parseContent(saved);
      setItems(whyRows(parsed.why));
      setIsCustom(parsed.whyCustom);
      setErrors({});
      guard.markClean();
      toast.success(message);
    } catch (err) {
      setErrors({ form: err.errors?.keunggulan || err.message });
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    items.forEach((it, i) => {
      if (!it.title.trim()) errs[`title-${i}`] = 'Judul wajib diisi';
    });
    if (Object.keys(errs).length) {
      setErrors(errs);
      focusFirstInvalid();
      return;
    }
    save(
      items.map(({ icon, title, text }) => ({ icon, title: title.trim(), text: text.trim() })),
      '"Kenapa Capullet?" disimpan',
    );
  };

  return (
    <form className={cardPad} onSubmit={submit} noValidate>
      <CardTitle
        icon={FiThumbsUp}
        title="Kenapa Capullet?"
        subtitle={isCustom ? `Poin keunggulan di halaman Tentang (${items.length}/${WHY_LIMITS.max})` : 'Memakai poin bawaan website'}
        action={
          <a href="/tentang" target="_blank" rel="noopener noreferrer" className={btn('soft', 'sm')}>
            <FiExternalLink /> Lihat halaman
          </a>
        }
      />
      {errors.form && (
        <p className="mb-3 text-xs font-medium text-danger" role="alert">
          {errors.form}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {items.map((it, i) => {
          const Icon = whyIcon(it.icon);
          return (
            <fieldset key={it.key} className="rounded-xl border border-line-3 p-3">
              <legend className="sr-only">Poin {i + 1}</legend>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-soft text-lg text-link" aria-hidden>
                    <Icon />
                  </span>
                  <strong className="text-[13px] text-muted">Poin {i + 1}</strong>
                </span>
                <div className="flex">
                  <IconBtn label={`Pindahkan poin ${i + 1} ke atas`} onClick={() => move(i, -1)}>
                    <FiArrowUp />
                  </IconBtn>
                  <IconBtn label={`Pindahkan poin ${i + 1} ke bawah`} onClick={() => move(i, 1)}>
                    <FiArrowDown />
                  </IconBtn>
                  {items.length > WHY_LIMITS.min && (
                    <IconBtn label={`Hapus poin ${i + 1}`} danger onClick={() => remove(i)}>
                      <FiTrash2 />
                    </IconBtn>
                  )}
                </div>
              </div>
              <div className="grid gap-x-3 sm:grid-cols-[10rem_1fr]">
                <Field label="Ikon" htmlFor={`why-icon-${i}`} className="mb-3 sm:mb-0">
                  <Select id={`why-icon-${i}`} value={it.icon} onChange={(e) => update(i, 'icon', e.target.value)} options={WHY_ICON_OPTIONS} aria-label={`Ikon poin ${i + 1}`} />
                </Field>
                <div className="grid gap-x-3 sm:grid-cols-2">
                  <Field label="Judul" error={errors[`title-${i}`]} hint={`${it.title.length}/${WHY_LIMITS.title}`} htmlFor={`why-title-${i}`} className="mb-3 sm:mb-0">
                    <input
                      className={inputCls}
                      id={`why-title-${i}`}
                      value={it.title}
                      maxLength={WHY_LIMITS.title}
                      onChange={(e) => update(i, 'title', e.target.value)}
                      placeholder="Mis. Tanpa pengawet"
                    />
                  </Field>
                  <Field label="Keterangan" optional hint={`${it.text.length}/${WHY_LIMITS.text}`} htmlFor={`why-text-${i}`} className="mb-0">
                    <input
                      className={inputCls}
                      id={`why-text-${i}`}
                      value={it.text}
                      maxLength={WHY_LIMITS.text}
                      onChange={(e) => update(i, 'text', e.target.value)}
                      placeholder="Mis. Bahan alami pilihan"
                    />
                  </Field>
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btn('soft', 'md')} onClick={add} disabled={items.length >= WHY_LIMITS.max}>
          <FiPlus /> Tambah poin
        </button>
        {isCustom && (
          <button type="button" className={btn('outline', 'md')} onClick={() => setConfirmReset(true)} disabled={saving}>
            <FiRotateCcw /> Kembalikan poin bawaan
          </button>
        )}
        <button type="submit" className={btn('dark', 'md', 'sm:ml-auto')} disabled={saving}>
          <FiSave /> {saving ? 'Menyimpan…' : 'Simpan poin'}
        </button>
      </div>
      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan poin bawaan?"
        message="Poin yang sudah diubah akan diganti dengan Higienis, Kualitas terjaga, dan Kemasan rapi."
        confirmText="Kembalikan"
        danger={false}
        icon={FiRotateCcw}
        onConfirm={() => {
          setConfirmReset(false);
          save(null, 'Poin "Kenapa Capullet?" kembali ke bawaan');
        }}
        onClose={() => setConfirmReset(false)}
      />
    </form>
  );
}

/* ---------------- Tentang Kami ---------------- */
function AboutSections() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => aboutApi.list());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await aboutApi.remove(deleting.id);
      invalidateContent();
      toast.success('Bagian dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <section className={cardPad}>
      <CardTitle
        icon={FiInfo}
        title="Bagian halaman Tentang"
        subtitle="Bagian pertama jadi kisah utama, sisanya jadi kartu."
        action={
          <button type="button" className={btn('dark', 'sm')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah bagian
          </button>
        }
      />
      {data.length === 0 ? (
        <EmptyState icon={FiInfo} title="Belum ada bagian" text="Teks bawaan dipakai sampai kamu menambah bagian." />
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((sec) => (
            <article key={sec.id} className={cn('flex items-start gap-3 rounded-xl border border-line-3 p-3', !sec.isActive && 'opacity-75')}>
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-xs font-extrabold text-link">{sec.order}</span>
              {sec.image && <img src={assetUrl(sec.image)} alt="" className="size-12 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold">
                  {sec.title || '(tanpa judul)'} {!sec.isActive && <FiEyeOff className="text-subtle" aria-label="Nonaktif" />}
                </h3>
                <p className="text-[11px] text-muted">{truncate(sec.content, 160)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn onClick={() => setEditing(sec)} label="Ubah">
                  <FiEdit2 />
                </IconBtn>
                <IconBtn danger onClick={() => setDeleting(sec)} label="Hapus">
                  <FiTrash2 />
                </IconBtn>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <SectionForm
          section={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            invalidateContent();
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus bagian ini?"
        message={`"${deleting?.title || ''}" akan dihapus dari halaman Tentang.`}
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function SectionForm({ section, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(section.id);
  const [form, setForm] = useState({ title: section.title || '', content: section.content || '', order: section.order || '', isActive: section.isActive ?? true, image: section.image || null });
  const [errors, setErrors] = useState({});
  // tanya dulu sebelum menutup bila ada isian yang sudah diubah (Batal, ×, Esc, ketuk di luar)
  const guard = useDiscardGuard(form);
  const close = () => guard.confirmLeave(onClose);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onImage = async (e) => {
    try {
      const dataUrl = await readImageFile(e.target.files?.[0], 1200);
      if (dataUrl) set('image', dataUrl);
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.content.trim().length < 5) {
      setErrors({ content: 'Isi minimal 5 huruf' });
      focusFirstInvalid();
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (isEdit) await aboutApi.update(section.id, payload);
      else await aboutApi.create(payload);
      toast.success(isEdit ? 'Bagian diperbarui' : 'Bagian ditambahkan');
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
    <Modal open size="lg" title={isEdit ? 'Ubah bagian' : 'Bagian baru'} onClose={close} footer={<FormFooter form="section-form" saving={saving} onClose={close} />}>
      <form id="section-form" onSubmit={submit} noValidate>
        <div className="grid gap-x-3 sm:grid-cols-[1fr_150px]">
          <Field label="Judul" optional error={errors.title} htmlFor="sec-title">
            <input className={inputCls} id="sec-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Mis. Visi" />
          </Field>
          <Field label="Urutan" optional hint="Kosongkan untuk taruh paling akhir" htmlFor="sec-order">
            <input className={inputCls} id="sec-order" type="number" min="0" value={form.order} onChange={(e) => set('order', e.target.value)} />
          </Field>
        </div>
        <Field label="Isi" error={errors.content} hint="Tekan Enter dua kali untuk paragraf baru" htmlFor="sec-content">
          <textarea className={inputCls} id="sec-content" rows={6} value={form.content} onChange={(e) => set('content', e.target.value)} />
        </Field>
        <ImagePicker value={form.image} onPick={onImage} onClear={() => set('image', null)} />
        <label className="mt-2 flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Tampilkan
        </label>
      </form>
      {guard.dialog}
    </Modal>
  );
}

/* ---------------- FAQ ---------------- */
function FaqManager() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => faqApi.list());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await faqApi.remove(deleting.id);
      invalidateContent();
      toast.success('FAQ dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <section className={cardPad}>
      <CardTitle
        icon={FiHelpCircle}
        title="FAQ"
        subtitle="Tampil di Beranda & Kontak"
        action={
          <button type="button" className={btn('dark', 'sm')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah FAQ
          </button>
        }
      />
      {data.length === 0 ? (
        <EmptyState icon={FiHelpCircle} title="Belum ada FAQ" />
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((f) => (
            <article key={f.id} className={cn('flex items-start gap-3 rounded-xl border border-line-3 p-3', !f.isActive && 'opacity-75')}>
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-xs font-extrabold text-link">{f.order}</span>
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold">
                  {f.question} {!f.isActive && <FiEyeOff className="shrink-0 text-subtle" aria-label="Nonaktif" />}
                </h3>
                <p className="text-[11px] text-muted">{truncate(f.answer, 180)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn onClick={() => setEditing(f)} label="Ubah">
                  <FiEdit2 />
                </IconBtn>
                <IconBtn danger onClick={() => setDeleting(f)} label="Hapus">
                  <FiTrash2 />
                </IconBtn>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <FaqForm
          faq={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            invalidateContent();
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus FAQ ini?"
        message={`"${deleting?.question}" akan dihapus.`}
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function FaqForm({ faq, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(faq.id);
  const [form, setForm] = useState({ question: faq.question || '', answer: faq.answer || '', order: faq.order || '', isActive: faq.isActive ?? true });
  const [errors, setErrors] = useState({});
  // tanya dulu sebelum menutup bila ada isian yang sudah diubah (Batal, ×, Esc, ketuk di luar)
  const guard = useDiscardGuard(form);
  const close = () => guard.confirmLeave(onClose);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.question.trim().length < 5) errs.question = 'Pertanyaan minimal 5 huruf';
    if (form.answer.trim().length < 5) errs.answer = 'Jawaban minimal 5 huruf';
    setErrors(errs);
    focusFirstInvalid();
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (isEdit) await faqApi.update(faq.id, payload);
      else await faqApi.create(payload);
      toast.success(isEdit ? 'FAQ diperbarui' : 'FAQ ditambahkan');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title={isEdit ? 'Ubah FAQ' : 'FAQ baru'} onClose={close} footer={<FormFooter form="faq-form" saving={saving} onClose={close} />}>
      <form id="faq-form" onSubmit={submit} noValidate>
        <Field label="Pertanyaan" error={errors.question} htmlFor="faq-q">
          <input className={inputCls} id="faq-q" value={form.question} onChange={(e) => set('question', e.target.value)} />
        </Field>
        <Field label="Jawaban" error={errors.answer} htmlFor="faq-a">
          <textarea className={inputCls} id="faq-a" rows={4} value={form.answer} onChange={(e) => set('answer', e.target.value)} />
        </Field>
        <Field label="Urutan" optional hint="Kosongkan untuk taruh paling akhir" htmlFor="faq-order">
          <input className={inputCls} id="faq-order" type="number" min="0" value={form.order} onChange={(e) => set('order', e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Tampilkan
        </label>
      </form>
      {guard.dialog}
    </Modal>
  );
}

/* ---------------- komponen kecil ---------------- */
const IconBtn = ({ onClick, label, danger, children }) => (
  <button
    type="button"
    className={cn('grid size-9 place-items-center rounded-full border-0 bg-transparent text-[16px]', danger ? 'text-subtle hover:bg-danger-soft hover:text-danger' : 'text-navy hover:bg-sky-soft')}
    onClick={onClick}
    aria-label={label}
  >
    {children}
  </button>
);

const FormFooter = ({ form, saving, onClose }) => (
  <>
    <button type="button" className={btn('soft')} onClick={onClose}>
      Batal
    </button>
    <button type="submit" form={form} className={btn('dark')} disabled={saving}>
      {saving ? 'Menyimpan…' : 'Simpan'}
    </button>
  </>
);

const SaveBar = ({ saving, label }) => (
  <div className="fixed inset-x-0 bottom-0 z-[120] flex justify-end gap-2.5 border-t border-line bg-bg/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm lg:left-[260px] lg:pr-7">
    <button type="submit" className={btn('dark', 'lg', 'w-full lg:w-auto lg:min-w-48')} disabled={saving}>
      <FiSave /> {saving ? 'Menyimpan…' : label}
    </button>
  </div>
);

function ImagePicker({ value, onPick, onClear }) {
  return (
    <Field label="Foto" optional>
      <div className="flex items-center gap-3">
        {value ? (
          <img src={assetUrl(value)} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-bg text-xl text-subtle">
            <FiImage />
          </span>
        )}
        <label className={btn('soft', 'sm', 'cursor-pointer')}>
          <FiUpload /> {value ? 'Ganti' : 'Pilih foto'}
          <input type="file" accept="image/*" hidden onChange={onPick} />
        </label>
        {value && (
          <button type="button" className={btn('soft', 'sm')} onClick={onClear}>
            <FiX /> Hapus
          </button>
        )}
      </div>
    </Field>
  );
}
