import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiUser, FiLock, FiEye, FiEyeOff, FiArrowLeft, FiShield, FiRefreshCw } from 'react-icons/fi';
import { SESSION_EXPIRED_KEY, useAuth } from '../../components/common/AuthContext';
import { useToast } from '../../components/common/ToastContext';
import { Field } from '../../components/common/Form';
import { STORE } from '../../utils/config';
import { btn, inputBare, inputIconWrap, squareBtn } from '../../utils/ui';
import { focusFirstInvalid } from '../../utils/focusFirstInvalid';

const makeCaptcha = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

/**
 * Use case: Login (Admin) – nama pengguna, kata sandi, dan kode keamanan.
 * Catatan: kode keamanan di sini dicek di sisi browser; di backend nanti sebaiknya
 * dibuat & divalidasi server (atau diganti reCAPTCHA) + rate limit login.
 */
export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '', captcha: '' });
  const [captcha, setCaptcha] = useState(makeCaptcha);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  // dikeluarkan otomatis karena sesi habis → beri tahu sekali
  const [expired] = useState(() => sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1');
  useEffect(() => {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  }, []);

  const refreshCaptcha = useCallback(() => {
    setCaptcha(makeCaptcha());
    setForm((f) => ({ ...f, captcha: '' }));
  }, []);

  // Halaman login tidak bisa digeser/memantul (lihat index.css: html.login-root)
  useEffect(() => {
    document.documentElement.classList.add('login-root');
    return () => document.documentElement.classList.remove('login-root');
  }, []);

  // sudah login (termasuk tepat setelah login berhasil) → kembali ke halaman yang tadi dibuka
  if (isAuthenticated) return <Navigate to={location.state?.from || '/admin'} replace />;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = 'Isi nama pengguna';
    if (!form.password) errs.password = 'Isi kata sandi';
    if (!form.captcha.trim()) errs.captcha = 'Ketik kode keamanan';
    else if (form.captcha.trim().toUpperCase() !== captcha) errs.captcha = 'Kode belum cocok. Coba lagi atau ganti kode.';
    setErrors(errs);
    focusFirstInvalid();
    setError('');
    if (Object.keys(errs).length) {
      if (errs.captcha && form.captcha) refreshCaptcha();
      return;
    }

    setLoading(true);
    try {
      const user = await login(form.username.trim(), form.password);
      toast.success(`Halo, ${user.name}!`);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col bg-bg lg:items-center lg:justify-center lg:p-6">
      <div className="flex w-full flex-1 flex-col lg:max-w-[440px] lg:flex-none lg:overflow-hidden lg:rounded-[28px] lg:bg-white lg:shadow-soft">
        {/* Kepala melengkung: tombol kembali, logo, sapaan (mengikuti referensi desain, warna Capullet) */}
        <header className="relative overflow-hidden bg-[linear-gradient(160deg,var(--color-sky)_0%,var(--color-sky-2)_100%)] px-5 pt-4 pb-16 text-center text-navy">
          <span aria-hidden className="absolute -top-16 -right-12 size-44 rounded-full bg-white/25" />
          <span aria-hidden className="absolute top-24 -left-16 size-36 rounded-full bg-white/20" />
          <Link
            to="/"
            className="relative grid size-11 place-items-center rounded-full text-xl text-navy transition hover:bg-white/40"
            aria-label="Kembali ke toko"
          >
            <FiArrowLeft />
          </Link>
          <span className="relative mx-auto mt-1 grid size-16 place-items-center rounded-2xl bg-white shadow-sm">
            <img src="/logo.png" alt={STORE.name} className="h-9 w-12 object-contain" />
          </span>
          <h1 className="relative mt-4 font-display text-[28px] leading-tight font-bold">Selamat datang</h1>
          <p className="relative mt-1 text-sm text-navy/75">Masuk untuk melanjutkan</p>
          <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-10 w-full fill-bg lg:fill-white">
            <path d="M0 40V22C70 2 140 0 200 10s130 22 200 2v28Z" />
          </svg>
        </header>

        <form className="relative -mt-8 flex flex-1 flex-col px-5 pb-6" onSubmit={submit} noValidate>
          <div className="rounded-[20px] border border-line bg-white p-4 shadow-soft lg:border-0 lg:p-1 lg:shadow-none">
            {error ? (
              <div className="mb-3 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">
                {error}
              </div>
            ) : (
              expired && (
                <div className="mb-3 rounded-xl bg-sky-soft px-3 py-2.5 text-sm text-navy" role="status">
                  Sesi berakhir. Silakan login kembali untuk melanjutkan.
                </div>
              )
            )}

            <Field label="Nama pengguna" error={errors.username} htmlFor="login-user">
              <div className={inputIconWrap}>
                <FiUser aria-hidden />
                <input className={inputBare} id="login-user" autoComplete="username" value={form.username} onChange={(e) => set('username', e.target.value)} placeholder="Nama pengguna" />
              </div>
            </Field>
            <Field label="Kata sandi" error={errors.password} htmlFor="login-password">
              <div className={inputIconWrap}>
                <FiLock aria-hidden />
                <input
                  className={inputBare}
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  placeholder="Kata sandi"
                />
                <button
                  type="button"
                  className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full border-0 bg-transparent text-lg text-muted hover:text-navy"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPw ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </Field>
            <Field label="Kode keamanan" error={errors.captcha} htmlFor="login-captcha">
              <div className="mb-2 flex gap-2">
                <div
                  className="grid h-11 flex-1 place-items-center rounded-xl bg-sky-soft bg-[repeating-linear-gradient(-35deg,transparent_0_9px,rgb(28_143_204/0.08)_9px_11px)] text-xl font-extrabold tracking-[8px] text-navy italic select-none"
                  aria-label={`Kode keamanan: ${captcha.split('').join(' ')}`}
                  data-captcha
                >
                  {captcha}
                </div>
                <button type="button" className={squareBtn('border-0 bg-sky-soft')} onClick={refreshCaptcha} aria-label="Ganti kode">
                  <FiRefreshCw />
                </button>
              </div>
              <div className={inputIconWrap}>
                <FiShield aria-hidden />
                <input
                  className={inputBare + ' uppercase'}
                  id="login-captcha"
                  value={form.captcha}
                  onChange={(e) => set('captcha', e.target.value.toUpperCase())}
                  placeholder="Ketik kode di atas"
                  autoComplete="off"
                  maxLength={5}
                />
              </div>
            </Field>

            <button type="submit" className={btn('dark', 'lg', 'mt-2 w-full rounded-2xl')} disabled={loading}>
              {loading ? 'Memproses…' : 'Masuk'}
            </button>
          </div>

          <p className="mt-auto pt-6 text-center text-xs text-muted lg:pt-5">© {new Date().getFullYear()} Capullet. All rights reserved.</p>
        </form>
      </div>
    </main>
  );
}
