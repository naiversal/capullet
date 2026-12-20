/**
 * Jam buka toko – satu sumber kebenaran untuk halaman Kontak, footer, panel admin, dan data SEO.
 *
 * Format tersimpan (pengaturan_toko.hours, JSON): 7 baris, Senin (1) – Minggu (7)
 *   [{ "day": 1, "open": "08:00", "close": "17:00", "closed": false }, ...]
 * Format lama (teks bebas) [{ "day": "Senin – Sabtu", "time": "08.00 – 17.00", "open": true }] tetap
 * dibaca & dikonversi otomatis, sampai admin menyimpan ulang jadwal dalam format baru.
 * Semua perhitungan buka/tutup memakai waktu WITA (UTC+8), apa pun zona waktu perangkat pembeli.
 */

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const WITA_OFFSET_MIN = 8 * 60;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Jadwal bawaan: Senin–Sabtu 08.00–17.00, Minggu libur. */
export const DEFAULT_SCHEDULE = DAY_NAMES.map((_, i) => ({ day: i + 1, open: '08:00', close: '17:00', closed: i === 6 }));

const pad = (n) => String(n).padStart(2, '0');
const toMinutes = (hhmm) => {
  const m = TIME_RE.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/** "08:00" → "08.00" (penulisan jam Indonesia) */
export const formatTime = (hhmm) => (hhmm || '').replace(':', '.');

// ---------- konversi format lama (teks bebas) ----------
const DAY_ALIASES = { senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6, minggu: 7, ahad: 7 };
function legacyDays(text) {
  const t = String(text || '').toLowerCase();
  if (/setiap hari|tiap hari|senin\s*[-–]\s*minggu/.test(t)) return [1, 2, 3, 4, 5, 6, 7];
  const found = [...t.matchAll(/senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad/g)].map((m) => DAY_ALIASES[m[0]]);
  if (found.length === 2 && /[-–]|sampai|s\/d|hingga/.test(t)) {
    const [a, b] = found;
    const days = [];
    for (let d = a; ; d = (d % 7) + 1) {
      days.push(d);
      if (d === b || days.length > 7) break;
    }
    return days;
  }
  return found;
}
function legacyTime(text) {
  const m = /(\d{1,2})[.:](\d{2})\s*(?:[-–]|sampai|s\/d|hingga)\s*(\d{1,2})[.:](\d{2})/.exec(String(text || ''));
  if (!m) return null;
  const open = `${pad(Math.min(23, Number(m[1])))}:${m[2]}`;
  const close = `${pad(Math.min(23, Number(m[3])))}:${m[4]}`;
  return TIME_RE.test(open) && TIME_RE.test(close) ? { open, close } : null;
}
function fromLegacy(rows) {
  const out = DAY_NAMES.map((_, i) => ({ day: i + 1, open: '08:00', close: '17:00', closed: true }));
  let understood = 0;
  for (const row of rows) {
    const days = legacyDays(row?.day);
    if (!days.length) continue;
    const time = legacyTime(row?.time);
    const closed = row?.open === false || /tutup|libur/i.test(String(row?.time || '')) || !time;
    for (const d of days) out[d - 1] = { day: d, open: time?.open || '08:00', close: time?.close || '17:00', closed };
    understood += 1;
  }
  return understood ? out : null;
}

/**
 * Data jam buka dari server (JSON string / array, format baru atau lama) → 7 hari Senin–Minggu.
 * Data rusak / tidak terbaca → jadwal bawaan.
 */
export function normalizeHours(raw) {
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return DEFAULT_SCHEDULE;
    }
  }
  if (!Array.isArray(list) || !list.length) return DEFAULT_SCHEDULE;
  if (list.every((r) => Number.isInteger(r?.day))) {
    return DAY_NAMES.map((_, i) => {
      const r = list.find((x) => x.day === i + 1);
      if (!r) return { day: i + 1, open: '08:00', close: '17:00', closed: true };
      const valid = TIME_RE.test(r.open) && TIME_RE.test(r.close);
      return { day: i + 1, open: valid ? r.open : '08:00', close: valid ? r.close : '17:00', closed: Boolean(r.closed) || !valid };
    });
  }
  return fromLegacy(list) || DEFAULT_SCHEDULE;
}

/** Cek isian admin: hari buka wajib punya jam buka & tutup yang berbeda. → { [day]: pesan } */
export function validateSchedule(days) {
  const errors = {};
  for (const d of days) {
    if (d.closed) continue;
    if (!TIME_RE.test(d.open) || !TIME_RE.test(d.close)) errors[d.day] = 'Isi jam buka dan jam tutup';
    else if (d.open === d.close) errors[d.day] = 'Jam buka dan tutup tidak boleh sama';
  }
  return errors;
}

/**
 * Ringkasan untuk pembeli: hari berurutan dengan jam sama digabung.
 * → [{ label: 'Senin – Sabtu', time: '08.00 – 17.00', closed: false }, { label: 'Minggu', time: 'Libur', closed: true }]
 */
export function groupSchedule(days) {
  const groups = [];
  for (const d of days) {
    const key = d.closed ? 'libur' : `${d.open}-${d.close}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.to = d.day;
    else groups.push({ key, from: d.day, to: d.day, closed: d.closed, open: d.open, close: d.close });
  }
  return groups.map((g) => ({
    label: g.from === g.to ? DAY_NAMES[g.from - 1] : `${DAY_NAMES[g.from - 1]} – ${DAY_NAMES[g.to - 1]}`,
    time: g.closed ? 'Libur' : `${formatTime(g.open)} – ${formatTime(g.close)}`,
    closed: g.closed,
  }));
}

/** Hari (1 = Senin … 7 = Minggu) & menit sejak tengah malam, menurut WITA. */
function witaNow(now = new Date()) {
  const wita = new Date(now.getTime() + WITA_OFFSET_MIN * 60000);
  const jsDay = wita.getUTCDay(); // 0 = Minggu
  return { day: jsDay === 0 ? 7 : jsDay, minutes: wita.getUTCHours() * 60 + wita.getUTCMinutes() };
}

/**
 * Status toko saat ini.
 * status = 'tutup' (sakelar "Tutup sementara" di admin) mengalahkan jadwal.
 * Jam tutup ≤ jam buka dianggap lewat tengah malam (mis. 18.00 – 02.00).
 * → { state: 'open' | 'closed' | 'temporary', closesAt?: '17.00' }
 */
export function openStatus(days, status, now = new Date()) {
  if (status === 'tutup') return { state: 'temporary' };
  const { day, minutes } = witaNow(now);
  const today = days[day - 1];
  const yesterday = days[(day + 5) % 7];
  if (today && !today.closed) {
    const o = toMinutes(today.open);
    const c = toMinutes(today.close);
    if (o !== null && c !== null && (c > o ? minutes >= o && minutes < c : minutes >= o)) return { state: 'open', closesAt: formatTime(today.close) };
  }
  if (yesterday && !yesterday.closed) {
    const o = toMinutes(yesterday.open);
    const c = toMinutes(yesterday.close);
    if (o !== null && c !== null && c <= o && minutes < c) return { state: 'open', closesAt: formatTime(yesterday.close) };
  }
  return { state: 'closed' };
}

/** Lencana untuk pembeli dari openStatus(). */
export const STATUS_BADGE = {
  open: { label: 'Buka', tone: 'success' },
  closed: { label: 'Tutup', tone: 'danger' },
  temporary: { label: 'Tutup sementara', tone: 'danger' },
};

/** schema.org openingHoursSpecification (data terstruktur untuk Google). */
export function openingHoursSchema(days) {
  const EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days
    .filter((d) => !d.closed)
    .map((d) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${EN[d.day - 1]}`, opens: d.open, closes: d.close }));
}
