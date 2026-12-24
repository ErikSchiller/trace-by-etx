import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { useAuthStore } from '../../store/authStore';
import { usePageTitle } from '../../hooks/usePageTitle';
import { NocheScene } from '../../components/noche/NocheScene';
import { Btn } from '../../components/noche/ui';

export default function NotFound() {
  const { t } = useTranslation();
  usePageTitle(t('nf.title'));
  const isAuth = useAuthStore(s => s.isAuthenticated);
  const navigate = useNavigate();
  return (
    <>
      <NocheScene cam="dash" hero />
      <main className="n-app n-404 n-scrim">
        <span aria-hidden="true">404</span>
        <h1 className="n-title">{t('nf.t')}</h1>
        <p className="n-mut">{t('nf.d')}</p>
        <div><Btn onClick={() => navigate(isAuth ? '/dashboard' : '/login')}>{t('nf.dash')}</Btn><Btn variant="glass" onClick={() => navigate('/')}>{t('nf.home')}</Btn></div>
      </main>
    </>
  );
}
