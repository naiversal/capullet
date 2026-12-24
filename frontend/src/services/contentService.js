import { useEffect, useState } from 'react';
import { api } from './apiClient';
import { withImage } from './formData';
import { DEFAULT_CONTENT } from '../utils/config';
import { DEFAULT_PRIVACY } from '../utils/privacyPolicy';
import { normalizeHours } from '../utils/openingHours';
import { DEFAULT_WHY, normalizeWhy } from '../utils/whyCapullet';

export const contentApi = {
  /** Publik: pengaturan toko + faq[] + about[] (section Tentang Kami) */
  get: () => api.get('/content'),
  /** Admin: perbarui pengaturan toko (whatsapp, alamat, jam buka, ...) */
  update: (data) => api.put('/content', data),
};

export const faqApi = {
  /** Admin: semua FAQ termasuk yang nonaktif */
  list: () => api.get('/content/faq'),
  create: (data) => api.post('/content/faq', data),
  update: (id, data) => api.put(`/content/faq/${id}`, data),
  remove: (id) => api.del(`/content/faq/${id}`),
};

export const aboutApi = {
  /** Admin: section Tentang Kami (tabel tentang_kami) */
  list: () => api.get('/content/about'),
  create: (data) => api.post('/content/about', withImage(data)),
  update: (id, data) => api.put(`/content/about/${id}`, withImage(data)),
  remove: (id) => api.del(`/content/about/${id}`),
};

/** Normalisasi konten dari server: hours = JSON string (→ 7 hari, lihat utils/openingHours.js), faq & about = array dari tabel,
 *  privacy_policy = array bagian Kebijakan Privasi (null/kosong → teks bawaan),
 *  keunggulan = poin "Kenapa Capullet?" di halaman Tentang (null/kosong → poin bawaan). */
export function parseContent(raw = {}) {
  const merged = { ...DEFAULT_CONTENT, ...raw };
  // 7 hari Senin–Minggu; format lama (teks bebas) ikut dikonversi
  const hours = normalizeHours(merged.hours);
  const faq = Array.isArray(raw.faq) ? raw.faq.map((f) => ({ q: f.question ?? f.q, a: f.answer ?? f.a })) : DEFAULT_CONTENT.faq;
  const about = Array.isArray(raw.about) && raw.about.length ? raw.about : DEFAULT_CONTENT.about;
  const privacyCustom = Array.isArray(raw.privacy_policy) && raw.privacy_policy.length > 0;
  const privacy = privacyCustom ? raw.privacy_policy : DEFAULT_PRIVACY;
  const customWhy = normalizeWhy(raw.keunggulan);
  const why = customWhy || DEFAULT_WHY;
  return { ...merged, hours, faq, about, privacy, privacyCustom, privacyUpdatedAt: raw.privacy_updated_at || null, why, whyCustom: Boolean(customWhy) };
}

// cache sederhana agar konten hanya diambil sekali per kunjungan
let cache = null;
let pending = null;
const listeners = new Set();
export function invalidateContent(next) {
  cache = next ? parseContent(next) : null;
  pending = null;
  listeners.forEach((fn) => fn(cache));
}

/** Hook konten situs (alamat, kontak, jam buka, tentang kami, FAQ). Selalu mengembalikan nilai (default bila gagal). */
export function useContent() {
  const [content, setContent] = useState(cache || parseContent());
  useEffect(() => {
    listeners.add(setContent);
    if (!cache) {
      pending ||= contentApi
        .get()
        .then((data) => (cache = parseContent(data)))
        .catch(() => (cache = parseContent()));
      pending.then((c) => setContent(c));
    }
    return () => listeners.delete(setContent);
  }, []);
  return content || parseContent();
}
