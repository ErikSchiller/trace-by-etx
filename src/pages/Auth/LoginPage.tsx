import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { authError } from '../../i18n/labels';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/UI/ToastProvider';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Btn, Input } from '../../components/noche/ui';
import { AuthShell } from './AuthShell';

export default function LoginPage() {
  const { t } = useTranslation();
  usePageTitle(t('au.login'));
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const login = useAuthStore(s => s.login);
  const navigate = useNavigate();
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      push({ kind: 'success', text: t('au.in') });
      navigate(user.onboardingComplete ? '/dashboard' : '/onboarding');
    } catch (ex) {
      setErr(ex instanceof Error ? authError(t, ex.message) : t('au.e.unknown'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('au.welcome')} sub={t('au.loginSub')} foot={<>{t('au.noAcc')} <Link to="/register" className="n-link">{t('au.free')}</Link></>}>
      <form className="au-form" onSubmit={onSubmit}>
        <div><Input type="email" label={t('au.email')} value={email} onChange={e => setEmail(e.target.value)} placeholder={t('au.mail')} autoComplete="email" required /></div>
        <div><Input type="password" label={t('au.pass')} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></div>
        <Link to="/reset-password" className="n-link au-forgot">{t('au.forgot')}</Link>
        {err && <p className="au-err" role="alert">{err}</p>}
        <Btn type="submit" block disabled={loading}>{t(loading ? 'au.logging' : 'au.login')}</Btn>
      </form>
    </AuthShell>
  );
}
