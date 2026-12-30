import { localDateKey } from '../../utils/dates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import type { Trade } from '../../store/tradeStore';
import { formatDate } from '../../utils/formatIntl';
import { useInsightPanel } from '../../store/insightPanelStore';
import { useTranslation } from '../../i18n/i18n';
import { Card, EmptyState, Segmented } from '../noche/ui';
import { fmtMoney } from '../../pages/Dashboard/format';
import { maskMoney } from '../../store/privacyStore';
import { CountUp, useEntryAnimation } from '../noche/motion';
import { Icon } from '../noche/icons';
import '../../pages/Dashboard/dashboard.css'; // Reports shows this panel too

type Range = 'all' | '1y' | '6m' | '3m' | '1m' | '1w';
const LOOKBACK: Record<Range, number | null> = { all: null, '1y': 365, '6m': 180, '3m': 90, '1m': 30, '1w': 7 };
const RANGES = Object.keys(LOOKBACK) as Range[];

interface Pt { date: string; equity: number; dayPnl: number; dayTrades: number; dayWins: number; prevEquity?: number }

function buildCurve(trades: Trade[], lookback: number | null): Pt[] {
  let list = trades;
  if (lookback) { const c = new Date(); c.setDate(c.getDate() - lookback); const cut = localDateKey(c); list = trades.filter(t => t.date >= cut); }
  const byDate: Record<string, { pnl: number; n: number; wins: number }> = {};
  list.forEach(t => { const e = byDate[t.date] ?? { pnl: 0, n: 0, wins: 0 }; e.pnl += t.pnl; e.n += 1; if (t.pnl > 0) e.wins += 1; byDate[t.date] = e; });
  const dates = Object.keys(byDate).sort();
  let cum = 0;
  return dates.map(d => { const e = byDate[d]; cum += e.pnl; return { date: d, equity: Math.round(cum), dayPnl: e.pnl, dayTrades: e.n, dayWins: e.wins }; });
}

function compactMoney(n: number, sym: string): string {
  const s = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1000) return maskMoney(`${s}${sym}${(a / 1000).toFixed(a >= 10000 || a % 1000 === 0 ? 0 : 1)}K`);
  return maskMoney(`${s}${sym}${Math.round(a)}`);
}

export function EquityCurvePanel({ trades, prevTrades, currencySymbol, index, span = 8, startComparing = false }: { span?: 8 | 12; startComparing?: boolean; trades: Trade[]; prevTrades?: Trade[] | null; currencySymbol: string; index: number }) {
  const { t } = useTranslation();
  const chart = useRef<HTMLDivElement>(null);
  const animate = useEntryAnimation();
  const [range, setRange] = useState<Range>('all');
  const [compare, setCompare] = useState(startComparing);
  const lookback = LOOKBACK[range];

  const data = useMemo(() => {
    const cur = buildCurve(trades, lookback);
    if (compare && prevTrades && prevTrades.length) {
      const prev = buildCurve(prevTrades, lookback);
      return cur.map((p, i) => ({ ...p, prevEquity: prev[i]?.equity }));
    }
    return cur;
  }, [trades, prevTrades, lookback, compare]);

  const total = data.length ? data[data.length - 1].equity : 0;
  const prevTotal = useMemo(() => { if (!prevTrades?.length) return null; const p = buildCurve(prevTrades, lookback); return p.length ? p[p.length - 1].equity : 0; }, [prevTrades, lookback]);
  const deltaPct = prevTotal && prevTotal !== 0 ? ((total - prevTotal) / Math.abs(prevTotal)) * 100 : null;
  const lineColor = total >= 0 ? 'var(--blue)' : 'var(--red)';
  const canCompare = !!(prevTrades && prevTrades.length);
  const money = (n: number) => fmtMoney(n, currencySymbol);
  const hasCurve = data.length >= 2;

  // Page entrance only: the line draws itself, then its area fades in.
  useEffect(() => {
    if (animate && hasCurve && chart.current) return drawCurve(chart.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Card span={span} index={index} as="section" aria-label={t('dash.equity.title')} className="dash-equity">
      <div className="n-sp dash-equity__head">
        <div>
          <h2 className="n-card-title">{t('dash.equity.title')}</h2>
          <p className={`n-big dash-equity__n ${total >= 0 ? 'n-pos' : 'n-neg'}`}><CountUp value={total} format={money} index={index} /></p>
          {deltaPct !== null && <p className={`n-small ${deltaPct >= 0 ? 'n-pos' : 'n-neg'}`}>{t('dash.equity.vsPrev', { pct: `${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(0)}%` })}</p>}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {canCompare && <button type="button" className="n-seg__btn dash-toggle" aria-pressed={compare} onClick={() => setCompare(c => !c)}>{t('dash.equity.compare')}</button>}
          <Segmented inner aria-label={t('dash.equity.rangeAria')} value={range} onChange={setRange} options={RANGES.map(r => ({ value: r, label: t(`dash.equity.ranges.${r}`) }))} className="dash-equity__seg" />
        </div>
      </div>

      <div ref={chart} className="dash-equity__chart" role="img" aria-label={`${t('dash.equity.aria')}: ${money(total)}`}>
        {!hasCurve ? (
          <EmptyState icon={<Icon name="trend" size={24} />} title={t('dash.equity.empty')} />
        ) : (
          <ResponsiveContainer width="100%" height={310}>
            <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} onClick={(st: { activeLabel?: string | number }) => { if (st && st.activeLabel) useInsightPanel.getState().open({ type: 'date', value: String(st.activeLabel) }); }} style={{ cursor: 'pointer' }}>
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={lineColor} stopOpacity={0.42} />
                  <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tickFormatter={d => formatDate(d, { day: 'numeric', month: 'short' })} tick={AXIS} axisLine={false} tickLine={false} minTickGap={44} />
              <YAxis tickFormatter={n => compactMoney(n, currencySymbol)} tick={AXIS} axisLine={false} tickLine={false} width={56} />
              <ReferenceLine y={0} stroke="var(--line)" />
              <Tooltip content={<EqTooltip money={money} />} cursor={{ stroke: 'var(--edge)' }} />
              {compare && <Area dataKey="prevEquity" type="monotone" stroke="var(--mut-card)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" fill="none" dot={false} isAnimationActive={false} />}
              <Area className="eq-main" dataKey="equity" type="monotone" stroke={lineColor} strokeWidth={2.5} strokeLinecap="round" fill="url(#eqFill)" dot={false} activeDot={{ r: 5, fill: lineColor, stroke: 'var(--ink)', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

const AXIS = { fill: 'var(--mut-card)', fontSize: 12 };

/** Recharts mounts its paths after measuring, so wait for them (a few frames). */
function drawCurve(root: HTMLElement): () => void {
  let raf = 0;
  const started = performance.now();
  const running: Animation[] = [];
  root.style.visibility = 'hidden';
  const tick = () => {
    const line = root.querySelector<SVGPathElement>('.eq-main .recharts-area-curve');
    const area = root.querySelector<SVGPathElement>('.eq-main .recharts-area-area');
    if (!line || !area) {
      if (performance.now() - started > 1500) root.style.visibility = '';
      else raf = requestAnimationFrame(tick);
      return;
    }
    const n = line.getTotalLength();
    running.push(
      line.animate([{ strokeDasharray: `${n}`, strokeDashoffset: n }, { strokeDasharray: `${n}`, strokeDashoffset: 0 }], { duration: 1700, delay: 320, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'backwards' }),
      area.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1100, fill: 'backwards' }),
    );
    root.style.visibility = '';
  };
  tick();
  return () => { cancelAnimationFrame(raf); running.forEach(a => a.cancel()); root.style.visibility = ''; };
}

function EqTooltip({ active, payload, money }: { active?: boolean; payload?: Array<{ dataKey?: string | number; payload?: Pt }>; money: (n: number) => string }) {
  const { t } = useTranslation();
  const p = active && payload?.length ? (payload.find(x => x.dataKey === 'equity') ?? payload[0])?.payload : undefined;
  if (!p) return null;
  const wr = p.dayTrades ? Math.round((p.dayWins / p.dayTrades) * 100) : 0;
  return (
    <div className="n-tooltip">
      <b>{formatDate(p.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
      <span className={p.equity >= 0 ? 'n-pos' : 'n-neg'}>{t('dash.equity.cum', { v: money(p.equity) })}</span>
      <span className={p.dayPnl >= 0 ? 'n-pos' : 'n-neg'}>{t('dash.equity.day', { v: money(p.dayPnl) })}</span>
      <span>{t('dash.equity.dayTrades', { count: p.dayTrades, wr })}</span>
    </div>
  );
}

export default EquityCurvePanel;
