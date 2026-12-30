import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { decimal1, errorLabel, shortDate } from '../../i18n/labels';
import { withDetails, type Trade } from '../../store/tradeStore';
import { useRoutineStore, dayRatio } from '../../store/routineStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Columns, Facts, Panel, Rows, Tip } from './charts';
import { groupBy, oldestFirst, pct, statsFor, tone, useMoney, useSelection } from './shared';
import type { ReportProps } from './Overview';

/** Mistakes with their cost, most expensive first. */
export function errorRows(trades: Trade[]) {
  const map = new Map<string, Trade[]>();
  for (const x of withDetails(trades)) for (const tag of x.errorTags || []) map.set(tag, [...(map.get(tag) ?? []), x]);
  return [...map].map(([tag, list]) => {
    const s = statsFor(list);
    return { tag, n: s.n, wr: s.wr, pnl: s.pnl, cost: list.filter(x => x.pnl < 0).reduce((sum, x) => sum + x.pnl, 0) };
  }).sort((a, b) => a.cost - b.cost);
}

export function Psicologico({ trades }: ReportProps) {
  return <div className="n-grid"><Emotions trades={trades} /><Errors trades={trades} /><Discipline trades={trades} /><Behavior trades={trades} /><Tilt trades={trades} /></div>;
}

function Emotions({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const full = withDetails(trades);
  const data = [1, 2, 3, 4, 5].map(e => ({ e, name: t(`lbl.mood.${e}`), ...statsFor(full.filter(x => x.emotionalState === e)) }));
  const used = data.filter(d => d.n).sort((a, b) => b.wr - a.wr);
  const best = used[0], worst = used[used.length - 1];
  return (
    <Panel title={t('rep.emotions')} index={1}>
      <Columns label={t('rep.emotions')} data={data.map(d => ({ id: String(d.e), label: d.name, meta: d.n ? `${d.name}, ${t('rep.nOps', { count: d.n })}, ${pct(d.wr)}` : d.name, value: d.pnl, text: d.n ? money(d.pnl) : '', ctx: { type: 'emotional', value: d.e } }))} />
      {best && worst && best.e !== worst.e && <Tip>{t('rep.emotionText', { a: best.wr.toFixed(0), b: best.name.toLowerCase(), c: worst.wr.toFixed(0), d: worst.name.toLowerCase() })}</Tip>}
    </Panel>
  );
}

function Errors({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const { isOn, select } = useSelection();
  const rows = useMemo(() => errorRows(trades), [trades]);
  if (!rows.length) return <Panel title={t('rep.errors')} index={2}><p className="n-mut">{t('rep.noErrors')}</p></Panel>;
  return (
    <Panel title={t('rep.errors')} index={2}>
      <Rows label={t('rep.errors')} data={[...rows].sort((a, b) => b.n - a.n).map(r => ({ id: r.tag, label: errorLabel(t, r.tag), value: r.n, text: t('rep.nOps', { count: r.n }), tone: 'neg', ctx: { type: 'errortag', value: r.tag } }))} />
      <div className="n-scroll">
        <table className="n-table">
          <thead><tr>{(['tag', 'n', 'wr', 'pnl', 'cost'] as const).map(c => <th key={c} scope="col">{t(`rep.errCol.${c}`)}</th>)}</tr></thead>
          <tbody>{rows.map(r => {
            const ctx = { type: 'errortag' as const, value: r.tag };
            return <tr key={r.tag} data-pick data-on={isOn(ctx) || undefined} onClick={() => select(ctx)}><th scope="row"><button type="button" aria-pressed={isOn(ctx)}>{errorLabel(t, r.tag)}</button></th><td>{r.n}</td><td>{pct(r.wr)}</td><td className={tone(r.pnl)}>{money(r.pnl)}</td><td className={r.cost ? 'n-neg' : ''}><b>{r.cost ? money(r.cost) : '—'}</b></td></tr>;
          })}</tbody>
        </table>
      </div>
      {rows[0].cost < 0 && <Tip>{t('rep.worstError', { v: errorLabel(t, rows[0].tag), m: money(rows[0].cost).slice(1), n: t('rep.nOps', { count: rows[0].n }) })}</Tip>}
    </Panel>
  );
}

function Discipline({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const s = useMemo(() => {
    const byDay = [...groupBy(trades, x => x.date)].map(([d, l]) => [d, l.length] as const).sort((a, b) => a[0].localeCompare(b[0]));
    const losers = withDetails(trades).filter(x => x.pnl < 0);
    const hour = (x: Trade) => parseInt(x.time.slice(0, 2), 10);
    // usual hours = the most frequent hour, one before and one after
    const modal = [...groupBy(trades, hour)].sort((a, b) => b[1].length - a[1].length)[0]?.[0] ?? 0;
    const avg = byDay.length ? trades.length / byDay.length : 0;
    const share = (n: number, of: number, none = 100) => (of ? (n / of) * 100 : none);
    return {
      byDay, avg,
      checklist: routine ? byDay.filter(([d]) => dayRatio(routine, completions[d]) >= 1).length : null,
      sl: share(losers.filter(x => x.exitType === 'sl_hit').length, losers.length),
      hours: share(trades.filter(x => Math.abs(hour(x) - modal) <= 1).length, trades.length, 0),
      over: share(byDay.filter(([, n]) => n <= avg * 2).length, byDay.length),
    };
  }, [trades, routine, completions]);
  const stat = (k: string, v: string, ok: boolean | null) => ({ k, v, tone: ok === null ? undefined : ok ? 'n-pos' : 'n-neg' });
  return (
    <>
      <Panel title={t('rep.rules')} span={5} index={3}>
        <Facts items={[
          stat(t('rep.dChecklist'), s.checklist === null ? '—' : `${s.checklist}/${s.byDay.length}`, s.checklist === null ? null : s.checklist / Math.max(1, s.byDay.length) >= 0.6),
          stat(t('rep.dSl'), pct(s.sl), s.sl >= 70), stat(t('rep.dHours'), pct(s.hours), s.hours >= 60), stat(t('rep.dOver'), pct(s.over), s.over >= 70),
        ]} />
      </Panel>
      <Panel title={t('rep.perDay')} sub={t('rep.perDayText', { v: decimal1(s.avg) })} span={7} index={4}>
        <Columns label={t('rep.perDay')} height={110} dense data={s.byDay.slice(-60).map(([d, n]) => ({ id: d, label: '', meta: shortDate(d), value: n, text: t('rep.nOps', { count: n }), tone: n > s.avg * 2 ? 'neg' : 'pos', ctx: { type: 'date', value: d } }))} />
      </Panel>
    </>
  );
}

interface After { sizeUp: number; gap: number | null; wr: number }
function Behavior({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const p = useMemo(() => {
    const sorted = oldestFirst(trades);
    const mins = (x: string) => { const [h, m] = x.split(':').map(Number); return h * 60 + (m || 0); };
    const after = (test: (x: Trade) => boolean): After | null => {
      const pairs = sorted.slice(0, -1).map((cur, i) => ({ cur, next: sorted[i + 1] })).filter(x => test(x.cur));
      if (!pairs.length) return null;
      const gaps = pairs.filter(x => x.next.date === x.cur.date).map(x => mins(x.next.time) - mins(x.cur.time)).filter(g => g >= 0);
      const share = (f: (x: typeof pairs[number]) => boolean, of = pairs) => (of.length ? (of.filter(f).length / of.length) * 100 : 0);
      const sized = pairs.filter(x => !x.next.needsDetails && !x.cur.needsDetails);
      return { sizeUp: share(x => x.next.positionSize > x.cur.positionSize, sized), gap: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null, wr: share(x => x.next.pnl > 0) };
    };
    const days = [...groupBy(trades, x => x.date)].sort((a, b) => a[0].localeCompare(b[0])).map(([, l]) => statsFor(l));
    const best = days.reduce((b, d, i) => (b < 0 || d.pnl > days[b].pnl ? i : b), -1);
    return { win: after(x => x.pnl > 0), loss: after(x => x.pnl < 0), next: days[best + 1] ?? null, avg: days.length ? trades.length / days.length : 0 };
  }, [trades]);
  const none = <p className="n-mut">{t('rep.noData')}</p>;
  const facts = (a: After) => <Facts items={[{ k: t('rep.sizeUp'), v: pct(a.sizeUp) }, { k: t('rep.wait'), v: a.gap === null ? '—' : t('rep.min', { n: Math.round(a.gap) }) }, { k: t('rep.nextWr'), v: pct(a.wr), tone: a.wr >= 50 ? 'n-pos' : 'n-neg' }]} />;
  return (
    <>
      <Panel title={t('rep.postWin')} span={4} index={5}>{p.win ? <>{facts(p.win)}{p.win.wr < 45 && <Tip>{t('rep.over')}</Tip>}</> : none}</Panel>
      <Panel title={t('rep.postLoss')} span={4} index={6}>{p.loss ? <>{facts(p.loss)}{p.loss.gap !== null && p.loss.gap < 5 && <Tip>{t('rep.revenge')}</Tip>}</> : none}</Panel>
      <Panel title={t('rep.postBest')} span={4} index={7}>
        {p.next ? <><Facts items={[{ k: t('rep.n'), v: t('rep.opsAvg', { n: p.next.n, v: decimal1(p.avg) }) }, { k: t('rep.wr'), v: pct(p.next.wr) }, { k: t('rep.result'), v: money(p.next.pnl), tone: tone(p.next.pnl) }]} /><Tip>{t(p.next.pnl >= 0 ? 'rep.holds' : 'rep.gives')}</Tip></> : none}
      </Panel>
    </>
  );
}

function Tilt({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const { money } = useMoney();
  const navigate = useNavigate();
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const flagged = useMemo(() => {
    const byDay = groupBy(trades, x => x.date);
    const avg = byDay.size ? trades.length / byDay.size : 0;
    return [...byDay].map(([date, list]) => {
      const pnl = list.reduce((s, x) => s + x.pnl, 0);
      const tags = [...new Set(withDetails(list).flatMap(x => x.errorTags || []))];
      const over = list.length > avg * 3 && list.length >= 3 && tags.length >= 2;
      return { date, n: list.length, pnl, tags, hit: over || (pnl <= -dailyLossLimit && list.length >= 2) };
    }).filter(d => d.hit).sort((a, b) => b.date.localeCompare(a.date));
  }, [trades, dailyLossLimit]);
  return (
    <Panel title={t('rep.tilt')} index={8}>
      {!flagged.length ? <p className="n-mut">{t('rep.noTilt')}</p> : flagged.map(f => (
        <div key={f.date} className="n-row rep-tilt">
          <b>{shortDate(f.date)}</b><span className="n-mut n-small">{[t('rep.nOps', { count: f.n }), ...f.tags.map(x => errorLabel(t, x))].join(', ')}</span>
          <b className={tone(f.pnl)}>{money(f.pnl)}</b><button type="button" className="n-link" onClick={() => navigate(`/journal?date=${f.date}`)}>{t('rep.seeDay')}</button>
        </div>
      ))}
    </Panel>
  );
}
