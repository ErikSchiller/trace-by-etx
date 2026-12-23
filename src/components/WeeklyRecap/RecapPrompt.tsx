import { useTranslation } from '../../i18n/i18n';
import { Btn, Card } from '../noche/ui';
import { Icon } from '../noche/icons';

export function openWeeklyRecap() {
  window.dispatchEvent(new CustomEvent('trace:open-weekly-recap'));
}

/** Card inviting the user to generate their weekly recap (Dashboard, Reportes). */
export function RecapPrompt({ index }: { compact?: boolean; index?: number }) {
  const { t } = useTranslation();
  return (
    <Card span={12} index={index} className="n-banner">
      <span className="n-empty__icon" style={{ margin: 0 }} aria-hidden="true"><Icon name="calendar" size={24} /></span>
      <div className="n-banner__text">
        <h2 className="n-card-title">{t('dash.recap.title')}</h2>
        <p className="n-mut n-small">{t('dash.recap.text')}</p>
      </div>
      <Btn variant="secondary" onClick={openWeeklyRecap}>{t('dash.recap.cta')}</Btn>
    </Card>
  );
}

export default RecapPrompt;
