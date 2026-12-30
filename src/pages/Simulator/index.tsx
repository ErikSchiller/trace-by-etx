import { useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useUserTrades } from '../../store/tradeStore';
import { PROP_FIRM_PRESETS } from '../../config/propFirmPresets';
import { runMonteCarloSimulation, type MonteCarloResult } from '../../utils/monteCarlo';
import { ProLock } from '../../components/UI/ProLock';
import { Btn, Card, CardHeader, EmptyState, Input, Ring, Select } from '../../components/noche/ui';
import { CountUp, useEntryAnimation } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { maskSize } from '../../store/privacyStore';
import { plain } from '../PropFirms/shared';
import './simulator.css';

const RUNS = 1000;
const usd = (n: number) => plain(Math.abs(n));

export default function Simulator() {
  const { t } = useTranslation();
  const trades = useUserTrades();
  const [winRate, setWinRate] = useState(50);
  const [avgWinnerR, setAvgWinnerR] = useState(1.5);
  const [avgLoserR, setAvgLoserR] = useState(-1);
  const [riskPerTrade, setRiskPerTrade] = useState(100);
  const [tradesPerDay, setTradesPerDay] = useState(3);
  const [usedReal, setUsedReal] = useState(false);

  const [presetKey, setPresetKey] = useState('topstep_50k');
  const preset = PROP_FIRM_PRESETS[presetKey];
  const [profitTarget, setProfitTarget] = useState(preset.profitTarget);
  const [maxDrawdown, setMaxDrawdown] = useState(preset.maxDrawdown);
  const [drawdownType, setDrawdownType] = useState(preset.drawdownType);
  const [dailyLossLimit, setDailyLossLimit] = useState(preset.dailyLossLimit ?? 0);
  const [minDays, setMinDays] = useState(preset.minDays);
  const [consistency, setConsistency] = useState(preset.consistencyRule ?? 0);

  const [running, setRunning] = useState(false);
  /** The rules are kept with the result, so editing them does not move old lines. */
  const [res, setRes] = useState<{ r: MonteCarloResult; target: number; dd: number; id: number } | null>(null);

  const applyPreset = (key: string) => {
    const p = PROP_FIRM_PRESETS[key];
    setPresetKey(key);
    setProfitTarget(p.profitTarget); setMaxDrawdown(p.maxDrawdown);
    setDrawdownType(p.drawdownType); setDailyLossLimit(p.dailyLossLimit ?? 0);
    setMinDays(p.minDays); setConsistency(p.consistencyRule ?? 0);
  };

  const real = useMemo(() => {
    if (trades.length === 0) return null;
    const wins = trades.filter(x => x.pnl > 0), losses = trades.filter(x => x.pnl < 0);
    const avgW = wins.length ? wins.reduce((s, x) => s + x.pnl, 0) / wins.length : 0;
    const avgL = losses.length ? Math.abs(losses.reduce((s, x) => s + x.pnl, 0) / losses.length) : 0;
    const days = new Set(trades.map(x => x.date)).size;
    return { wr: (wins.length / trades.length) * 100, winR: avgL ? avgW / avgL : 1.5, tpd: Math.max(1, Math.round(trades.length / Math.max(1, days))), count: trades.length };
  }, [trades]);
  const useReal = () => {
    if (!real) return;
    setWinRate(Math.round(real.wr)); setAvgWinnerR(Math.round(real.winR * 10) / 10); setAvgLoserR(-1); setTradesPerDay(real.tpd); setUsedReal(true);
  };

  const run = () => {
    setRunning(true);
    // Lets the button repaint before the calculation takes the thread.
    setTimeout(() => {
      const r = runMonteCarloSimulation({
        winRate: winRate / 100, avgWinnerR, avgLoserR, riskPerTrade, tradesPerDay,
        profitTarget, maxDrawdown, drawdownType,
        dailyLossLimit: dailyLossLimit || null, minDays,
        consistencyRule: consistency ? consistency / 100 : null,
        timeLimit: null, simulations: RUNS,
      });
      setRes({ r, target: profitTarget, dd: maxDrawdown, id: Date.now() });
      setRunning(false);
    }, 30);
  };

  const num = (label: string, value: number, set: (n: number) => void, fallback = 0, step?: string) => (
    <div><Input type="number" label={label} step={step} value={value} onChange={e => set(parseFloat(e.target.value) || fallback)} /></div>
  );

  return (
    <ProLock feature={t('sim.lock')} description={t('sim.lockText')}>
      <div className="sim">
        <div className="sim-in">
          <Card as="section" index={1} aria-label={t('sim.stats')}>
            <CardHeader title={t('sim.stats')} />
            <Btn variant="ghost" block className="sim-real" disabled={!real} onClick={useReal}>{t('sim.real')}</Btn>
            {(!real || usedReal) && <p className="n-small n-mut-card" role="status">{real ? t('sim.from', { count: real.count }) : t('sim.noData')}</p>}
            <label className="sim-range"><span className="n-sp"><span className="n-field-label">{t('sim.wr')}</span><b>{winRate}%</b></span>
              <input type="range" min={0} max={100} value={winRate} style={{ ['--p' as string]: `${winRate}%` }} onChange={e => setWinRate(parseInt(e.target.value))} /></label>
            <div className="sim-two">
              {num(t('sim.win'), avgWinnerR, setAvgWinnerR, 0, '0.1')}
              {num(t('sim.loss'), avgLoserR, setAvgLoserR, 0, '0.1')}
              {num(t('sim.risk'), riskPerTrade, setRiskPerTrade)}
              {num(t('sim.perDay'), tradesPerDay, setTradesPerDay, 1)}
            </div>
            <p className="n-small n-mut-card sim-help">{t('sim.rHelp')}</p>
          </Card>
          <Card as="section" index={2} aria-label={t('sim.rules')}>
            <CardHeader title={t('sim.rules')} />
            <div className="sim-firm"><Select label={t('sim.firm')} value={presetKey} onChange={e => applyPreset(e.target.value)}>{Object.entries(PROP_FIRM_PRESETS).map(([k, p]) => <option key={k} value={k}>{maskSize(p.name)}</option>)}</Select></div>
            <div className="sim-two">
              {num(t('sim.target'), profitTarget, setProfitTarget)}
              {num(t('sim.dd'), maxDrawdown, setMaxDrawdown)}
              {num(t('sim.daily'), dailyLossLimit, setDailyLossLimit)}
              {num(t('sim.minDays'), minDays, setMinDays)}
              {num(t('sim.cons'), consistency, setConsistency)}
              <div><Select label={t('sim.ddType')} value={drawdownType} onChange={e => setDrawdownType(e.target.value as 'trailing' | 'static')}><option value="trailing">{t('sim.trailing')}</option><option value="static">{t('sim.static')}</option></Select></div>
            </div>
          </Card>
          <Btn block disabled={running} onClick={run}>{t(running ? 'sim.running' : 'sim.run')}</Btn>
        </div>
        <div className="sim-out" aria-live="polite">
          {res ? <Result key={res.id} {...res} /> : <Card index={3}><EmptyState icon={<Icon name="trend" size={24} />} title={t('sim.emptyT')} text={t('sim.emptyD')} /></Card>}
        </div>
      </div>
    </ProLock>
  );
}

function Result({ r, target, dd }: { r: MonteCarloResult; target: number; dd: number }) {
  const { t } = useTranslation();
  const pct = Math.round(r.passRate * 100);
  const of = (n: number) => t('sim.of', { n: Math.round(n * RUNS) });
  return (
    <>
      <Card className="sim-prob">
        <Ring value={pct} size={112} />
        <div>
          <span className="n-mut-card">{t('sim.prob')}</span>
          <b className={pct < 40 ? 'n-neg' : ''}><CountUp value={pct} format={v => `${Math.round(v)}%`} /></b>
          <p>{t(`sim.v.${pct >= 80 ? 'a' : pct >= 60 ? 'b' : pct >= 40 ? 'c' : 'd'}`)}</p>
        </div>
      </Card>
      <Card className="sim-stats">
        <div><b className="n-pos">{of(r.passRate)}</b><span className="n-mut-card">{t('sim.pass')}</span></div>
        <div><b className="n-neg">{of(r.blowoutRate)}</b><span className="n-mut-card">{t('sim.blow')}</span></div>
        <div><b>{of(r.timeoutRate)}</b><span className="n-mut-card">{t('sim.out')}</span></div>
        <div><b>{Math.round(r.passWithoutBreachRate * 100)}%</b><span className="n-mut-card">{t('sim.clean')}</span></div>
      </Card>
      <Card as="section" aria-label={t('sim.paths')}>
        <CardHeader title={t('sim.paths')} />
        <Paths r={r} target={target} dd={dd} />
        {r.passRate > 0 && (
          <dl className="sim-days">
            {([['med', r.medianDaysToPass], ['p10', r.p10Days], ['p90', r.p90Days]] as const).map(([k, n]) => <div key={k}><dt>{t(`sim.${k}`)}</dt><dd>{t('sim.days', { n })}</dd></div>)}
          </dl>
        )}
      </Card>
    </>
  );
}

function Paths({ r, target, dd }: { r: MonteCarloResult; target: number; dd: number }) {
  const { t } = useTranslation();
  const entry = useEntryAnimation();
  const W = 640, H = 240;
  const all = r.samplePaths.flat();
  const lo = all.reduce((a, b) => Math.min(a, b), Math.min(-dd, 0)), hi = all.reduce((a, b) => Math.max(a, b), Math.max(target, 0));
  const y = (v: number) => H - ((v - lo) / (hi - lo || 1)) * H;
  const path = (c: number[]) => c.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, c.length - 1)) * W).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return (
    <div className="sim-chart">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={t('sim.pathsAria', { t: usd(target), d: usd(dd) })}>
        <line x2={W} y1={y(0)} y2={y(0)} className="sim-zero" />
        <path d={r.samplePaths.map(path).join('')} className="sim-many" />
        <line x2={W} y1={y(target)} y2={y(target)} className="sim-t" />
        <line x2={W} y1={y(-dd)} y2={y(-dd)} className="sim-d" />
        <path d={path(r.medianEquityCurve)} pathLength={1} className="sim-med" data-anim={entry || undefined} />
      </svg>
      <span className="n-pos" style={{ top: `${(y(target) / H) * 100}%` }}>{t('sim.tLine')} {usd(target)}</span>
      <span className="n-neg" style={{ top: `${(y(-dd) / H) * 100}%` }} data-up>{t('sim.dLine')} -{usd(dd)}</span>
    </div>
  );
}
