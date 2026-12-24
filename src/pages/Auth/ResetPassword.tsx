import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { usePageTitle } from '../../hooks/usePageTitle';
import { SOCIAL } from '../../config/social';
import { AuthShell } from './AuthShell';

export default function ResetPassword() {
  const { t } = useTranslation();
  usePageTitle(t('au.reset'));
  return (
    <AuthShell title={t('au.reset')} foot={<Link to="/login" className="n-link">{t('au.toLogin')}</Link>}>
      <p className="n-mut-card">{t('au.resetA')} <a className="n-link" href={`mailto:${SOCIAL.email.support}`}>{SOCIAL.email.support}</a> {t('au.resetB')}</p>
    </AuthShell>
  );
}
