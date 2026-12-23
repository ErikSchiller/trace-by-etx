import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PenLine, Shield, Flame, type LucideIcon } from 'lucide-react';
import { useDailyFlowStore, computeStreak, dayJournalled, dayDisciplined, type StreakInfo } from '../../store/dailyFlowStore';
import { useTranslation } from '../../i18n/i18n';
import { Card, CardHeader, type Span } from '../noche/ui';
import { CountUp } from '../noche/motion';

const whole = (n: number) => String(Math.round(n));

export function StreaksPanel({ index, span = 6 }: { index: number; span?: Span }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const days = useDailyFlowStore(s => s.days);
  const { journalling, discipline } = useMemo(() => ({
    journalling: computeStreak(days, dayJournalled),
    discipline: computeStreak(days, dayDisciplined),
  }), [days]);
  return (
    <Card span={span} index={index} as="section" aria-label={t('dash.streaks.title')} className="dash-col">
      <CardHeader title={t('dash.streaks.title')} aside={<button type="button" className="n-link" onClick={() => navigate('/progress')}>{t('dash.streaks.details')}</button>} />
      <div className="dash-streaks">
        <StreakTile label={t('dash.streaks.journalling')} Icon={PenLine} info={journalling} index={index} />
        <StreakTile label={t('dash.streaks.discipline')} Icon={Shield} info={discipline} index={index} />
      </div>
    </Card>
  );
}

function StreakTile({ label, Icon, info: { current, best }, index }: { label: string; Icon: LucideIcon; info: StreakInfo; index: number }) {
  const { t } = useTranslation();
  return (
    <div className="n-inner dash-streak">
      <span className="n-mut n-small dash-streak__label"><Icon size={16} aria-hidden="true" />{label}</span>
      <span className="n-big dash-streak__n">
        <CountUp value={current} format={whole} index={index} />
        {current > 3 && <Flame size={24} color="var(--blue-text)" fill="var(--blue-dim)" aria-hidden="true" />}
      </span>
      <span className="n-small n-mut">{current > 0 ? t('dash.streaks.days', { count: current }) : t('dash.streaks.startToday')}</span>
      {best > current && <span className="n-small n-mut">{t('dash.streaks.record', { count: best })}</span>}
      {current === best && current > 0 && <span className="n-small n-pos">{t('dash.streaks.newRecord')}</span>}
    </div>
  );
}
