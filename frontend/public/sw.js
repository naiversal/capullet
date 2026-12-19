// Service worker sederhana supaya Capullet (toko & admin) bisa di-install (PWA).
// Strategi network-first: selalu ambil versi terbaru, cache hanya dipakai saat offline.
// /api dan /uploads tidak disentuh agar data selalu segar.
const CACHE = 'capullet-v2';
// Batas jumlah file di cache. Setiap build menghasilkan nama file JS/CSS baru, jadi file lama dibuang
// (yang paling lama disimpan lebih dulu) agar cache tidak terus membesar.
const MAX_ENTRIES = 60;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trimCache() {
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  // urutan keys = urutan disimpan; halaman utama ('/' dan '/admin') selalu dipertahankan
  const removable = keys.filter((req) => !['/', '/admin'].includes(new URL(req.url).pathname));
  const extra = keys.length - MAX_ENTRIES;
  await Promise.all(removable.slice(0, Math.max(0, extra)).map((req) => cache.delete(req)));
}

// Halaman (navigasi) disimpan sebagai satu "kerangka" per aplikasi: '/admin' untuk panel admin, '/' untuk toko
const shellKey = (url) => (url.pathname === '/admin' || url.pathname.startsWith('/admin/') ? '/admin' : '/');

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/uploads')) return;

  const key = req.mode === 'navigate' ? shellKey(url) : req;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(
            caches
              .open(CACHE)
              .then((c) => c.put(key, copy))
              .then(trimCache),
          );
        }
        return res;
      })
      .catch(async () => (await caches.match(key)) || (await caches.match('/')) || Response.error()),
  );
});
