import { Link } from 'react-router-dom';
import { FiMapPin, FiMessageCircle, FiInstagram, FiMail, FiLock, FiDownload } from 'react-icons/fi';
import { useContent } from '../../services/contentService';
import { STORE } from '../../utils/config';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { NAV } from './Navbar';
import { useInstallAction } from './InstallPrompt';
import { groupSchedule } from '../../utils/openingHours';

/** Footer gelap – info toko, menu & jam operasional (dari Kelola Konten). */
export default function Footer() {
  const content = useContent();
  // Tautan tetap "Pasang aplikasi" – hanya tampil bila web memang bisa di-install di perangkat ini
  const install = useInstallAction('store');
  const social = 'grid size-11 place-items-center rounded-full bg-white/10 text-lg text-sky transition hover:bg-white/18';
  return (
    <footer className="mt-12 bg-navy shadow-[0_2px_0_0_var(--color-navy)] pt-8 pb-[max(calc(96px+env(safe-area-inset-bottom)),var(--floating-bar-space,0px))] text-foot lg:mt-20 lg:pt-14 lg:pb-8">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-10 lg:px-8">
        <div className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
          {/* Logo versi putih (transparan) agar menyatu dengan latar navy footer */}
          <Link to="/" className="self-start" aria-label="Beranda">
            <img src="/logo-white.webp" alt={STORE.name} width={404} height={160} loading="lazy" className="h-11 w-auto lg:h-12" />
          </Link>
          <p className="max-w-[420px] text-sm leading-relaxed">{content.footer_description}</p>
          <p className="flex max-w-[420px] items-start gap-2.5 text-sm leading-relaxed">
            <FiMapPin aria-hidden className="mt-0.5 shrink-0 text-base text-sky" />
            <span>{content.address}</span>
          </p>
          <div className="flex gap-2.5">
            <a href={waLink(`Halo ${STORE.name}, saya mau tanya.`, content.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={social}>
              <FiMessageCircle />
            </a>
            {content.instagram && (
              <a href={`https://instagram.com/${content.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className={social}>
                <FiInstagram />
              </a>
            )}
            {content.email && (
              <a href={`mailto:${content.email}`} aria-label="Email" className={social}>
                <FiMail />
              </a>
            )}
          </div>
          {install.available && (
            <button
              type="button"
              onClick={install.start}
              className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <FiDownload aria-hidden className="text-sky" /> Pasang aplikasi
            </button>
          )}
          {install.sheet}
        </div>
        <div>
          <h2 className="mb-3 font-display text-base font-bold text-white">Jelajahi</h2>
          <ul className="grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="inline-flex min-h-11 items-center text-foot hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-display text-base font-bold text-white">Jam buka</h2>
          {content.status === 'tutup' && <p className="mb-2 text-sm font-semibold text-white">Sedang tutup sementara</p>}
          <dl className="flex flex-col gap-2 text-sm">
            {groupSchedule(content.hours).map((g) => (
              <div key={g.label} className="flex justify-between gap-4 sm:flex-col sm:gap-0.5 lg:flex-row">
                <dt>{g.label}</dt>
                <dd className={g.closed ? 'text-subtle-dark' : 'font-semibold text-white'}>{g.time}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-white/12 pt-5 text-xs text-subtle-dark sm:col-span-2 lg:col-span-full">
          <p>
            © {new Date().getFullYear()} Capullet. All rights reserved.{' '}
            <Link to="/kebijakan-privasi" className="-my-3.5 ml-1 inline-block py-3.5 whitespace-nowrap text-subtle-dark underline-offset-2 transition hover:text-white hover:underline">
              Kebijakan Privasi
            </Link>
          </p>
          {/* Akses panel admin: sengaja kecil & pudar agar tidak mengganggu pembeli. /admin → login bila belum masuk.
              Sengaja <a> biasa (muat ulang penuh), bukan <Link>: Safari iPhone membaca manifest dari HTML yang dimuat,
              jadi pindah lewat React akan memasang aplikasi toko, bukan Capullet Admin. */}
          <a href="/admin" className="-my-3.5 inline-flex shrink-0 items-center gap-1 py-3.5 text-subtle-dark no-underline transition hover:text-white">
            <FiLock aria-hidden className="text-[11px]" />
            Masuk admin
          </a>
        </div>
      </div>
    </footer>
  );
}
