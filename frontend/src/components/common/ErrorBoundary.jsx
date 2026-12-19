import { Component } from 'react';

const CART_KEY = 'capullet_cart_v2';

/**
 * Pengaman terakhir: bila ada error saat menampilkan halaman, tampilkan pesan + tombol muat ulang,
 * bukan layar putih kosong. Data keranjang dibersihkan karena data rusak di sana penyebab paling umum.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info?.componentStack);
    try {
      localStorage.removeItem(CART_KEY);
    } catch {
      /* penyimpanan tidak bisa diakses */
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    // sengaja tanpa komponen/ikon lain: halaman ini harus tetap tampil walau bagian lain aplikasi bermasalah
    return (
      <div role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'system-ui, sans-serif', background: '#f4f8fb', color: '#36454f' }}>
        <div style={{ maxWidth: 360, textAlign: 'center' }}>
          <p style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px' }}>Ada gangguan</p>
          <p style={{ fontSize: 14, lineHeight: 1.5, margin: '0 0 20px', color: '#5b6b78' }}>
            Halaman tidak dapat ditampilkan. Muat ulang halaman untuk mencoba lagi.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ border: 0, borderRadius: 999, padding: '12px 24px', background: '#36454f', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
          >
            Muat ulang halaman
          </button>
        </div>
      </div>
    );
  }
}
