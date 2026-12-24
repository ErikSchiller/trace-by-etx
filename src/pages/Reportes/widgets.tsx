import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { monthShort, dayMonth, sessionLabel, shortDate, weekdayName } from '../../i18n/labels';
import { getCumulativePnL, getWinRate, getProfitFactor, type Trade } from '../../store/tradeStore';
import { type PropFirmAccount, getTotalInvested, getTotalPayouts } from '../../store/propFirmStore';
import { LineChart } from '../../components/Charts/LineChart';
import { CountUp } from '../../components/noche/motion';
import { generateInsights, pickTopInsights } from '../../utils/reportInsights';
import { accountName, plain as dollars } from '../PropFirms/shared';
import { Columns, type Datum } from './charts';
import { byMonth, bySetup, byWeekday, equityPoints, groupBy, pct, rCounts, R_BUCKETS, ratio, SESSIONS, statsFor, tone, useMoney } from './shared';

export interface WidgetCtx { trades: Trade[]; accounts: PropFirmAccount[]; config?: Record<string, unknown> }
export type WidgetCategory = 'KPIs' | 'Charts' | 'Tables' | 'Insights' | 'Prop Firms' | 'Custom';
export interface WidgetDef { category: WidgetCategory; defaultW: number; configurable?: boolean; Render: (ctx: WidgetCtx) => ReactNode }

/* ── building blocks ── */
function Tile({ value, format, cls, sub }: { value: number | null; format: (n: number) => string; cls?: string; sub?: string }) {
  return <div className="rep-tile"><b className={`n-big ${cls ?? ''}`}>{value === null ? '—' : isFinite(value) ? <CountUp value={value} format={format} /> : format(value)}</b>{sub && <span className="n-mut n-small">{sub}</span>}</div>;
}
function Lines({ rows, none }: { rows: { id: string; a: ReactNode; b: ReactNode; cls?: string }[]; none: string }) {
  return rows.length ? <div className="rep-lines">{rows.map(r => <div key={r.id}><span className="n-ellipsis">{r.a}</span><b className={r.cls}>{r.b}</b></div>)}</div> : <p className="n-mut n-small">{none}</p>;
}
const useDays = () => { const { t } = useTranslation(); return (n: number) => t('pf.days', { count: Math.round(n) }); };
const count = (n: number) => String(Math.round(n));

function profitableDayStreak(trades: Trade[]) {
  const days = dayTotals(trades).sort((a, b) => a[0].localeCompare(b[0]));
  let cur = 0, best = 0, run = 0;
  for (const [, v] of days) { if (v > 0) { run++; best = Math.max(best, run); } else run = 0; }
  for (let i = days.length - 1; i >= 0; i--) { if (days[i][1] > 0) cur++; else break; }
  return { cur, best };
}
const dayTotals = (trades: Trade[]) => [...groupBy(trades, t => t.date)].map(([d, l]) => [d, l.reduce((s, t) => s + t.pnl, 0)] as [string, number]);

function Chart({ data, label }: { data: Datum[]; label: string }) { return <Columns label={label} height={110} dense={data.length > 7} data={data} />; }

function Money({ value, sub, signed = true }: { value: number | null; sub?: string; signed?: boolean }) {
  const { money } = useMoney();
  return <Tile value={value} format={money} cls={value !== null && signed ? tone(value) : undefined} sub={sub} />;
}
function Streak({ n }: { n: number }) { return <Tile value={n} format={useDays()} />; }
function Equity({ trades, grid }: { trades: Trade[]; grid?: boolean }) {
  const { t } = useTranslation();
  return <LineChart data={equityPoints(trades)} height={140} showGrid={grid} showPeak={grid} emptyLabel={t('rep.noData')} />;
}

const METRICS: Record<string, { fn: (l: Trade[]) => number; kind: 'money' | 'pct' | 'ratio' | 'count' }> = {
  netpnl: { fn: l => getCumulativePnL(l), kind: 'money' },
  winrate: { fn: l => getWinRate(l), kind: 'pct' },
  pf: { fn: l => getProfitFactor(l), kind: 'ratio' },
  count: { fn: l => l.length, kind: 'count' },
  avgwin: { fn: l => statsFor(l).aw, kind: 'money' },
  avgloss: { fn: l => statsFor(l).al, kind: 'money' },
};
export const METRIC_KEYS = Object.keys(METRICS);

/* ── Registry ── (saved dashboards reference these keys: never rename them) */
export const WIDGET_DEFS: Record<string, WidgetDef> = {
  kpi_netpnl: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => { const { t } = useTranslation(); return <Money value={getCumulativePnL(trades)} sub={t('rep.nOps', { count: trades.length })} />; } },
  kpi_pf: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Tile value={getProfitFactor(trades)} format={ratio} /> },
  kpi_winrate: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Tile value={getWinRate(trades)} format={pct} /> },
  kpi_count: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Tile value={trades.length} format={count} /> },
  kpi_best: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Money value={trades.length ? Math.max(...trades.map(t => t.pnl)) : null} /> },
  kpi_worst: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Money value={trades.length ? Math.min(...trades.map(t => t.pnl)) : null} /> },
  kpi_streak: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Streak n={profitableDayStreak(trades).cur} /> },
  kpi_beststreak: { category: 'KPIs', defaultW: 1, Render: ({ trades }) => <Streak n={profitableDayStreak(trades).best} /> },
  kpi_invested: { category: 'Prop Firms', defaultW: 1, Render: ({ accounts }) => <Tile value={getTotalInvested(accounts)} format={dollars} /> },
  kpi_payouts: { category: 'Prop Firms', defaultW: 1, Render: ({ accounts }) => <Tile value={getTotalPayouts(accounts)} format={dollars} cls="n-pos" /> },

  chart_equity: { category: 'Charts', defaultW: 2, Render: ({ trades }) => <Equity trades={trades} grid /> },
  chart_cumulative: { category: 'Charts', defaultW: 2, Render: ({ trades }) => <Equity trades={trades} grid={false} /> },
  chart_monthly: { category: 'Charts', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Chart label={t('rep.monthly')} data={byMonth(trades).map(m => ({ id: m.month, label: monthShort(m.month), value: m.pnl, text: money(m.pnl) }))} />; } },
  chart_session: { category: 'Charts', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Chart label={t('rep.sessions')} data={SESSIONS.map(s => { const p = statsFor(trades.filter(x => x.session === s)); return { id: s, label: sessionLabel(t, s), value: p.pnl, text: p.n ? money(p.pnl) : '' }; })} />; } },
  chart_weekday: { category: 'Charts', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Chart label={t('rep.weekday')} data={byWeekday(trades).map(d => ({ id: String(d.day), label: weekdayName(d.day, 'short'), value: d.pnl, text: d.n ? money(d.pnl) : '' }))} />; } },
  chart_setup: { category: 'Charts', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Chart label={t('rep.setups')} data={bySetup(trades).slice(0, 6).map(s => ({ id: s.setup, label: s.setup || t('rep.noSetup'), value: s.pnl, text: money(s.pnl) }))} />; } },
  chart_rdist: { category: 'Charts', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); return <Chart label={t('rep.rdist')} data={rCounts(trades).map((c, i) => ({ id: String(i), label: R_BUCKETS[i] === 3 ? '3R+' : `${R_BUCKETS[i]}R`, value: c, text: String(c), tone: R_BUCKETS[i] < 0 ? 'neg' : R_BUCKETS[i] ? 'pos' : 'mut' }))} />; } },

  table_recent: { category: 'Tables', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Lines none={t('rep.noOps')} rows={trades.slice(0, 6).map(x => ({ id: x.id, a: <>{x.asset} <span className="n-mut n-small">{shortDate(x.date)}</span></>, b: money(x.pnl), cls: tone(x.pnl) }))} />; } },
  table_setups: { category: 'Tables', defaultW: 2, Render: ({ trades }) => { const { t } = useTranslation(); const { money } = useMoney(); return <Lines none={t('rep.noOps')} rows={bySetup(trades).slice(0, 6).map(s => ({ id: s.setup, a: <>{s.setup || t('rep.noSetup')} <span className="n-mut n-small">{t('rep.nOps', { count: s.n })}</span></>, b: money(s.pnl), cls: tone(s.pnl) }))} />; } },
  table_accounts: { category: 'Prop Firms', defaultW: 2, Render: ({ accounts }) => { const { t } = useTranslation(); return <Lines none={t('rep.d.noAcc')} rows={accounts.slice(0, 6).map(a => ({ id: a.id, a: accountName(a), b: t(`dash.prop.phase.${a.phase}`), cls: a.phase === 'blown' ? 'n-neg' : undefined }))} />; } },
  table_payouts: { category: 'Prop Firms', defaultW: 2, Render: ({ accounts }) => { const { t } = useTranslation(); return <Lines none={t('rep.d.noPay')} rows={accounts.flatMap(a => a.payouts.map(p => ({ ...p, firm: a.firm }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map(p => ({ id: p.id, a: <>{p.firm} <span className="n-mut n-small">{dayMonth(p.date)}</span></>, b: dollars(p.netAmount), cls: 'n-pos' }))} />; } },

  insight_carousel: { category: 'Insights', defaultW: 2, Render: ({ trades, accounts }) => {
    const { t } = useTranslation(); const { sym } = useMoney();
    const top = pickTopInsights(generateInsights(t, trades, accounts, sym), 3);
    return top.length ? <div className="rep-ins">{top.map(i => <div key={i.id} className="rep-insline"><div><b>{i.title}</b><p className="n-mut n-small">{i.description}</p></div></div>)}</div> : <p className="n-mut n-small">{t('rep.d.noInsights')}</p>;
  } },
  insight_bestday: { category: 'Insights', defaultW: 1, Render: ({ trades }) => { const d = dayTotals(trades).sort((a, b) => b[1] - a[1])[0]; return <Money value={d ? d[1] : null} sub={d && shortDate(d[0])} />; } },
  insight_worstday: { category: 'Insights', defaultW: 1, Render: ({ trades }) => { const d = dayTotals(trades).sort((a, b) => a[1] - b[1])[0]; return <Money value={d ? d[1] : null} sub={d && shortDate(d[0])} />; } },

  custom_kpi: { category: 'Custom', defaultW: 1, configurable: true, Render: ({ trades, config }) => {
    const { t } = useTranslation(); const { money } = useMoney();
    const key = METRICS[config?.metric as string] ? (config?.metric as string) : 'netpnl';
    const setup = config?.setup as string | undefined, session = config?.session as string | undefined;
    const list = trades.filter(x => (!setup || x.setup === setup) && (!session || x.session === session));
    const { fn, kind } = METRICS[key], v = fn(list);
    return <Tile key={key} value={v} format={{ money, pct, ratio, count }[kind]} cls={key === 'netpnl' ? tone(v) : undefined} sub={[t('rep.nOps', { count: list.length }), setup, session && sessionLabel(t, session)].filter(Boolean).join(', ')} />;
  } },
};

export const CATEGORIES: WidgetCategory[] = ['KPIs', 'Charts', 'Tables', 'Insights', 'Prop Firms', 'Custom'];
export const widgetsIn = (c: WidgetCategory) => Object.keys(WIDGET_DEFS).filter(k => WIDGET_DEFS[k].category === c);

export const TEMPLATES: { id: 'daily' | 'propfirm' | 'deep'; widgets: { type: string; w: number }[] }[] = [
  { id: 'daily', widgets: [{ type: 'kpi_netpnl', w: 1 }, { type: 'kpi_count', w: 1 }, { type: 'kpi_winrate', w: 1 }, { type: 'kpi_streak', w: 1 }, { type: 'table_recent', w: 2 }, { type: 'chart_session', w: 2 }] },
  { id: 'propfirm', widgets: [{ type: 'kpi_invested', w: 1 }, { type: 'kpi_payouts', w: 1 }, { type: 'table_accounts', w: 2 }, { type: 'chart_monthly', w: 2 }, { type: 'table_payouts', w: 2 }] },
  { id: 'deep', widgets: [{ type: 'chart_equity', w: 2 }, { type: 'chart_setup', w: 2 }, { type: 'chart_weekday', w: 2 }, { type: 'chart_rdist', w: 2 }, { type: 'insight_carousel', w: 2 }] },
];
