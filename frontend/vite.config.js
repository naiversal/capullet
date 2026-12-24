import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Alamat backend Express saat development (request /api & /uploads diteruskan ke sini)
  const backend = env.VITE_BACKEND_URL || 'http://localhost:5000';
  // Alamat website (mis. https://capullet.vercel.app) untuk pratinjau link WhatsApp/Facebook (og:image).
  // Kosong → gambar pratinjau memakai alamat relatif: judul & deskripsi tetap tampil, gambarnya belum.
  const siteUrl = (env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
  const siteMeta = {
    name: 'capullet-site-meta',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
    buildStart() {
      if (mode === 'production' && !siteUrl) {
        this.warn('VITE_SITE_URL belum diisi – gambar pratinjau link (og:image) & alamat sitemap di robots.txt belum lengkap.');
      }
    },
    // robots.txt dibuat saat build agar bisa mencantumkan alamat sitemap lengkap (wajib alamat penuh)
    generateBundle() {
      const lines = ['User-agent: *', 'Allow: /', 'Disallow: /admin', ''];
      if (siteUrl) lines.push(`Sitemap: ${siteUrl}/sitemap.xml`, '');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: lines.join('\n') });
    },
    // admin.html = index.html dengan manifest, ikon, dan nama "Capullet Admin" sejak HTML pertama.
    // Safari iPhone membaca manifest dari HTML halaman, jadi pertukaran lewat JavaScript (app-mode.js)
    // tidak cukup: tanpa ini "Tambah ke Layar Utama" di /admin bisa membuat aplikasi yang membuka toko.
    // vercel.json mengarahkan /admin dan /admin/... ke file ini.
    writeBundle(options) {
      const dir = options.dir || 'dist';
      const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
      const swaps = [
        ['href="/manifest.webmanifest"', 'href="/manifest-admin.webmanifest"'],
        ['href="/apple-touch-icon.png"', 'href="/apple-touch-icon-admin.png"'],
        ['href="/favicon.ico"', 'href="/favicon-admin.ico"'],
        ['href="/favicon-32.png"', 'href="/favicon-admin-32.png"'],
        ['name="apple-mobile-web-app-title" content="Capullet"', 'name="apple-mobile-web-app-title" content="Capullet Admin"'],
        ['<meta name="color-scheme"', '<meta name="robots" content="noindex, nofollow" />\n    <meta name="color-scheme"'],
      ];
      let admin = html;
      for (const [from, to] of swaps) {
        if (!admin.includes(from)) this.error(`admin.html: teks "${from}" tidak ditemukan di index.html`);
        admin = admin.replace(from, to);
      }
      fs.writeFileSync(path.join(dir, 'admin.html'), admin);

      // app-mode.js: isi alamat foto hero hasil build (nama file berisi hash) untuk preload di Beranda
      const hero = fs.readdirSync(path.join(dir, 'assets')).find((f) => /^hero-image-.*\.webp$/.test(f));
      const modePath = path.join(dir, 'app-mode.js');
      if (hero && fs.existsSync(modePath)) {
        fs.writeFileSync(modePath, fs.readFileSync(modePath, 'utf8').replace("'%HERO_IMAGE%'", `'/assets/${hero}'`));
      } else {
        this.warn('app-mode.js: foto hero tidak ditemukan, preload Beranda dilewati');
      }
    },
  };
  return {
    plugins: [react(), tailwindcss(), siteMeta],
    server: {
      port: 5173,
      open: true,
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
        // sitemap dibuat backend dari data produk & kategori (di Vercel: rewrite di vercel.json)
        '/sitemap.xml': { target: backend, changeOrigin: true, rewrite: () => '/api/sitemap.xml' },
      },
    },
  };
});
