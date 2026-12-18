import { FiMessageCircle, FiShield } from 'react-icons/fi';
import { Page, PageHead } from '../../components/customer/PublicUI';
import { useContent } from '../../services/contentService';
import { STORE } from '../../utils/config';
import { formatDate } from '../../utils/format';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { PrivacyText, fillPlaceholders } from '../../utils/privacyPolicy';
import { btn, card, cn } from '../../utils/ui';

/** Tanggal teks bawaan; bila admin sudah mengubah isi, dipakai tanggal perubahan terakhir. */
const DEFAULT_UPDATED = '18 Desember 2026';

/**
 * Halaman publik Kebijakan Privasi (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi).
 * Isi bagian-bagiannya diatur admin di Konten toko → tab Privasi; kotak kontak WhatsApp di bawah selalu tampil.
 */
export default function KebijakanPrivasi() {
  const content = useContent();

  const updated = content.privacyCustom && content.privacyUpdatedAt ? formatDate(content.privacyUpdatedAt) : DEFAULT_UPDATED;
  const deletionWa = waLink(`Halo ${STORE.name}, saya ingin meminta penghapusan data pribadi saya.`, content.whatsapp);
  let number = 0;

  return (
    <Page>
      <PageHead title="Kebijakan Privasi" subtitle={`Terakhir diperbarui ${updated}`} />

      <article className="max-w-[760px]">
        {content.privacy.map((section, i) => {
          const text = fillPlaceholders(section.content, content);
          if (!section.title) return <PrivacyText key={i} text={text} className="mb-2" />;
          number += 1;
          return (
            <section key={i}>
              <h2 className="mt-8 mb-3 font-display text-xl font-bold text-navy lg:text-2xl">
                {number}. {fillPlaceholders(section.title, content)}
              </h2>
              <PrivacyText text={text} />
            </section>
          );
        })}

        <div className={cn(card, 'mt-8 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between')}>
          <p className="flex items-start gap-2.5 text-sm text-body">
            <FiShield aria-hidden className="mt-0.5 shrink-0 text-lg text-link" />
            <span>
              Pertanyaan atau permintaan penghapusan data dapat dikirim lewat WhatsApp
              {content.email ? (
                <>
                  {' '}
                  atau email <strong className="text-navy">{content.email}</strong>
                </>
              ) : null}
              .
            </span>
          </p>
          <a href={deletionWa} target="_blank" rel="noopener noreferrer" className={btn('wa', 'md', 'shrink-0')}>
            <FiMessageCircle /> Hubungi lewat WhatsApp
          </a>
        </div>
      </article>
    </Page>
  );
}
