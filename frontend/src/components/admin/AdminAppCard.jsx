import { FiCheckCircle, FiDownload } from 'react-icons/fi';
import { CardTitle } from '../common/Feedback';
import { IosInstallSteps } from '../common/InstallPrompt';
import { APPS, useInstallApp } from '../../utils/installApp';
import { btn, cardPad, cn } from '../../utils/ui';

/** Kartu "Aplikasi admin" di halaman Akun: pasang panel admin sebagai aplikasi terpisah (PWA). */
export default function AdminAppCard() {
  const { installed, canPrompt, ios, inApp, install } = useInstallApp('admin');

  let body;
  if (installed) {
    body = (
      <p className="flex items-center gap-2 font-semibold text-success">
        <FiCheckCircle aria-hidden /> Kamu sedang memakai aplikasi Capullet Admin.
      </p>
    );
  } else if (inApp) {
    body = <p>Buka halaman ini di Chrome atau Safari untuk memasang aplikasi.</p>;
  } else if (canPrompt) {
    body = (
      <button type="button" onClick={install} className={btn('dark', 'md', 'self-start')}>
        <FiDownload aria-hidden /> Pasang aplikasi admin
      </button>
    );
  } else if (ios) {
    body = <IosInstallSteps />;
  } else {
    body = <p>Buka menu browser lalu pilih <b>Install / Pasang aplikasi</b>. Bila pilihan itu tidak ada, kemungkinan aplikasi sudah terpasang di perangkat ini.</p>;
  }

  return (
    <section className={cn(cardPad, 'flex flex-col gap-3 text-[13px] leading-relaxed text-muted')}>
      <CardTitle title="Aplikasi admin" />
      <div className="flex items-start gap-3">
        <img src={APPS.admin.icon} alt="" className="size-11 shrink-0 rounded-xl" />
        <p>
          Pasang panel admin sebagai aplikasi <b className="text-navy">Capullet Admin</b>: langsung terbuka di dashboard, terpisah dari aplikasi toko untuk pelanggan.
        </p>
      </div>
      {body}
    </section>
  );
}
