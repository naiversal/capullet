/**
 * Data terstruktur (JSON-LD, schema.org) untuk Google: keterangan resmi toko & produk yang bisa tampil
 * sebagai info bisnis / harga di hasil pencarian. Dipasang sebagai <script type="application/ld+json">
 * di <head> – bukan skrip yang dijalankan, jadi tetap sesuai Content-Security-Policy.
 */
import { useEffect } from 'react';
import { STORE, assetUrl } from './config';
import { openingHoursSchema } from './openingHours';

/** Pasang/perbarui satu blok JSON-LD selama komponen tampil. data null → tidak dipasang. */
export function useStructuredData(id, data) {
  const json = data ? JSON.stringify(data) : '';
  useEffect(() => {
    if (!json) return undefined;
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.dataset.ld = id;
    el.textContent = json;
    document.head.appendChild(el);
    return () => el.remove();
  }, [id, json]);
}

const absolute = (path) => (path ? new URL(path, window.location.origin).href : undefined);

/**
 * Situs (dipasang di beranda): nama yang ditampilkan Google di atas judul hasil pencarian,
 * menggantikan nama domain. Alamatnya mengikuti domain tempat website dibuka (tanpa pengaturan).
 */
export function websiteSchema() {
  const site = window.location.origin;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${site}/#situs`,
    name: STORE.name,
    alternateName: [STORE.legalName, `${STORE.name} Samarinda`],
    url: `${site}/`,
    inLanguage: 'id-ID',
    publisher: { '@id': `${site}/#toko` },
  };
}

/** Toko (bisnis lokal) dari pengaturan Konten toko. */
export function storeSchema(content = {}) {
  const site = window.location.origin;
  const phone = content.whatsapp ? `+${String(content.whatsapp).replace(/^\+/, '')}` : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${site}/#toko`,
    name: STORE.name,
    legalName: STORE.legalName,
    slogan: STORE.tagline,
    description: content.footer_description || undefined,
    url: `${site}/`,
    logo: absolute('/icon-512.png'),
    image: absolute('/og-image.jpg'),
    telephone: phone,
    email: content.email || undefined,
    address: content.address
      ? { '@type': 'PostalAddress', streetAddress: content.address, addressLocality: 'Samarinda', addressRegion: 'Kalimantan Timur', addressCountry: 'ID' }
      : undefined,
    sameAs: [content.instagram && `https://instagram.com/${content.instagram}`, STORE.googleReviewsUrl].filter(Boolean),
    // jam buka untuk Google (tidak dikirim saat toko tutup sementara)
    openingHoursSpecification: Array.isArray(content.hours) && content.status !== 'tutup' ? openingHoursSchema(content.hours) : undefined,
  };
}

/** Produk: nama, foto, harga & ketersediaan. */
export function productSchema(p) {
  const site = window.location.origin;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description || undefined,
    image: p.image ? absolute(assetUrl(p.image).replace(/\?.*$/, '')) : undefined,
    category: p.categoryName,
    brand: { '@type': 'Brand', name: STORE.name },
    url: `${site}/produk/${p.slug || p.id}`,
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'IDR',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${site}/produk/${p.slug || p.id}`,
      seller: { '@id': `${site}/#toko` },
    },
  };
}
