import { useLocation, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCompass } from 'react-icons/fi';
import { EmptyState } from '../../components/common/Feedback';
import { Page } from '../../components/customer/PublicUI';
import { btn } from '../../utils/ui';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // datang langsung dari tautan (belum ada riwayat di situs ini) → arahkan ke beranda
  const goBack = () => (location.key === 'default' ? navigate('/', { replace: true }) : navigate(-1));

  return (
    <Page>
      <EmptyState
        icon={FiCompass}
        title="Halaman tidak ada"
        text="Mungkin tautannya salah atau sudah dipindah."
        action={
          <button type="button" className={btn('dark')} onClick={goBack}>
            <FiArrowLeft /> Kembali
          </button>
        }
      />
    </Page>
  );
}
