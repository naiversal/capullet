import { useEffect, useRef, useState } from 'react';
import { FiMessageCircle, FiInstagram, FiMail, FiNavigation, FiMapPin, FiClock } from 'react-icons/fi';
import { STORE } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { Page, PageHead, Section, SectionHead } from '../../components/customer/PublicUI';
import { Badge, CardTitle } from '../../components/common/Feedback';
import { btn, card, cn } from '../../utils/ui';

/** Status buka/tutup berdasarkan jam operasional (WITA, UTC+8). */
function isOpenNow() {
  const now = new Date();
  const wita = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  const day = wita.getDay();
  const minutes = wita.getHours() * 60 + wita.getMinutes();
  return day >= 1 && day <= 6 && minutes >= 8 * 60 && minutes < 17 * 60;
}

const TONES = {
  wa: 'bg-[#e6f9ee] text-[#1aa957]',
  ig: 'bg-[#fde7f3] text-[#d6246e]',
  mail: 'bg-sky-soft text-link',
};

/**
 * Peta Google Maps yang selalu memenuhi kotaknya.
 * Google Maps menggambar peta sesuai ukuran saat pertama dimuat; bila kotak berubah ukuran
 * (HP diputar, jendela diubah), peta dimuat ulang agar tidak tersisa area kosong.
 */
function MapEmbed({ address }) {
  const boxRef = useRef(null);
  const [size, setSize] = useState('');
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    let timer;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      clearTimeout(timer);
      // tunggu ukuran stabil dulu; perubahan kecil (<24px) diabaikan
      timer = setTimeout(() => setSize((prev) => {
        const [w, h] = prev.split('x').map(Number);
        return prev && Math.abs(w - width) < 24 && Math.abs(h - height) < 24 ? prev : `${Math.round(width)}x${Math.round(height)}`;
      }), 300);
    });
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);
  return (
    <div ref={boxRef} className="relative h-80 overflow-hidden bg-[#e2efe5] lg:h-auto lg:min-h-[220px] lg:flex-1">
      {size && (
        <iframe
          key={size}
          title="Peta lokasi Capullet"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
          className="absolute inset-0 size-full border-0"
        />
      )}
    </div>
  );
}

export default function Kontak() {
  const open = isOpenNow();
  const content = useContent();
  const contacts = [
    { title: 'WhatsApp', value: content.phone_display, action: 'Chat', href: waLink(`Halo ${STORE.name}, saya mau tanya.`, content.whatsapp), icon: FiMessageCircle, tone: 'wa' },
    { title: 'Instagram', value: `@${content.instagram}`, action: 'Ikuti', href: `https://instagram.com/${content.instagram}`, icon: FiInstagram, tone: 'ig' },
    { title: 'Email', value: content.email, action: 'Kirim', href: `mailto:${content.email}`, icon: FiMail, tone: 'mail' },
  ];

  return (
    <Page>
      <PageHead title="Kontak" subtitle="Tanya atau pesan, kami siap bantu." />

      {/* HP: Lokasi → Jam buka → Kontak.
          Desktop: peta di kiri (tinggi mengikuti kolom kanan), kanan: Hubungi kami lalu Jam buka,
          sehingga judul "Lokasi" & "Hubungi kami" sejajar dan bawah kedua kolom rata. */}
      <div className="lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <Section className="pt-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:pt-0">
          <SectionHead title="Lokasi" />
          <div className={cn(card, 'overflow-hidden rounded-3xl lg:flex lg:flex-1 lg:flex-col')}>
            <MapEmbed address={content.address} />
            <div className="flex flex-col gap-2 p-4 lg:p-5">
              <strong className="text-base font-semibold">{content.maps_name}</strong>
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                5,0 <span className="tracking-[1px] text-star">★★★★★</span>
              </div>
              <div className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <FiMapPin aria-hidden className="mt-1 shrink-0 text-link" />
                <span>{content.address}</span>
              </div>
              <a href={content.maps_url} target="_blank" rel="noreferrer" className={btn('dark', 'md', 'mt-2 w-full sm:w-auto sm:self-start')}>
                <FiNavigation /> Buka di Maps
              </a>
            </div>
          </div>
        </Section>

          <Section className="pt-6 lg:col-start-2 lg:row-start-2 lg:pt-6">
            <div className={cn(card, 'rounded-3xl p-4 lg:h-full lg:p-5')}>
              <CardTitle icon={FiClock} title="Jam buka" action={<Badge tone={open ? 'success' : 'danger'} dot={false}>{open ? 'Buka' : 'Tutup'}</Badge>} />
              {content.hours.map((h) => (
                <div key={h.day} className="flex justify-between border-t border-line-3 py-3 text-[15px]">
                  <span className="text-muted">{h.day}</span>
                  <strong className={cn('font-semibold tabular-nums', !h.open && 'text-danger')}>{h.time}</strong>
                </div>
              ))}
            </div>
          </Section>

          <Section className="pt-6 lg:col-start-2 lg:row-start-1 lg:pt-0">
            <SectionHead title="Hubungi kami" />
            <ul className={cn(card, 'divide-y divide-line-3 overflow-hidden rounded-3xl')}>
              {contacts.map((c) => (
                <li key={c.title}>
                  <a href={c.href} target="_blank" rel="noreferrer" className="flex min-h-[72px] items-center gap-3.5 px-4 py-3 transition hover:bg-bg">
                    <span className={cn('grid size-12 shrink-0 place-items-center rounded-full text-[22px]', TONES[c.tone])}>
                      <c.icon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[15px] font-semibold">{c.title}</strong>
                      <span className="block truncate text-sm text-muted">{c.value}</span>
                    </span>
                    <span className={cn('inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold', TONES[c.tone])}>{c.action}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Section>
      </div>
    </Page>
  );
}
