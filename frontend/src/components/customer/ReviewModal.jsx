import { useState } from 'react';
import { Modal } from '../common/Modal';
import { Field, StarInput } from '../common/Form';
import { reviewApi } from '../../services';
import { useToast } from '../common/ToastContext';
import Honeypot from '../common/Honeypot';
import { btn, inputCls } from '../../utils/ui';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';

const EMPTY = { name: '', rating: 0, comment: '' };

/** Use case: Buat Ulasan – modal "Tulis ulasan" di beranda. Ulasan berlaku untuk toko (tabel testimoni). */
export default function ReviewModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot anti-bot
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Isi nama kamu';
    if (!form.rating) errs.rating = 'Ketuk bintang untuk memberi nilai';
    if (form.comment.trim().length < 5) errs.comment = 'Ulasan minimal 5 huruf';
    setErrors(errs);
    focusFirstInvalid();
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await reviewApi.create({ name: form.name, rating: form.rating, comment: form.comment, website });
      toast.success('Ulasan terkirim dan akan tampil setelah ditinjau admin. Terima kasih!');
      setForm(EMPTY);
      onCreated?.();
      onClose();
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Tulis ulasan"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="review-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Mengirim…' : 'Kirim ulasan'}
          </button>
        </>
      }
    >
      <form id="review-form" onSubmit={submit} noValidate>
        <Field label="Rating" required error={errors.rating}>
          <StarInput value={form.rating} onChange={(v) => set('rating', v)} />
        </Field>
        <Field label="Nama" required error={errors.name} htmlFor="rv-name">
          <input className={inputCls} id="rv-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama kamu" maxLength={100} />
        </Field>
        <Field label="Ulasan" required error={errors.comment} htmlFor="rv-comment" hint={`${form.comment.length}/500`}>
          <textarea
            className={inputCls}
            id="rv-comment"
            rows={4}
            value={form.comment}
            onChange={(e) => set('comment', e.target.value)}
            placeholder="Gimana rasa dan kemasannya?"
            maxLength={500}
          />
        </Field>
        <Honeypot value={website} onChange={setWebsite} />
        <p className="-mt-1 text-xs leading-relaxed text-muted">
          Nama dan ulasanmu akan tampil di website Capullet setelah ditinjau admin.{' '}
          <a href="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline-offset-2 hover:underline">
            Kebijakan Privasi
          </a>
        </p>
      </form>
    </Modal>
  );
}
