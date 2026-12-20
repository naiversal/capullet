/**
 * Kebijakan Privasi yang bisa diedit admin (Konten toko → tab Privasi).
 * Disimpan di pengaturan_toko.privacy_policy sebagai [{ title, content }].
 *
 * Format isi (sederhana, tanpa HTML):
 *  - baris kosong        → paragraf baru
 *  - baris diawali "- "  → poin (daftar berbutir)
 *  - **teks**            → cetak tebal
 *  - {nama_toko} {whatsapp} {email} {alamat} {instagram} → diganti otomatis dari Info toko
 * Bagian tanpa judul ditampilkan sebagai pembuka (tanpa nomor).
 */
import { Fragment } from 'react';
import { STORE } from './config';
import { formatPhoneDisplay } from './formatLinkWhatsApp';

export const PRIVACY_PLACEHOLDERS = ['{nama_toko}', '{whatsapp}', '{email}', '{alamat}', '{instagram}'];

/** Teks bawaan – dipakai bila admin belum pernah mengubah (atau menekan "Kembalikan teks bawaan"). */
export const DEFAULT_PRIVACY = [
  {
    title: '',
    content:
      '{nama_toko} Pangan Lumintu ("kami") menghargai privasi pelanggan. Halaman ini menjelaskan data pribadi apa yang kami kumpulkan lewat website ini, untuk apa data itu dipakai, berapa lama disimpan, dan bagaimana kamu bisa meminta data tersebut dihapus.',
  },
  {
    title: 'Data yang kami kumpulkan',
    content: [
      '- **Saat memesan:** nama, nomor WhatsApp, metode pengambilan/pengiriman, alamat (bila diantar), metode pembayaran, catatan pesanan, dan produk yang dipesan. Data ini **tidak tampil** di website; hanya admin toko yang dapat melihatnya.',
      '- **Saat menulis ulasan:** nama, rating, dan isi ulasan. Nama dan ulasan **dapat ditampilkan** di website.',
      '',
      'Website ini tidak meminta email, tidak memasang alat pelacak atau iklan, dan tidak memproses pembayaran secara online. Isi keranjang disimpan di browser kamu sendiri (penyimpanan lokal) sampai pesanan dikirim. Halaman Kontak menampilkan peta dari Google Maps; saat peta dimuat, Google dapat memproses data sesuai kebijakan privasi Google.',
    ].join('\n'),
  },
  {
    title: 'Untuk apa data dipakai',
    content: [
      '- Memproses pesanan dan menghubungimu lewat WhatsApp untuk konfirmasi, pembayaran, ongkos kirim, dan pengambilan/pengiriman.',
      '- Mencatat penjualan untuk pembukuan usaha.',
      '- Menampilkan ulasan dan menganalisis sentimennya (positif, negatif, atau campuran) secara otomatis untuk perbaikan produk dan layanan.',
      '',
      '**Kami tidak menjual, menyewakan, atau membagikan data pribadimu kepada pihak lain untuk kepentingan apa pun.**',
    ].join('\n'),
  },
  {
    title: 'Ulasan dari Google Maps',
    content:
      'Sebagian ulasan di website ini berasal dari ulasan publik {nama_toko} di Google Maps, ditampilkan bersama nama akun Google pengulasnya. Bila kamu adalah pemilik ulasan tersebut dan tidak ingin ulasanmu ditampilkan di website ini, hubungi kami dan kami akan menghapusnya.',
  },
  {
    title: 'Penyimpanan & keamanan',
    content: [
      '- Data disimpan di server database toko dan hanya dapat diakses admin {nama_toko} melalui panel admin yang dilindungi kata sandi.',
      '- Kata sandi admin disimpan dalam bentuk acak satu arah (hash), percobaan login dibatasi, dan setiap aktivitas admin dicatat.',
      '- Data pesanan disimpan selama masih dibutuhkan untuk pencatatan transaksi dan pembukuan usaha, atau sampai kamu meminta penghapusan.',
    ].join('\n'),
  },
  {
    title: 'Hakmu & cara meminta penghapusan data',
    content:
      'Kamu berhak menanyakan data apa yang kami simpan tentangmu, meminta data diperbaiki, atau meminta data dihapus. Caranya cukup kirim pesan WhatsApp ke {nama_toko} dengan menyebutkan nama dan nomor WhatsApp yang dipakai saat memesan (atau nama pada ulasan). Admin akan menghapus pesanan atau ulasan terkait dari sistem dan mengabarimu setelah selesai.',
  },
  {
    title: 'Perubahan kebijakan',
    content: 'Kebijakan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir selalu tercantum di bagian atas halaman ini.',
  },
];

/** Ganti {placeholder} dengan data dari Info toko. */
export function fillPlaceholders(text, content = {}) {
  const values = {
    '{nama_toko}': STORE.name,
    '{whatsapp}': formatPhoneDisplay(content.whatsapp),
    '{email}': content.email || '',
    '{alamat}': content.address || '',
    '{instagram}': content.instagram ? `@${content.instagram}` : '',
  };
  return String(text || '').replace(/\{(nama_toko|whatsapp|email|alamat|instagram)\}/g, (m) => values[m] ?? m);
}

/** **tebal** → <strong>. Aman: hanya membuat elemen React, tidak memakai HTML mentah. */
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={i} className="font-semibold text-navy">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Ubah isi satu bagian menjadi paragraf & daftar berbutir. */
export function PrivacyText({ text, className = '' }) {
  const blocks = [];
  let para = [];
  let bullets = [];
  const flushPara = () => {
    if (para.length) blocks.push({ type: 'p', lines: para });
    para = [];
  };
  const flushList = () => {
    if (bullets.length) blocks.push({ type: 'ul', items: bullets });
    bullets = [];
  };
  String(text || '')
    .split('\n')
    .forEach((raw) => {
      const line = raw.trim();
      if (!line) {
        flushPara();
        flushList();
      } else if (/^[-•*]\s+/.test(line)) {
        flushPara();
        bullets.push(line.replace(/^[-•*]\s+/, ''));
      } else {
        flushList();
        para.push(line);
      }
    });
  flushPara();
  flushList();

  return (
    <div className={`flex flex-col gap-3 text-[15px] leading-relaxed text-body ${className}`}>
      {blocks.map((b, i) =>
        b.type === 'ul' ? (
          <ul key={i} className="flex list-disc flex-col gap-2 pl-5">
            {b.items.map((item, j) => (
              <li key={j}>{inline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
