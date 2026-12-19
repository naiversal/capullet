// Halaman /admin memakai manifest & ikon aplikasi "Capullet Admin" sejak awal dimuat
// (setelah React jalan, pertukaran diatur utils/installApp.js → AppManifest).
if (/^\/admin(\/|$)/.test(location.pathname)) {
  document.querySelector('link[rel="manifest"]').href = '/manifest-admin.webmanifest';
  document.querySelector('link[rel="apple-touch-icon"]').href = '/apple-touch-icon-admin.png';
  document.querySelector('meta[name="apple-mobile-web-app-title"]').content = 'Capullet Admin';
}
