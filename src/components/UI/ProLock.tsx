import { Lock } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { usePlan } from '../../hooks/usePlan';
import { useUpgradeModal } from '../../store/upgradeModalStore';

interface ProLockProps {
  feature: string;
  description?: string;
  children: React.ReactNode;
  /** Applied to the locked wrapper (e.g. its grid span). */
  className?: string;
}

export function ProLock({ feature, description, children, className }: ProLockProps) {
  const { t } = useTranslation();
  const { isPro } = usePlan();
  const open = useUpgradeModal(s => s.open);

  if (isPro) return <>{children}</>;

  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', borderRadius: 22 }}>
      <div style={{ filter: 'blur(3px)', pointerEvents: 'none', userSelect: 'none' }}>
        {children}
      </div>
      <div
        style={{
          position: 'absolute', inset: 0,
          background: 'rgba(8,12,24,.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16,
        }}
      >
        <div style={{
          background: 'var(--popover)', boxShadow: 'inset 0 1px 0 var(--edge), var(--shadow)',
          borderRadius: 12, padding: '20px 24px',
          textAlign: 'center', maxWidth: 260,
          fontFamily: "var(--font)",
        }}>
          <Lock size={28} color="#6ea3ff" strokeWidth={1.6} />
          <div style={{
            display: 'inline-block',
            background: 'rgba(79,143,255,0.1)', color: '#4f8fff',
            fontSize: 11, padding: '3px 8px', borderRadius: 8,
            margin: '8px 0', fontWeight: 600, letterSpacing: '0.04em',
          }}>{t('lock.plan')}</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#e0e0e8' }}>{feature}</div>
          {description && (
            <div style={{ fontSize: 12, color: 'var(--mut-card)', marginTop: 4, lineHeight: 1.5 }}>{description}</div>
          )}
          <button
            onClick={() => open()}
            style={{
              background: 'var(--blue)', color: 'var(--on-blue)', border: 'none',
              borderRadius: 99, padding: '8px 16px', fontSize: 13, fontWeight: 600,
              marginTop: 14, width: '100%', cursor: 'pointer',
              fontFamily: "var(--font)",
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#3d7aee')}
            onMouseLeave={e => (e.currentTarget.style.background = '#4f8fff')}
          >{t('lock.cta')}</button>
        </div>
      </div>
    </div>
  );
}

export default ProLock;
