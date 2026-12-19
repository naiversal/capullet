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
