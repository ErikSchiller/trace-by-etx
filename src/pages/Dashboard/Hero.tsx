import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { useAuthStore } from '../../store/authStore';
import { useDateRangeStore, type DatePreset } from '../../store/dateRangeStore';
import { useFilterStore } from '../../store/filterStore';
import { CountUp, Reveal } from '../../components/noche/motion';
import { Btn, Segmented } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';

const PERIODS: DatePreset[] = ['today', 'this_week', 'this_month', 'all'];

function greetingKey(hour: number) {
  if (hour >= 5 && hour < 13) return 'dash.greeting.morning';
  if (hour >= 13 && hour < 21) return 'dash.greeting.afternoon';
  return 'dash.greeting.evening';
}

/** Today / Week / Month / All. It sets the global date filter, so the hero and
 *  the rest of the app can never disagree. Any other preset picked in the date
 *  dialog shows up as one extra selected pill. */
function PeriodControl() {
  const { t } = useTranslation();
  const preset = useDateRangeStore(s => s.preset);
  const setPreset = useDateRangeStore(s => s.setPreset);
  const list = PERIODS.includes(preset) ? PERIODS : [...PERIODS, preset];
  return (
    <Segmented
      aria-label={t('dates.periodAria')}
      value={preset}
      onChange={p => { if (p !== 'custom') setPreset(p); }}
      options={list.map(p => ({ value: p, label: t(`dates.${p}`) }))}
    />
  );
}

function Greeting() {
  const { t } = useTranslation();
  const name = useAuthStore(s => s.user?.name)?.trim().split(/\s+/)[0] ?? '';
  return <Reveal as="h1" index={0} className="dash-hello n-mut n-scrim">{t(greetingKey(new Date().getHours()), { name })}</Reveal>;
}

export interface LossAlert { severity: 'over' | 'near'; text: string }

interface HeroProps {
  pnl: number;
  format: (n: number) => string;
  summary: string;
  delta?: ReactNode;
  alert: LossAlert | null;
  children: ReactNode;
}

export function Hero({ pnl, format, summary, delta, alert, children }: HeroProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <section className="dash-hero">
      <Greeting />
      <Reveal index={1} className="dash-hero__pnl n-scrim"><CountUp value={pnl} format={format} index={1} /></Reveal>
      <Reveal index={2}><PeriodControl /></Reveal>
      <Reveal index={3} className="dash-hero__sum n-mut n-scrim">
        <p>{summary}</p>
        {delta}
        {alert && (
          <p role="status" className="dash-alert" data-severity={alert.severity}>
            <span>{alert.text}</span>
            <button type="button" className="n-link" onClick={() => navigate('/settings')}>{t('dash.adjustLimit')}</button>
          </p>
        )}
      </Reveal>
      {children}
    </section>
  );
}

/** Hero with no trades: either a brand-new journal or filters that match nothing. */
export function EmptyHero({ filtered, children }: { filtered: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  const resetDates = useDateRangeStore(s => s.reset);
  const resetFilters = useFilterStore(s => s.clearFilters);
  return (
    <section className="dash-hero">
      <Greeting />
      <Reveal index={1} className="dash-hero__empty n-scrim">{t(filtered ? 'dash.empty.filteredTitle' : 'dash.empty.title')}</Reveal>
      <Reveal index={2} className="n-mut n-scrim">{t(filtered ? 'dash.empty.filteredText' : 'dash.empty.text')}</Reveal>
      <Reveal index={3} className="dash-hero__cta">
        {filtered ? (
          <>
            <PeriodControl />
            <Btn variant="secondary" onClick={() => { resetFilters(); resetDates(); }}>{t('dash.empty.showAll')}</Btn>
          </>
        ) : (
          <Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}><Icon name="plus" />{t('dash.empty.cta')}</Btn>
        )}
      </Reveal>
      {children}
    </section>
  );
}
