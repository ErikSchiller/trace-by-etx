import { localDateKey } from '../../utils/dates';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { Card, CardHeader } from '../../components/noche/ui';

const DAYS = 42;

/** Heat level of a day: 0 none, -1 loss, 1..3 growing profit. */
function level(pnl: number | null) {
  if (pnl === null) return 0;
  if (pnl < 0) return -1;
  return pnl < 100 ? 1 : pnl < 300 ? 2 : 3;
}

/** Last six weeks, one tile per day. */
export function ProgressHeatmap({ trades, index }: { trades: { date: string; pnl: number }[]; index: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cells = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const tr of trades) byDay.set(tr.date, (byDay.get(tr.date) ?? 0) + tr.pnl);
    return Array.from({ length: DAYS }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (DAYS - 1 - i));
      const date = localDateKey(d);
      return { date, pnl: byDay.get(date) ?? null };
    });
  }, [trades]);
  return (
    <Card span={6} index={index} as="section" aria-label={t('dash.heat.title')} className="dash-col">
      <CardHeader title={t('dash.heat.title')} aside={<button type="button" className="n-link" onClick={() => navigate('/progress')}>{t('dash.heat.more')}</button>} />
      <p className="n-mut n-small">{t('dash.heat.last6')}</p>
      <div className="dash-heat">
        {cells.map(c => <i key={c.date} data-l={level(c.pnl)} title={`${c.date}: ${c.pnl === null ? '—' : Math.round(c.pnl)}`} />)}
      </div>
      <div className="n-sp n-mut dash-heat__key">
        <span>{t('dash.heat.less')} {[0, 1, 2, 3].map(l => <i key={l} data-l={l} />)} {t('dash.heat.moreLegend')}</span>
        <span><i data-l={-1} /> {t('dash.heat.loss')}</span>
      </div>
    </Card>
  );
}
