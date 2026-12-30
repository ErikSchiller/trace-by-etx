import { localDateKey } from '../../utils/dates';
import { useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import {
  useFilteredTrades, usePreviousPeriodTrades, useUserTrades,
  getCumulativePnL, getWinRate, getProfitFactor, getDayWinRate, getDailyPnL,
  getAvgWin, getAvgLoss, getEquityCurve, getRecentTrades, type Trade,
} from '../../store/tradeStore';
import { useDateRangeStore, COMPARE_LABEL } from '../../store/dateRangeStore';
import { maskMoney } from '../../store/privacyStore';
import { useSettingsStore } from '../../store/settingsStore';
import { usePlan } from '../../hooks/usePlan';
import { PLANS } from '../../config/plans';
import { tradingDaysLast7 } from '../../utils/recap';
import { hasJoinedAiWaitlist } from '../../config/tracer-ai-content';
import { RecapPrompt } from '../../components/WeeklyRecap/RecapPrompt';
import { ProLock } from '../../components/UI/ProLock';
import { LineChart } from '../../components/Charts/LineChart';
import { TraceScorePanel } from '../../components/Dashboard/TraceScorePanel';
import { DailyFlowWidget } from '../../components/Dashboard/DailyFlowWidget';
import { StreaksPanel } from '../../components/Dashboard/StreaksPanel';
import { EquityCurvePanel } from '../../components/Dashboard/EquityCurvePanel';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { AiWaitlistModal } from '../../components/UI/AiWaitlistModal';
import { CountUp } from '../../components/noche/motion';
import { Bar, Card, CardHeader } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { EmptyHero, Hero, type LossAlert } from './Hero';
import { KpiRow, DeltaText, type Kpi } from './KpiRow';
import { MonthCalendar } from './MonthCalendar';
import { PropFirmGroups } from './PropFirmGroups';
import { ProgressHeatmap } from './ProgressHeatmap';
import { fmtMoney, formatDelta } from './format';
import './dashboard.css';

const pct0 = (n: number) => `${n.toFixed(0)}%`;
const dec2 = (n: number) => (isFinite(n) ? n.toFixed(2) : '∞');
const FREE_LIMIT = PLANS.free.features.maxTradesPerMonth;

/** Headline numbers for a set of trades. */
function computeStats(trades: Trade[], beCountsAsWin: boolean) {
  const aw = getAvgWin(trades);
  const al = Math.abs(getAvgLoss(trades));
  return {
    cum: getCumulativePnL(trades),
    wr: getWinRate(trades, beCountsAsWin),
    pf: getProfitFactor(trades),
    dwr: getDayWinRate(trades),
    aw, al,
    ratio: al > 0 ? aw / al : (aw > 0 ? aw : 0),
    wins: trades.filter(t => t.pnl > 0).length,
    losses: trades.filter(t => t.pnl < 0).length,
    be: trades.filter(t => t.pnl === 0).length,
  };
}

export function Dashboard() {
  const { t } = useTranslation();
  const allTrades = useUserTrades();
  const trades = useFilteredTrades();
  const prevTrades = usePreviousPeriodTrades();
  const preset = useDateRangeStore(s => s.preset);
  const beCountsAsWin = useSettingsStore(s => s.beCountsAsWin);
  const currencySymbol = useSettingsStore(s => s.currencySymbol);
  const accountSize = useSettingsStore(s => s.accountSize);
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const { isFree } = usePlan();
  const money = (n: number) => fmtMoney(n, currencySymbol);

  const stats = useMemo(() => computeStats(trades, beCountsAsWin), [trades, beCountsAsWin]);
  const prev = useMemo(() => (prevTrades ? computeStats(prevTrades, beCountsAsWin) : null), [prevTrades, beCountsAsWin]);

  // Period comparison
  const [compareOn, setCompareOn] = useState(() => localStorage.getItem('dash_compare') !== '0');
  const toggleCompare = () => setCompareOn(v => { localStorage.setItem('dash_compare', v ? '0' : '1'); return !v; });
  const compareLabel = COMPARE_LABEL[preset] ? t(`dates.compare.${preset}`) : null;
  const comparing = compareOn && prev !== null && compareLabel !== null;

  // Return over the configured account size.
  const returnPct = accountSize > 0 ? (stats.cum / accountSize) * 100 : 0;
  const returnText = `${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(1)}%`;

  const todayPnl = getDailyPnL(trades, localDateKey());
  const limitText = maskMoney(`${currencySymbol}${dailyLossLimit}`);
  const lossAlert: LossAlert | null =
    todayPnl <= -dailyLossLimit ? { severity: 'over', text: t('dash.lossOver', { limit: limitText }) }
    : todayPnl <= -(dailyLossLimit * 0.8) && todayPnl < 0 ? { severity: 'near', text: t('dash.lossNear', { pnl: money(todayPnl), limit: limitText }) }
    : null;

  const monthCount = useMemo(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return trades.filter(tr => tr.date.startsWith(key)).length;
  }, [trades]);

  const [detailId, setDetailId] = useState<string | null>(null);

  if (trades.length === 0) {
    const kpis: Kpi[] = ['winRate', 'profitFactor', 'dayWin', 'avgWinLoss'].map(k => ({ id: k, label: t(`dash.kpi.${k}`), value: null }));
    return (
      <>
        <EmptyHero filtered={allTrades.length > 0}><KpiRow kpis={kpis} index={4} /></EmptyHero>
        <div className="n-grid">
          <MonthCalendar trades={trades} currencySymbol={currencySymbol} index={8} />
          <DailyFlowWidget trades={trades} index={9} />
          <PropFirmGroups trades={trades} index={10} />
          <StreaksPanel index={11} span={12} />
          <AiTeaser index={12} />
        </div>
      </>
    );
  }

  const kpis: Kpi[] = [
    { id: 'winRate', label: t('dash.kpi.winRate'), value: stats.wr, format: pct0, ring: stats.wr, sub: t('dash.kpi.wbl', { w: stats.wins, be: stats.be, l: stats.losses }), delta: formatDelta(stats.wr, prev?.wr, 'pp') },
    { id: 'profitFactor', label: t('dash.kpi.profitFactor'), value: stats.pf, format: dec2, sub: t('dash.kpi.pfSub'), delta: formatDelta(stats.pf, prev?.pf, 'abs') },
    { id: 'dayWin', label: t('dash.kpi.dayWin'), value: stats.dwr, format: pct0, ring: stats.dwr, sub: t('dash.kpi.dayWinSub'), delta: formatDelta(stats.dwr, prev?.dwr, 'pp') },
    { id: 'avgWinLoss', label: t('dash.kpi.avgWinLoss'), value: stats.ratio, format: dec2, sub: <><span className="n-pos">{money(stats.aw)}</span> / <span className="n-neg">{money(-stats.al)}</span> · {t('dash.kpi.rr', { rr: stats.ratio.toFixed(1) })}</>, delta: formatDelta(stats.ratio, prev?.ratio, 'pct') },
  ];

  return (
    <>
      <Hero
        pnl={stats.cum}
        format={money}
        summary={`${t('dash.summary', { trades: t('dash.nTrades', { count: trades.length }), wins: t('dash.nWins', { count: stats.wins }), losses: t('dash.nLosses', { count: stats.losses }) })} · ${t('dash.ofAccount', { pct: returnText })}`}
        alert={lossAlert}
        delta={
          <>
            {compareLabel && (
              <div className="dash-hero__cmp">
                {comparing && <DeltaText res={formatDelta(stats.cum, prev?.cum, 'pct')} label={compareLabel} />}
                <button type="button" className="n-seg__btn dash-toggle" aria-pressed={compareOn} onClick={toggleCompare}>{t('dash.compare', { label: compareLabel })}</button>
              </div>
            )}
            {isFree && (
              <div className="dash-free">
                <span className="n-sp n-small">
                  <span>{t('dash.freeCounter', { n: monthCount, max: FREE_LIMIT })}</span>
                  {monthCount >= FREE_LIMIT && <b className="n-neg">{t('dash.freeLimit')}</b>}
                </span>
                <Bar pct={(monthCount / FREE_LIMIT) * 100} negative={monthCount >= FREE_LIMIT} index={3} />
              </div>
            )}
          </>
        }
      >
        <KpiRow kpis={kpis} index={4} compareLabel={comparing ? compareLabel : null} />
      </Hero>

      <div className="n-grid">
        <MonthCalendar trades={trades} currencySymbol={currencySymbol} index={8} />
        <DailyFlowWidget trades={trades} index={9} />
        <PropFirmGroups trades={trades} index={10} />
        <ProLock className="n-span-8" feature={t('dash.equity.lockTitle')} description={t('dash.equity.lockText')}>
          <EquityCurvePanel trades={trades} prevTrades={prevTrades} currencySymbol={currencySymbol} index={11} />
        </ProLock>
        <TraceScorePanel trades={trades} prevTrades={prevTrades} index={12} />
        <ProLock className="n-span-6" feature={t('dash.heat.title')} description={t('dash.heat.lockText')}>
          <ProgressHeatmap trades={trades} index={12} />
        </ProLock>
        <StreaksPanel index={12} />
        <RecentTrades trades={trades} money={money} onOpen={setDetailId} />
        <Balance trades={trades} balance={accountSize + stats.cum} pnl={stats.cum} returnText={returnText} currencySymbol={currencySymbol} />
        {tradingDaysLast7(trades) >= 3 && <RecapPrompt index={12} />}
        <AiTeaser index={12} />
      </div>

      <TradeDetailModal trade={trades.find(tr => tr.id === detailId) ?? null} onClose={() => setDetailId(null)} />
    </>
  );
}

function RecentTrades({ trades, money, onOpen }: { trades: Trade[]; money: (n: number) => string; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const recent = useMemo(() => getRecentTrades(trades, 5), [trades]);
  return (
    <Card span={8} index={12} as="section" aria-label={t('dash.recent.title')}>
      <CardHeader title={t('dash.recent.title')} />
      <div className="dash-recent">
        {recent.map(tr => (
          <button key={tr.id} type="button" className="n-row dash-recent__row" onClick={() => onOpen(tr.id)}>
            <span className="n-mut n-small">{tr.date.slice(5)}</span>
            <b>{tr.asset}</b>
            <span className="n-tag">{tr.direction === 'long' ? 'Long' : 'Short'}</span>
            <span className="n-mut n-small">{t(`dash.recent.${tr.pnl > 0 ? 'win' : tr.pnl < 0 ? 'loss' : 'be'}`)}</span>
            <b className={tr.pnl >= 0 ? 'n-pos' : 'n-neg'} style={{ marginLeft: 'auto' }}>{money(tr.pnl)}</b>
          </button>
        ))}
      </div>
    </Card>
  );
}

function Balance({ trades, balance, pnl, returnText, currencySymbol }: { trades: Trade[]; balance: number; pnl: number; returnText: string; currencySymbol: string }) {
  const { t } = useTranslation();
  const curve = useMemo(() => getEquityCurve(trades), [trades]);
  return (
    <Card span={4} index={12} as="section" aria-label={t('dash.balance.title')} className="dash-col">
      <CardHeader title={t('dash.balance.title')} />
      <p className="n-big" style={{ fontSize: 34, marginTop: 12 }}><CountUp value={balance} format={n => maskMoney(`${currencySymbol}${Math.round(n).toLocaleString('en-US')}`)} index={12} /></p>
      <p className={pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(pnl, currencySymbol)} · {returnText}</p>
      {curve.length >= 2 && <div style={{ marginTop: 'auto', paddingTop: 14 }}><LineChart data={curve.map(p => ({ value: p.cumPnl }))} height={104} showGrid={false} showPeak={false} /></div>}
    </Card>
  );
}

/** Dismissable TRACE IA waitlist teaser (the only indigo on this screen). */
function AiTeaser({ index }: { index: number }) {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(() => localStorage.getItem('dismissed_ai_teaser') === '1' || hasJoinedAiWaitlist());
  const [open, setOpen] = useState(false);
  if (hidden) return null;
  return (
    <>
      <Card span={12} index={index} className="n-banner">
        <span className="n-empty__icon dash-ai" style={{ margin: 0 }} aria-hidden="true"><Icon name="ai" size={24} /></span>
        <div className="n-banner__text">
          <h2 className="n-card-title">{t('dash.ai.title')}</h2>
          <p className="n-mut n-small">{t('dash.ai.text')}</p>
        </div>
        <button type="button" className="n-btn dash-ai-btn" onClick={() => setOpen(true)}>{t('dash.ai.cta')}</button>
        <button type="button" className="n-btn n-btn--ghost" onClick={() => { localStorage.setItem('dismissed_ai_teaser', '1'); setHidden(true); }}>{t('dash.ai.dismiss')}</button>
      </Card>
      <AiWaitlistModal open={open} onClose={() => { setOpen(false); if (hasJoinedAiWaitlist()) setHidden(true); }} />
    </>
  );
}

export default Dashboard;
