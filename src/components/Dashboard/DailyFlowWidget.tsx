import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Trade } from '../../store/tradeStore';
import { useDailyFlowDay, localDateKey, stepComplete, stepHandled, STEP_ORDER } from '../../store/dailyFlowStore';
import { useTranslation } from '../../i18n/i18n';
import { Bar, Btn, Card, CardHeader, type Span } from '../noche/ui';
import { Icon } from '../noche/icons';

/** Today's Daily Flow progress. */
export function DailyFlowWidget({ trades, index, span = 4 }: { trades: Trade[]; index: number; span?: Span }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const today = localDateKey();
  const day = useDailyFlowDay(today);
  const hasTradesToday = useMemo(() => trades.some(tr => tr.date === today), [trades, today]);

  const done = STEP_ORDER.filter(s => stepComplete(day, s)).length;
  const next = STEP_ORDER.find(s => !stepHandled(day, s)) ?? null;
  const complete = next === null; // every step done (a skipped pre-market still closes the day)

  let message: string;
  if (next === null) message = t('dash.flow.complete');
  else if (next === 'trade_recap' && !hasTradesToday) message = t('dash.flow.noTrades');
  else if (done === 0 && next === 'pre_market') message = t('dash.flow.start');
  else if (done === 3) message = t('dash.flow.almost', { step: t(`dash.flow.steps.${next}`) });
  else message = t('dash.flow.step', { n: STEP_ORDER.indexOf(next) + 1, step: t(`dash.flow.steps.${next}`) });

  return (
    <Card span={span} index={index} as="section" aria-label="Daily Flow" className="dash-flow">
      <CardHeader title="Daily Flow" aside={<span className="n-mut n-small">{t('dash.flow.progress', { n: done })}</span>} />
      <Bar pct={done * 25} index={index} />
      <p className="n-mut">{message}</p>
      <ol className="dash-flow__steps">
        {STEP_ORDER.map(s => {
          const on = stepComplete(day, s);
          return (
            <li key={s} data-done={on || undefined}>
              <span className="n-check" data-on={on} aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M3 9.5l4 4L15 5" /></svg></span>
              {t(`dash.flow.steps.${s}`)}
            </li>
          );
        })}
      </ol>
      <Btn variant="secondary" block onClick={() => navigate('/daily-flow')}>
        {complete && <Icon name="check" />}{t(complete ? 'dash.flow.view' : 'dash.flow.continue')}
      </Btn>
    </Card>
  );
}
