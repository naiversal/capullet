import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './components/common/AuthContext';
import { CartProvider } from './components/customer/CartContext';
import { ToastProvider } from './components/common/ToastContext';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Pengaman: error tak terduga menampilkan pesan + tombol muat ulang, bukan layar putih */}
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);

// Daftarkan service worker (hanya di build produksi) supaya web bisa di-install.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
