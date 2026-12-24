import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { authError } from '../../i18n/labels';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/UI/ToastProvider';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Btn, Input } from '../../components/noche/ui';
import { AuthShell } from './AuthShell';

type Field = 'name' | 'email' | 'password' | 'confirm';

export default function RegisterPage() {
  const { t } = useTranslation();
  usePageTitle(t('au.register'));
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const register = useAuthStore(s => s.register);
  const navigate = useNavigate();
  const { push } = useToast();
  const [v, setV] = useState<Record<Field, string>>({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field | 'form', string>>>({});
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const validate = () => {
    const e: typeof errors = {};
    if (!v.name.trim()) e.name = t('au.e.name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = t('au.e.email');
    if (v.password.length < 6) e.password = t('au.min');
    if (v.password !== v.confirm) e.confirm = t('au.e.confirm');
    return e;
  };
  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setLoading(true);
    try {
      await register(v.name, v.email, v.password);
      push({ kind: 'success', text: t('au.created') });
      navigate('/onboarding');
    } catch (ex) {
      setErrors({ form: ex instanceof Error ? authError(t, ex.message) : t('au.e.unknown') });
    } finally {
      setLoading(false);
    }
  };
  const field = (k: Field, label: string, type: string, auto: string, placeholder?: string) => (
    <div>
      <Input type={type} label={label} value={v[k]} onChange={e => setV(x => ({ ...x, [k]: e.target.value }))} autoComplete={auto} placeholder={placeholder} aria-invalid={!!errors[k]} />
      {errors[k] && <p className="au-err" role="alert">{errors[k]}</p>}
    </div>
  );

  return (
    <AuthShell title={t('au.regT')} sub={t('au.regSub')} foot={<>{t('au.has')} <Link to="/login" className="n-link">{t('au.login')}</Link></>}>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        {field('name', t('au.name'), 'text', 'name')}
        {field('email', t('au.email'), 'email', 'email', t('au.mail'))}
        {field('password', t('au.pass'), 'password', 'new-password', t('au.min'))}
        {field('confirm', t('au.pass2'), 'password', 'new-password', t('au.rep'))}
        {errors.form && <p className="au-err" role="alert">{errors.form}</p>}
        <Btn type="submit" block disabled={loading}>{t(loading ? 'au.creating' : 'au.create')}</Btn>
      </form>
    </AuthShell>
  );
}
