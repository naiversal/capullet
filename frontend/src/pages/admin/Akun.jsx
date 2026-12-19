import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiLock, FiEye, FiEyeOff, FiShield, FiAlertTriangle, FiActivity, FiChevronRight } from 'react-icons/fi';
import { useAuth } from '../../components/common/AuthContext';
import { useToast } from '../../components/common/ToastContext';
import { PageHeader } from '../../components/admin/PageHeader';
import { Field } from '../../components/common/Form';
import { CardTitle } from '../../components/common/Feedback';
import AdminAppCard from '../../components/admin/AdminAppCard';
import { btn, cardPad, cn, inputBare, inputIconWrap, linkChev } from '../../utils/ui';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Penilaian sederhana kekuatan kata sandi (hanya panduan; aturan final ada di server). */
function strengthOf(pw) {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (pw.length < 8) return { label: 'Terlalu pendek', tone: 'bg-danger', width: '20%' };
  if (score <= 2) return { label: 'Lemah', tone: 'bg-danger', width: '35%' };
  if (score === 3) return { label: 'Cukup', tone: 'bg-amber', width: '60%' };
  if (score === 4) return { label: 'Kuat', tone: 'bg-success', width: '80%' };
  return { label: 'Sangat kuat', tone: 'bg-success', width: '100%' };
}

function PasswordInput({ id, value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className={inputIconWrap}>
      <FiLock aria-hidden />
      <input
        className={inputBare}
        id={id}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={72}
      />
      <button
        type="button"
        className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full border-0 bg-transparent text-lg text-muted hover:text-navy"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
      >
        {show ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  );
}

/** Use case: Akun admin – lihat profil & ganti kata sandi */
export default function Akun() {
  const { user, changePassword } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const strength = strengthOf(form.newPassword);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Isi kata sandi saat ini';
    if (form.newPassword.length < 8) errs.newPassword = 'Minimal 8 karakter';
    else if (form.newPassword === form.currentPassword) errs.newPassword = 'Harus berbeda dari kata sandi lama';
    if (form.confirmPassword !== form.newPassword) errs.confirmPassword = 'Konfirmasi tidak sama dengan kata sandi baru';
    setErrors(errs);
    focusFirstInvalid();
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY);
      toast.success('Kata sandi diperbarui. Perangkat lain yang masih login otomatis dikeluarkan.');
    } catch (err) {
      setErrors(err.errors || {});
      focusFirstInvalid();
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader crumbs={[{ label: 'Akun' }]} title="Akun" subtitle="Profil admin & keamanan akun" />

      {user?.weakPassword && (
        <div className="mb-4 flex items-start gap-3 rounded-card border border-warning/30 bg-warning-soft p-3.5 text-[13px] text-navy" role="alert">
          <FiAlertTriangle aria-hidden className="mt-0.5 shrink-0 text-lg text-warning" />
          <p>
            <strong>Kata sandimu masih bawaan atau mudah ditebak.</strong> Ganti sekarang lewat formulir di bawah sebelum website dipakai pelanggan.
          </p>
        </div>
      )}

      {/* desktop: kedua kolom sama tinggi – kartu "Keamanan akun" memanjang mengikuti kartu Ganti kata sandi */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col gap-4">
          <section className={cardPad}>
            <CardTitle title="Profil" />
            <dl className="grid gap-3 text-[13px]">
              <div>
                <dt className="text-xs text-muted">Nama pengguna</dt>
                <dd className="font-semibold">{user?.username}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Email</dt>
                <dd className="font-semibold">{user?.email || '–'}</dd>
              </div>
            </dl>
          </section>
          <AdminAppCard />
          <section className={cn(cardPad, 'flex flex-col text-[13px] leading-relaxed text-muted lg:flex-1')}>
            <CardTitle title="Keamanan akun" />
            <ul className="flex list-disc flex-col gap-1.5 pl-4">
              <li>Setelah kata sandi diganti, semua perangkat lain yang masih login otomatis dikeluarkan.</li>
              <li>Login dikunci 15 menit setelah 5 kali salah kata sandi.</li>
              <li>Saat menekan Keluar, sesi di perangkat itu langsung tidak berlaku lagi.</li>
            </ul>
            <Link to="/admin/log" className={cn(linkChev, 'mt-3 gap-1.5 self-start lg:mt-auto lg:pt-3')}>
              <FiActivity aria-hidden /> Lihat log aktivitas <FiChevronRight />
            </Link>
          </section>
        </div>

        <section className={cardPad}>
          <CardTitle title="Ganti kata sandi" />
          <form onSubmit={submit} noValidate>
            {/* username tersembunyi membantu password manager menyimpan sandi untuk akun yang benar */}
            <input type="text" name="username" autoComplete="username" value={user?.username || ''} readOnly hidden />
            <Field label="Kata sandi saat ini" error={errors.currentPassword} htmlFor="pw-current">
              <PasswordInput id="pw-current" value={form.currentPassword} onChange={(v) => set('currentPassword', v)} autoComplete="current-password" placeholder="Kata sandi sekarang" />
            </Field>
            <Field label="Kata sandi baru" error={errors.newPassword} hint="Minimal 8 karakter. Gabungkan huruf besar, huruf kecil, angka, dan simbol." htmlFor="pw-new">
              <PasswordInput id="pw-new" value={form.newPassword} onChange={(v) => set('newPassword', v)} autoComplete="new-password" placeholder="Kata sandi baru" />
              {strength && (
                <div className="flex items-center gap-2" aria-live="polite">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span className={cn('block h-full rounded-full transition-all', strength.tone)} style={{ width: strength.width }} />
                  </span>
                  <span className="w-24 text-right text-xs font-semibold text-muted">{strength.label}</span>
                </div>
              )}
            </Field>
            <Field label="Ulangi kata sandi baru" error={errors.confirmPassword} htmlFor="pw-confirm">
              <PasswordInput id="pw-confirm" value={form.confirmPassword} onChange={(v) => set('confirmPassword', v)} autoComplete="new-password" placeholder="Ketik ulang kata sandi baru" />
            </Field>
            <button type="submit" className={btn('dark', 'md', 'w-full sm:w-auto')} disabled={saving}>
              <FiShield /> {saving ? 'Menyimpan…' : 'Simpan kata sandi baru'}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}