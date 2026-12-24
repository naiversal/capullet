import { FiShield, FiCheckCircle, FiPackage, FiStar, FiHeart, FiAward, FiThumbsUp, FiClock, FiTruck, FiSmile } from 'react-icons/fi';

/**
 * Bagian "Kenapa Capullet?" di halaman Tentang Kami.
 * Disimpan di pengaturan_toko.keunggulan (JSON [{ icon, title, text }]); kosong → DEFAULT_WHY.
 * Daftar kunci ikon harus sama dengan WHY_ICON_KEYS di backend/controllers/contentController.js.
 */
export const WHY_ICONS = {
  shield: { Icon: FiShield, label: 'Perisai' },
  check: { Icon: FiCheckCircle, label: 'Centang' },
  package: { Icon: FiPackage, label: 'Kemasan' },
  star: { Icon: FiStar, label: 'Bintang' },
  heart: { Icon: FiHeart, label: 'Hati' },
  award: { Icon: FiAward, label: 'Penghargaan' },
  'thumbs-up': { Icon: FiThumbsUp, label: 'Jempol' },
  clock: { Icon: FiClock, label: 'Jam' },
  truck: { Icon: FiTruck, label: 'Pengiriman' },
  smile: { Icon: FiSmile, label: 'Senyum' },
};

export const WHY_LIMITS = { min: 1, max: 6, title: 30, text: 60 };

export const DEFAULT_WHY = [
  { icon: 'shield', title: 'Higienis', text: 'Produksi bersih' },
  { icon: 'check', title: 'Kualitas terjaga', text: 'Dicek ketat' },
  { icon: 'package', title: 'Kemasan rapi', text: 'Tiba aman' },
];

export const whyIcon = (key) => (WHY_ICONS[key] || WHY_ICONS.star).Icon;

/** Rapikan data dari server. Mengembalikan null bila kosong/rusak (→ pakai DEFAULT_WHY). */
export function normalizeWhy(list) {
  if (!Array.isArray(list)) return null;
  const items = list
    .map((it) => ({
      icon: WHY_ICONS[it?.icon] ? it.icon : 'star',
      title: String(it?.title ?? '').trim(),
      text: String(it?.text ?? '').trim(),
    }))
    .filter((it) => it.title)
    .slice(0, WHY_LIMITS.max);
  return items.length ? items : null;
}
