// Halaman /admin memakai manifest, favicon & ikon aplikasi "Capullet Admin" sejak awal dimuat
// (setelah React jalan, pertukaran diatur utils/installApp.js → AppManifest).
if (/^\/admin(\/|$)/.test(location.pathname)) {
  document.querySelector('link[rel="manifest"]').href = '/manifest-admin.webmanifest';
  document.querySelector('link[rel="icon"][sizes="48x48"]').href = '/favicon-admin.ico';
  document.querySelector('link[rel="icon"][sizes="32x32"]').href = '/favicon-admin-32.png';
  document.querySelector('link[rel="apple-touch-icon"]').href = '/apple-touch-icon-admin.png';
  document.querySelector('meta[name="apple-mobile-web-app-title"]').content = 'Capullet Admin';
}
