import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { LogoMark } from '../../components/UI/LogoMark';
import { NocheScene } from '../../components/noche/NocheScene';
import { Card } from '../../components/noche/ui';
import './auth.css';

/** Night scene, logo and one glass card: sign in, sign up and recovery. */
export function AuthShell({ title, sub, children, foot }: { title: string; sub?: string; children: ReactNode; foot?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <>
      <NocheScene cam="dash" hero />
      <main className="n-app au">
        <Link to="/" aria-label={t('au.back')} className="au-logo"><LogoMark size="lg" showByEtx={false} /></Link>
        <Card index={1} className="au-card">
          <h1 className="n-title">{title}</h1>
          {sub && <p className="n-mut-card">{sub}</p>}
          {children}
        </Card>
        {foot && <p className="au-foot n-scrim">{foot}</p>}
        <Link to="/" className="n-link n-scrim">{t('au.back')}</Link>
      </main>
    </>
  );
}
