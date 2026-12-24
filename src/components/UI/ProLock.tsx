import { useTranslation } from '../../i18n/i18n';
import { usePlan } from '../../hooks/usePlan';
import { useUpgradeModal } from '../../store/upgradeModalStore';
import { Btn } from '../noche/ui';
import { Icon } from '../noche/icons';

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
    <div className={`n-lock ${className ?? ''}`}>
      <div className="n-lock__in" inert>{children}</div>
      <div className="n-lock__over">
        <div className="n-lock__card">
          <Icon name="lock" size={24} />
          <b>{feature}</b>
          {description && <p className="n-mut-card">{description}</p>}
          <Btn block onClick={() => open()}>{t('lock.cta')}</Btn>
          <span className="n-mut-card n-small">{t('lock.plan')}</span>
        </div>
      </div>
    </div>
  );
}

export default ProLock;
