import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { strategyPath } from '../../hooks/useStrategies';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel, shortDate, weekdayName } from '../../i18n/labels';
import { withDetails, type Trade } from '../../store/tradeStore';
import { Ring, Segmented } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { Columns, Facts, Panel, Rows, Tip } from './charts';
import { bySetup, pct, ratio, rOf, SESSIONS, signedR, statsFor, tone, useMoney, useSelection, weekdayOf, type GroupStats } from './shared';
import type { ReportProps } from './Overview';

export function Tecnico({ trades }: ReportProps) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const setups = useMemo(() => bySetup(trades), [trades]);
  const sessions = SESSIONS.map(id => ({ id, ...statsFor(trades.filter(x => x.session === id)) }));
  return (
    <div className="n-grid">
      <Panel title={t('rep.setups')} span={6} index={1}><SetupRows rows={setups} /></Panel>
      <Panel title={t('rep.sessions')} span={6} index={2}>
        <Columns label={t('rep.sessions')} height={130} data={sessions.map(s => ({ id: s.id, label: sessionLabel(t, s.id), value: s.pnl, text: s.n ? money(s.pnl) : '', ctx: { type: 'session', value: s.id } }))} />
      </Panel>
      <SetupTable rows={setups} />
      <Panel title={t('rep.sessionsDetail')} index={4}>
        <div className="rep-sess">
          {sessions.map(s => (
            <div key={s.id} className="n-inner">
              <h3 className="n-card-title">{sessionLabel(t, s.id)}</h3>
              {s.n ? <Facts items={[{ k: t('rep.pnl'), v: money(s.pnl), tone: tone(s.pnl) }, { k: t('rep.n'), v: s.n }, { k: t('rep.wr'), v: pct(s.wr) }, { k: t('rep.pf'), v: ratio(s.pf) }, { k: t('rep.avgR'), v: `${signedR(s.exp)}R`, tone: tone(s.exp) }]} /> : <p className="n-mut-card n-small">{t('rep.noOps')}</p>}
            </div>
          ))}
        </div>
      </Panel>
      <Timing trades={trades} />
      <Execution trades={trades} />
      <PlannedReal trades={trades} />
    </div>
  );
}

type SetupRow = GroupStats & { setup: string };

export function SetupRows({ rows }: { rows: SetupRow[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  return <Rows label={t('rep.setups')} data={rows.map(r => ({ id: r.setup || '-', label: r.setup || t('rep.noSetup'), meta: `${t('rep.nOps', { count: r.n })}, ${pct(r.wr)}`, value: r.pnl, text: money(r.pnl), to: r.setup.trim() ? strategyPath(r.setup) : undefined, ctx: { type: 'setup', value: r.setup } }))} />;
}

const SORTS = ['n', 'wr', 'pf', 'pnl', 'exp'] as const;
function SetupTable({ rows }: { rows: SetupRow[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const { isOn, select } = useSelection();
  const [sort, setSort] = useState<(typeof SORTS)[number]>('pnl');
  const num = (n: number) => (n === Infinity ? Number.MAX_VALUE : n);
  const sorted = [...rows].sort((a, b) => num(b[sort]) - num(a[sort]));
  const cols = ['setup', 'n', 'wr', 'pf', 'aw', 'al', 'pnl', 'exp', 'best', 'worst'] as const;
  return (
    <Panel title={t('rep.setupTable')} index={3} className="rep-setups">
      <div className="n-scroll">
        <table className="n-table">
          <thead><tr>{cols.map(c => {
            const s = SORTS.find(x => x === c);
            return <th key={c} scope="col" aria-sort={s === sort ? 'descending' : undefined}>{s ? <button type="button" title={t('rep.sortBy', { v: t(`rep.c.${c}`) })} onClick={() => setSort(s)}>{t(`rep.c.${c}`)}</button> : t(`rep.c.${c}`)}</th>;
          })}</tr></thead>
          <tbody>
            {sorted.map(r => {
              const ctx = { type: 'setup' as const, value: r.setup };
              return (
                <tr key={r.setup} data-pick data-on={isOn(ctx) || undefined} onClick={() => select(ctx)}>
                  <th scope="row">{r.setup.trim() ? <Link className="rep-setups__to" to={strategyPath(r.setup)} onClick={e => e.stopPropagation()}>{r.setup}</Link> : t('rep.noSetup')}</th>
                  <td><button type="button" className="rep-setups__n" aria-pressed={isOn(ctx)} aria-label={`${r.setup || t('rep.noSetup')}: ${t('rep.nOps', { count: r.n })}`}>{r.n}</button></td><td>{pct(r.wr)}</td><td>{ratio(r.pf)}</td><td>{r.aw ? money(r.aw) : '—'}</td><td>{r.al ? money(r.al) : '—'}</td>
                  <td className={tone(r.pnl)}><b>{money(r.pnl)}</b></td><td className={tone(r.exp)}>{signedR(r.exp)}</td><td>{money(r.best)}</td><td>{money(r.worst)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ── When ── */
type HMetric = 'expectancy' | 'pnl' | 'winrate' | 'volume';
interface Cell { sum: number; n: number; wins: number; r: number }

function Timing({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const { isOn, select } = useSelection();
  const [metric, setMetric] = useState<HMetric>('expectancy');

  // Every hour with trades, and at least 9 to 16 so the map keeps its shape.
  const { hours, days, grid } = useMemo(() => {
    const at = (x: Trade) => parseInt(x.time.slice(0, 2), 10) || 0;
    const lo = Math.min(9, ...trades.map(at)), hi = Math.max(16, ...trades.map(at));
    const hrs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const cells = Array.from({ length: 7 }, () => hrs.map((): Cell => ({ sum: 0, n: 0, wins: 0, r: 0 })));
    for (const x of trades) { const c = cells[weekdayOf(x)][at(x) - lo]; c.sum += x.pnl; c.n++; if (x.pnl > 0) c.wins++; c.r += rOf(x); }
    return { hours: hrs, days: [1, 2, 3, 4, 5, 6, 0].filter(d => (d > 0 && d < 6) || cells[d].some(c => c.n)), grid: cells };
  }, [trades]);

  const val = (c: Cell) => (metric === 'expectancy' ? c.r / c.n : metric === 'pnl' ? c.sum : metric === 'winrate' ? (c.wins / c.n) * 100 : c.n);
  const max = Math.max(...grid.flat().filter(c => c.n).map(c => Math.abs(val(c))), 1);
  const shade = (c: Cell) => {
    if (!c.n) return undefined;
    const x = metric === 'winrate' ? (val(c) - 50) / 50 : val(c) / max;
    return `color-mix(in srgb, var(--${x >= 0 ? 'blue' : 'red'}) ${Math.round(16 + Math.min(1, Math.abs(x)) * 36)}%, transparent)`;
  };
  const text = (c: Cell) => (metric === 'pnl' ? money(c.sum) : metric === 'winrate' ? pct(val(c)) : metric === 'volume' ? String(c.n) : `${signedR(val(c))}R`);

  const byHour = hours.map((h, i) => { const col = grid.map(r => r[i]); const n = col.reduce((s, c) => s + c.n, 0); return { h, n, exp: n ? col.reduce((s, c) => s + c.r, 0) / n : 0 }; });
  const ranked = byHour.filter(h => h.n).sort((a, b) => b.exp - a.exp);
  const marked = new Set([...ranked.slice(0, 3).filter(h => h.exp > 0), ...ranked.slice(-3).filter(h => h.exp < 0)].map(h => h.h));

  return (
    <>
      <Panel title={t('rep.heat')} index={5} aside={<Segmented<HMetric> inner aria-label={t('rep.heatBy')} value={metric} onChange={setMetric} options={(['expectancy', 'pnl', 'winrate', 'volume'] as const).map(m => ({ value: m, label: t(`rep.h.${m}`) }))} />}>
        <div className="n-scroll">
          <div className="rep-heat" style={{ gridTemplateColumns: `44px repeat(${hours.length}, minmax(52px, 1fr))` }}>
            <span />{hours.map(h => <span key={h}>{h}h</span>)}
            {days.map(d => (
              <Fragment key={d}>
                <span>{weekdayName(d, 'short')}</span>
                {grid[d].map((c, i) => {
                  const ctx = { type: 'hourslot' as const, value: `${d}-${hours[i]}` };
                  return c.n ? <button key={i} type="button" style={{ background: shade(c) }} aria-pressed={isOn(ctx)} aria-label={`${weekdayName(d)} ${hours[i]}:00. ${t('rep.nOps', { count: c.n })}, ${money(c.sum)}`} title={`${t('rep.nOps', { count: c.n })}, ${money(c.sum)}`} onClick={() => select(ctx)}>{text(c)}</button> : <i key={i} />;
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </Panel>
      <Panel title={t('rep.byHour')} sub={t('rep.byHourSub')} index={6}>
        <Columns label={t('rep.byHour')} height={110} data={byHour.map(h => ({ id: String(h.h), label: `${h.h}h`, meta: `${h.h}:00`, value: h.exp, text: h.n ? `${signedR(h.exp)}R` : '', tone: marked.has(h.h) ? undefined : 'mut', ctx: { type: 'hour', value: h.h } }))} />
      </Panel>
    </>
  );
}

/* ── How ── */
function Execution({ trades: all }: { trades: Trade[] }) {
  const trades = withDetails(all), total = trades.length || 1;
  const { t } = useTranslation();
  const { money } = useMoney();
  const avg = (l: Trade[]) => (l.length ? l.reduce((s, x) => s + x.pnl, 0) / l.length : 0);
  const on = trades.filter(x => x.isPlanBased), off = trades.filter(x => !x.isPlanBased);
  const better = off.length && on.length && avg(off) !== 0 ? ((avg(on) - avg(off)) / Math.abs(avg(off))) * 100 : null;
  const exits = (['tp_hit', 'sl_hit', 'manual'] as const).map(id => { const l = trades.filter(x => x.exitType === id); return { id, n: l.length, avg: avg(l) }; });
  return (
    <>
      <Panel title={t('rep.plan')} span={6} index={7}>
        <div className="rep-ring"><Ring value={(on.length / total) * 100} size={76} /><b className="n-big">{trades.length ? pct((on.length / total) * 100) : '—'}</b></div>
        <Facts items={[{ k: t('rep.planOn'), v: on.length ? money(avg(on)) : '—', tone: on.length ? tone(avg(on)) : undefined }, { k: t('rep.planOff'), v: off.length ? money(avg(off)) : '—', tone: off.length ? tone(avg(off)) : undefined }]} />
        {better !== null && <Tip>{t(better >= 0 ? 'rep.planBetter' : 'rep.planWorse', { n: Math.abs(better).toFixed(0) })}</Tip>}
      </Panel>
      <Panel title={t('rep.exits')} span={6} index={8}>
        <Columns label={t('rep.exits')} height={90} data={exits.map(e => ({ id: e.id, label: t(`lbl.exit.${e.id}`), value: e.n, text: String(e.n), tone: e.id === 'sl_hit' ? 'neg' : e.id === 'manual' ? 'mut' : 'pos', ctx: { type: 'exit', value: e.id } }))} />
        <Tip>{t('rep.exitAvg', { tp: money(exits[0].avg), sl: money(exits[1].avg), man: money(exits[2].avg), p: ((exits[2].n / total) * 100).toFixed(0) })}</Tip>
      </Panel>
    </>
  );
}

function PlannedReal({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const { isOn, select } = useSelection();
  const pts = trades.filter(x => x.plannedRR > 0);
  if (pts.length < 3) return null;
  const maxR = Math.min(12, Math.max(4, ...pts.map(x => Math.max(x.plannedRR, Math.abs(x.realRR || 0)))));
  const cap = (n: number) => Math.max(-maxR, Math.min(maxR, n));
  const W = 700, H = 280, P = 30;
  const x = (v: number) => P + (cap(v) / maxR) * (W - P * 2), y = (v: number) => H / 2 - (cap(v) / maxR) * (H / 2 - 16);
  const got = pts.reduce((s, p) => s + (p.realRR || 0) / p.plannedRR, 0) / pts.length, planned = pts.reduce((s, p) => s + p.plannedRR, 0) / pts.length;
  return (
    <Panel title={t('rep.rr')} index={9}>
      <svg className="rep-scatter" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('rep.rrAria', { n: pts.length })}>
        <line x1={P} y1={y(0)} x2={W - P} y2={y(0)} /><line x1={P} y1={12} x2={P} y2={H - 12} />
        <line x1={P} y1={y(0)} x2={x(maxR)} y2={y(maxR)} strokeDasharray="5 5" />
        {pts.map(p => {
          const ctx = { type: 'trade' as const, value: p.id };
          return <circle key={p.id} cx={x(p.plannedRR)} cy={y(p.realRR || 0)} r={isOn(ctx) ? 9 : 5.5} data-tone={p.pnl >= 0 ? 'pos' : 'neg'} data-on={isOn(ctx) || undefined} onClick={() => select(ctx)}><title>{`${p.asset}, ${shortDate(p.date)}: ${money(p.pnl)}`}</title></circle>;
        })}
        <text x={W - P} y={y(0) - 8} textAnchor="end">{t('rep.rrX')}</text><text x={P + 8} y={20}>{t('rep.rrY')}</text>
      </svg>
      <Tip><Icon name="goal" /> {t('rep.rrText', { n: (got * 100).toFixed(0), v: planned.toFixed(1) })}</Tip>
    </Panel>
  );
}
