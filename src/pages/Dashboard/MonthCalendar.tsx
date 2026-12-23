import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { getMonthlyPnL, type Trade } from '../../store/tradeStore';
import { Card } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { fmtCompact, fmtMoney, fmtWinRate } from './format';

interface DayAgg { pnl: number; count: number; wins: number }
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Monthly calendar: blue winning days, red losing days, weekly totals. Weekend
 *  columns only appear in months that have weekend trades. */
export function MonthCalendar({ trades, currencySymbol, index }: { trades: Trade[]; currencySymbol: string; index: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const money = (n: number) => fmtMoney(n, currencySymbol);
  const [month, setMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const shift = (by: number) => setMonth(c => { const d = new Date(c.y, c.m + by, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const monthly = useMemo(() => getMonthlyPnL(trades, month.y, month.m), [trades, month]);

  const cal = useMemo(() => {
    const prefix = `${month.y}-${String(month.m + 1).padStart(2, '0')}`;
    const byDay: Record<string, DayAgg> = {};
    for (const tr of trades) {
      if (!tr.date.startsWith(prefix)) continue;
      const e = byDay[tr.date] ?? { pnl: 0, count: 0, wins: 0 };
      e.pnl += tr.pnl; e.count += 1; if (tr.pnl > 0) e.wins += 1;
      byDay[tr.date] = e;
    }
    const lead = (new Date(month.y, month.m, 1).getDay() + 6) % 7; // Monday-first offset
    const weeks: { key: string; days: { date: Date; key: string; inMonth: boolean }[]; pnl: number; count: number }[] = [];
    for (let w = 0; w < 6; w++) {
      const days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(month.y, month.m, 1 - lead + w * 7 + i);
        return { date, key: dayKey(date), inMonth: date.getMonth() === month.m };
      });
      if (!days.some(d => d.inMonth)) continue;
      const agg = days.map(d => (d.inMonth ? byDay[d.key] : undefined)).filter(Boolean) as DayAgg[];
      weeks.push({ key: days[0].key, days, pnl: agg.reduce((s, d) => s + d.pnl, 0), count: agg.reduce((s, d) => s + d.count, 0) });
    }
    const weekend = weeks.some(w => w.days.slice(5).some(d => d.inMonth && byDay[d.key]));
    const cols = weekend ? 7 : 5;
    // A month can start on a weekend: skip rows with nothing to show.
    return { byDay, cols, weeks: weeks.filter(w => w.days.slice(0, cols).some(d => d.inMonth)), daysTraded: Object.keys(byDay).length };
  }, [trades, month]);

  // Best/worst day (visible month) + trailing profitable-day streak (all trades).
  const summary = useMemo(() => {
    let best: { key: string; pnl: number } | null = null;
    let worst: { key: string; pnl: number } | null = null;
    for (const [key, d] of Object.entries(cal.byDay)) {
      if (!best || d.pnl > best.pnl) best = { key, pnl: d.pnl };
      if (!worst || d.pnl < worst.pnl) worst = { key, pnl: d.pnl };
    }
    const all = new Map<string, number>();
    for (const tr of trades) all.set(tr.date, (all.get(tr.date) || 0) + tr.pnl);
    const days = [...all.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) { if (days[i][1] > 0) streak += 1; else break; }
    return { best, worst, streak };
  }, [cal, trades]);

  const today = dayKey(new Date());
  const names = t('dash.cal.days').split(',');
  const monthName = t('dash.cal.months').split(',')[month.m];

  return (
    <Card span={8} index={index} as="section" aria-label={t('dash.cal.title')}>
      <div className="n-sp dash-cal__head">
        <div>
          <h2 className="n-card-title">{monthName} {month.y}</h2>
          <p className="n-mut n-small">
            <b className={monthly.pnl >= 0 ? 'n-pos' : 'n-neg'}>{money(monthly.pnl)}</b> · {t('dash.cal.daysTraded', { count: cal.daysTraded })}
          </p>
        </div>
        <div className="dash-cal__nav">
          <button type="button" className="n-btn n-btn--ghost n-btn--icon" aria-label={t('dash.cal.prev')} onClick={() => shift(-1)}><Icon name="chevron" className="n-icon dash-rot-l" /></button>
          <button type="button" className="n-btn n-btn--ghost" onClick={() => { const d = new Date(); setMonth({ y: d.getFullYear(), m: d.getMonth() }); }}>{t('dash.cal.today')}</button>
          <button type="button" className="n-btn n-btn--ghost n-btn--icon" aria-label={t('dash.cal.next')} onClick={() => shift(1)}><Icon name="chevron" className="n-icon dash-rot-r" /></button>
        </div>
      </div>

      <div className="n-cal" style={{ ['--cols' as string]: cal.cols }}>
        {names.slice(0, cal.cols).map(d => <span key={d} className="n-cal__dow">{d}</span>)}
        <span className="n-cal__dow n-cal__wk">{t('dash.cal.week')}</span>
        {cal.weeks.map(w => (
          <div key={w.key} style={{ display: 'contents' }}>
            {w.days.slice(0, cal.cols).map(({ date, key, inMonth }) => {
              if (!inMonth) return <span key={key} />;
              const d = cal.byDay[key];
              const tone = d ? (d.pnl > 0 ? 'win' : d.pnl < 0 ? 'loss' : 'be') : undefined;
              const count = d ? t('dash.cal.trades', { count: d.count }) : '';
              const label = d ? t('dash.cal.cellAria', { date: key, pnl: money(d.pnl), trades: count, wr: fmtWinRate(d.wins, d.count) }) : key;
              return (
                <button key={key} type="button" className="n-cal__day" data-tone={tone} data-today={key === today || undefined}
                  disabled={!d} aria-label={label} title={d ? label : undefined} onClick={() => navigate(`/journal?date=${key}`)}>
                  <span className="n-cal__top"><span>{date.getDate()}</span>{d && <span className="n-cal__meta">{count}</span>}</span>
                  {d && <span className="n-cal__val"><b>{fmtCompact(d.pnl, currencySymbol)}</b><span className="n-cal__meta">{fmtWinRate(d.wins, d.count)}</span></span>}
                </button>
              );
            })}
            <div className="n-cal__wk n-cal__sum">
              {w.count > 0 && <><b className={w.pnl >= 0 ? undefined : 'n-neg'}>{money(w.pnl)}</b><span>{t('dash.cal.trades', { count: w.count })}</span></>}
            </div>
          </div>
        ))}
      </div>

      {monthly.trades === 0 ? (
        <p className="dash-cal__foot n-mut">
          {t('dash.cal.emptyMonth')}
          <button type="button" className="n-link" onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('dash.cal.addFirst')}</button>
        </p>
      ) : (
        <p className="dash-cal__foot n-mut n-small">
          {summary.best && summary.best.pnl > 0 && <span>{t('dash.cal.best', { pnl: money(summary.best.pnl), date: summary.best.key.slice(5) })}</span>}
          {summary.worst && summary.worst.pnl < 0 && <span>{t('dash.cal.worst', { pnl: money(summary.worst.pnl), date: summary.worst.key.slice(5) })}</span>}
          {summary.streak > 0 && <span>{t('dash.cal.streak', { count: summary.streak })}</span>}
        </p>
      )}
    </Card>
  );
}
