import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader } from './components/common/Feedback';
import PublicLayout from './components/common/PublicLayout';
import { ProtectedRoute } from './components/common/Shared';
import { RouteTitle } from './utils/pageTitle';
import { AppManifest } from './utils/installApp';

// Halaman pelanggan (aktor: User)
import Home from './pages/customer/Home';
import Katalog from './pages/customer/Katalog';
import DetailProduk from './pages/customer/DetailProduk';
import Keranjang from './pages/customer/Keranjang';
import PesananBerhasil from './pages/customer/PesananBerhasil';
import TentangKami from './pages/customer/TentangKami';
import Kontak from './pages/customer/Kontak';
import KebijakanPrivasi from './pages/customer/KebijakanPrivasi';
import NotFound from './pages/customer/NotFound';

// Halaman admin (aktor: Admin) – dimuat terpisah (lazy) saat /admin dibuka, agar pembeli
// tidak ikut mengunduh kode panel admin.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const KelolaProduk = lazy(() => import('./pages/admin/KelolaProduk'));
const FormProduk = lazy(() => import('./pages/admin/FormProduk'));
const KelolaKategori = lazy(() => import('./pages/admin/KelolaKategori'));
const KelolaPesanan = lazy(() => import('./pages/admin/KelolaPesanan'));
const KelolaPenjualan = lazy(() => import('./pages/admin/KelolaPenjualan'));
const BelanjaBahanBaku = lazy(() => import('./pages/admin/BelanjaBahanBaku'));
const LaporanPenjualan = lazy(() => import('./pages/admin/LaporanPenjualan'));
const LaporanBelanja = lazy(() => import('./pages/admin/LaporanBelanja'));
const UlasanSentimen = lazy(() => import('./pages/admin/UlasanSentimen'));
const KelolaKonten = lazy(() => import('./pages/admin/KelolaKonten'));
const Akun = lazy(() => import('./pages/admin/Akun'));
const LogAktivitas = lazy(() => import('./pages/admin/LogAktivitas'));
const RiwayatAI = lazy(() => import('./pages/admin/RiwayatAI'));

/** Routing halaman publik (pelanggan) & panel admin. */
export default function App() {
  return (
    <>
      <RouteTitle />
      <AppManifest />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="produk" element={<Katalog />} />
          <Route path="produk/:id" element={<DetailProduk />} />
          <Route path="keranjang" element={<Keranjang />} />
          <Route path="checkout" element={<Navigate to="/keranjang" replace />} />
          <Route path="pesanan/:code" element={<PesananBerhasil />} />
          <Route path="tentang" element={<TentangKami />} />
          <Route path="kontak" element={<Kontak />} />
          <Route path="kebijakan-privasi" element={<KebijakanPrivasi />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="admin/login"
          element={
            <Suspense fallback={<Loader />}>
              <Login />
            </Suspense>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute>
              <Suspense fallback={<Loader />}>
                <AdminLayout />
              </Suspense>
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="produk" element={<KelolaProduk />} />
          <Route path="produk/tambah" element={<FormProduk />} />
          <Route path="produk/:id/edit" element={<FormProduk />} />
          <Route path="kategori" element={<KelolaKategori />} />
          <Route path="pesanan" element={<KelolaPesanan />} />
          <Route path="penjualan" element={<KelolaPenjualan />} />
          <Route path="belanja" element={<BelanjaBahanBaku />} />
          <Route path="laporan/penjualan" element={<LaporanPenjualan />} />
          <Route path="laporan/belanja" element={<LaporanBelanja />} />
          <Route path="ulasan" element={<UlasanSentimen />} />
          <Route path="konten" element={<KelolaKonten />} />
          <Route path="akun" element={<Akun />} />
          <Route path="log" element={<LogAktivitas />} />
          <Route path="riwayat-ai" element={<RiwayatAI />} />
        </Route>
      </Routes>
    </>
  );
}
