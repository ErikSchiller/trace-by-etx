import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { monthShort, monthYear, weekdayName } from '../../i18n/labels';
import { getWinRate, getProfitFactor, getCumulativePnL, type Trade } from '../../store/tradeStore';
import type { PropFirmAccount } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { EquityCurvePanel } from '../../components/Dashboard/EquityCurvePanel';
import { RecapPrompt } from '../../components/WeeklyRecap/RecapPrompt';
import { CountUp } from '../../components/noche/motion';
import { Card, Ring } from '../../components/noche/ui';
import { Icon, type IconName } from '../../components/noche/icons';
import { generateInsights, pickTopInsights, type Insight, type InsightTab } from '../../utils/reportInsights';
import { formatDelta, type DeltaResult } from '../Dashboard/format';
import { Columns, Facts, Panel } from './charts';
import { bySetup, byMonth, byWeekday, expectancyR, oldestFirst, pct, rCounts, R_BUCKETS, ratio, signedR, tone, useMoney } from './shared';
import { SetupRows } from './Tecnico';

export interface ReportProps { trades: Trade[]; prevTrades: Trade[] | null; compareOn: boolean }

export function OverviewKpis({ trades, prevTrades, compareOn }: ReportProps) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const beCountsAsWin = useSettingsStore(s => s.beCountsAsWin);
  const calc = (l: Trade[]) => ({ cum: getCumulativePnL(l), n: l.length, wr: getWinRate(l, beCountsAsWin), pf: getProfitFactor(l) });
  const s = calc(trades), p = prevTrades?.length ? calc(prevTrades) : undefined;
  const delta = (d: DeltaResult | null) => compareOn && <span className={`n-small ${d ? (d.positive ? 'n-pos' : 'n-neg') : 'n-mut'}`}>{d?.text ?? t('rep.noPrev')}</span>;
  const cell = (i: number, label: string, value: number, format: (n: number) => string, d: DeltaResult | null, cls?: string, ring?: boolean) => (
    <Card span={3} index={i} className="rep-kpi">
      {ring && <Ring value={value} />}
      <div><b className={`n-big ${cls ?? ''}`}>{isFinite(value) ? <CountUp value={value} format={format} index={i} /> : format(value)}</b><span className="n-mut n-small">{label}</span>{delta(d)}</div>
    </Card>
  );
  return (
    <div className="n-grid rep-kpis">
      {cell(1, t('rep.pnl'), s.cum, money, formatDelta(s.cum, p?.cum, 'pct'), tone(s.cum))}
      {cell(2, t('rep.wr'), s.wr, pct, formatDelta(s.wr, p?.wr, 'pp'), undefined, true)}
      {cell(3, t('rep.pf'), s.pf, ratio, formatDelta(s.pf, p?.pf, 'abs'))}
      {cell(4, t('rep.n'), s.n, n => String(Math.round(n)), formatDelta(s.n, p?.n, 'pct'))}
    </div>
  );
}

export function Overview({ trades, prevTrades, compareOn, accounts, onTab }: ReportProps & { accounts: PropFirmAccount[]; onTab: (t: InsightTab) => void }) {
  const { t, i18n } = useTranslation();
  const { sym, money } = useMoney();
  const [showAll, setShowAll] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const insights = useMemo(() => generateInsights(t, trades, accounts, sym), [trades, accounts, sym, i18n.language]);
  const top = pickTopInsights(insights, 3);
  const months = byMonth(trades), counts = rCounts(trades), rMean = expectancyR(trades);
  const wins = trades.filter(x => x.pnl > 0).length, losses = trades.filter(x => x.pnl < 0).length, be = trades.length - wins - losses;

  return (
    <div className="n-grid">
      <Panel title={t('rep.weekday')} index={3}>
        <Columns label={t('rep.weekday')} data={byWeekday(trades).map(d => ({ id: String(d.day), label: weekdayName(d.day, 'short'), meta: weekdayName(d.day), value: d.pnl, text: d.n ? money(d.pnl) : '', ctx: { type: 'weekday', value: d.day } }))} />
      </Panel>

      <Panel title={t('rep.insights')} sub={t('rep.basedOn', { v: t('rep.nOps', { count: trades.length }) })} index={5}
        aside={insights.length > top.length && <button type="button" className="n-link" aria-expanded={showAll} onClick={() => setShowAll(v => !v)}>{showAll ? t('rep.hide') : t('rep.allInsights', { n: insights.length })}</button>}>
        {top.length === 0 ? <p className="n-mut">{t(trades.length < 10 ? 'rep.noInsights' : 'rep.calm')}</p>
          : <div className="rep-ins">{(showAll ? [...top, ...insights.filter(i => !top.includes(i))] : top).map(i => <InsightLine key={i.id} ins={i} onTab={onTab} />)}</div>}
      </Panel>

      <EquityCurvePanel key={String(compareOn)} trades={trades} prevTrades={prevTrades} currencySymbol={sym} index={6} span={12} startComparing={compareOn} />

      <Panel title={t('rep.monthly')} span={7} index={7}>
        <Columns label={t('rep.monthly')} height={130} dense={months.length > 6} data={months.map(m => ({ id: m.month, label: monthShort(m.month), meta: monthYear(+m.month.slice(0, 4), +m.month.slice(5) - 1), value: m.pnl, text: money(m.pnl), ctx: { type: 'month', value: m.month } }))} />
      </Panel>
      <Panel title={t('rep.setups')} span={5} index={8}><SetupRows rows={bySetup(trades).slice(0, 5)} /></Panel>

      <Panel title={t('rep.rdist')} span={7} index={9} sub={t(rMean >= 0 ? 'rep.biasUp' : 'rep.biasDown', { v: signedR(rMean, 2) })}>
        <Columns label={t('rep.rdist')} height={110} data={counts.map((c, i) => ({ id: String(i), label: R_BUCKETS[i] === 3 ? '3R+' : `${R_BUCKETS[i]}R`, meta: `${R_BUCKETS[i]}R`, value: c, text: String(c), tone: R_BUCKETS[i] < 0 ? 'neg' : R_BUCKETS[i] === 0 ? 'mut' : 'pos', ctx: { type: 'rbucket', value: R_BUCKETS[i] } }))} />
      </Panel>
      <Panel title={t('rep.wl')} span={5} index={10}>
        <div className="rep-split" role="img" aria-label={`${wins} / ${losses} / ${be}`}>{wins > 0 && <i style={{ flex: wins }} />}{losses > 0 && <i data-tone="neg" style={{ flex: losses }} />}{be > 0 && <i data-tone="mut" style={{ flex: be }} />}</div>
        <Facts items={[{ k: t('rep.won'), v: wins, tone: 'n-pos' }, { k: t('rep.lost'), v: losses, tone: 'n-neg' }, { k: t('rep.be'), v: be }, { k: t('rep.exp'), v: `${signedR(rMean, 2)}R`, tone: tone(rMean) }]} />
      </Panel>
      <Streaks trades={trades} />
      <RecapPrompt index={12} />
    </div>
  );
}

const CAT_ICON: Record<string, IconName> = { win_rate: 'calendar', session: 'globe', setup: 'goal', timing: 'dates', consistency: 'rep', streak: 'flame', emotional: 'user', error_tag: 'close', prop_firm: 'prop' };

function InsightLine({ ins, onTab }: { ins: Insight; onTab: (t: InsightTab) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const go = ins.actionHref ? () => navigate(ins.actionHref!) : ins.actionTab && ins.actionTab !== 'overview' ? () => onTab(ins.actionTab!) : null;
  return (
    <div className="rep-insline">
      <span className="n-logo" data-tone={ins.severity} aria-hidden="true"><Icon name={CAT_ICON[ins.category] ?? 'spark'} /></span>
      <div><b>{ins.title}</b><p className="n-mut n-small">{ins.description}</p>{go && <button type="button" className="n-link" onClick={go}>{ins.actionLabel ?? t('rep.more')}</button>}</div>
    </div>
  );
}

function Streaks({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const s = useMemo(() => {
    const sorted = oldestFirst(trades);
    let bw = 0, bl = 0, cw = 0, cl = 0;
    for (const x of sorted) {
      if (x.pnl > 0) { cw++; cl = 0; bw = Math.max(bw, cw); }
      else if (x.pnl < 0) { cl++; cw = 0; bl = Math.max(bl, cl); }
    }
    let cur = 0; let type: 'win' | 'loss' | null = null;
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].pnl === 0) break;
      const ty = sorted[i].pnl > 0 ? 'win' : 'loss';
      type ??= ty;
      if (ty !== type) break;
      cur++;
    }
    return { bw, bl, cur, type };
  }, [trades]);
  return (
    <Panel title={t('rep.streaks')} index={11}>
      <div className="rep-three">
        <div><b className="n-big n-pos">{s.bw}</b><span className="n-mut n-small">{t('rep.sBest')}</span></div>
        <div><b className="n-big n-neg">{s.bl}</b><span className="n-mut n-small">{t('rep.sWorst')}</span></div>
        <div><b className={`n-big ${s.type === 'win' ? 'n-pos' : s.type === 'loss' ? 'n-neg' : ''}`}>{s.type ? t(s.type === 'win' ? 'rep.inWin' : 'rep.inLoss', { n: s.cur }) : 0}</b><span className="n-mut n-small">{t('rep.sNow')}</span></div>
      </div>
    </Panel>
  );
}
