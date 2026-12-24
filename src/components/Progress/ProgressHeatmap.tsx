import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { monthShort, monthYear, longDay, weekdayName } from '../../i18n/labels';
import { localDateKey, shiftDateKey, parseDateKey } from '../../utils/dates';
import { useRoutineStore, dayRatio } from '../../store/routineStore';
import { useUserTrades } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useInsightPanel } from '../../store/insightPanelStore';
import { fmtMoney } from '../../pages/Dashboard/format';
import { Card, CardHeader, Segmented } from '../noche/ui';

type View = 'year' | 'month' | '30d';
const mondayIndex = (key: string) => (parseDateKey(key).getDay() + 6) % 7;
const level = (r: number) => (r <= 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4);

/** Routine activity, one cell per day. Clicking a day opens its insight. */
export function ProgressHeatmap({ index }: { index?: number }) {
  const { t, i18n } = useTranslation();
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const trades = useUserTrades();
  const sym = useSettingsStore(s => s.currencySymbol);
  const openInsight = useInsightPanel(s => s.open);
  const [view, setView] = useState<View>('year');
  const map = useRef<HTMLDivElement>(null);
  // On a phone the year does not fit: start with today in view.
  useEffect(() => {
    const el = map.current, cell = el?.querySelector<HTMLElement>('[data-today]');
    if (el && cell) el.scrollLeft = cell.offsetLeft - el.offsetLeft - el.clientWidth + 40;
  }, [view]);
  const total = routine?.habits.length ?? 0;
  const today = localDateKey();

  const byDay = useMemo(() => {
    const m = new Map<string, { pnl: number; n: number }>();
    trades.forEach(x => { const e = m.get(x.date) ?? { pnl: 0, n: 0 }; m.set(x.date, { pnl: e.pnl + x.pnl, n: e.n + 1 }); });
    return m;
  }, [trades]);

  const weeks = useMemo(() => {
    const [y, m] = today.split('-').map(Number);
    const start = view === 'year' ? `${y}-01-01` : view === 'month' ? `${today.slice(0, 7)}-01` : shiftDateKey(today, -29);
    const end = view === 'year' ? `${y}-12-31` : view === 'month' ? localDateKey(new Date(y, m, 0)) : today;
    const cols: (string | null)[][] = [];
    for (let k = shiftDateKey(start, -mondayIndex(start)); k <= end; k = shiftDateKey(k, 7)) {
      cols.push(Array.from({ length: 7 }, (_, r) => { const d = shiftDateKey(k, r); return d >= start && d <= end ? d : null; }));
    }
    return cols;
  }, [view, today]);

  const stats = useMemo(() => {
    const dates = Object.keys(completions).filter(k => completions[k]?.length > 0).sort();
    const full = dates.filter(k => dayRatio(routine, completions[k]) >= 1);
    const set = new Set(full);
    let best = 0, run = 0, current = 0;
    full.forEach((k, i) => { run = i && shiftDateKey(full[i - 1], 1) === k ? run + 1 : 1; best = Math.max(best, run); });
    // Today is not lost yet, so an unfinished today does not break the streak.
    for (let k = set.has(today) ? today : shiftDateKey(today, -1); set.has(k); k = shiftDateKey(k, -1)) current += 1;
    const months = new Map<string, number[]>();
    dates.forEach(k => months.set(k.slice(0, 7), [...(months.get(k.slice(0, 7)) ?? []), dayRatio(routine, completions[k]) * 100]));
    const top = [...months].map(([k, v]) => ({ k, pct: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => b.pct - a.pct)[0];
    return { tracked: dates.length, full: full.length, pct: dates.length ? Math.round((full.length / dates.length) * 100) : 0, current, best, top };
  }, [completions, routine, today]);

  const months = weeks.map((w, i) => { const first = w.find(Boolean)!; const prev = i ? weeks[i - 1].find(Boolean)! : ''; return first.slice(0, 7) !== prev.slice(0, 7) ? monthShort(first) : ''; });
  const title = (k: string) => {
    const done = (completions[k] ?? []).filter(id => routine?.habits.some(h => h.id === id)).length, d = byDay.get(k);
    return t(total ? 'pg.cell' : 'pg.noRoutine', { day: longDay(k), d: done, n: total }) + (d ? `, ${t('pg.ops', { count: d.n })}, ${fmtMoney(d.pnl, sym)}` : '');
  };
  const facts: [string, string][] = [
    [t('pg.st.tracked'), String(stats.tracked)], [t('pg.st.full'), `${stats.full} (${stats.pct}%)`], [t('pg.st.cur'), t('pg.days', { count: stats.current })], [t('pg.st.best'), t('pg.days', { count: stats.best })],
    ...(stats.top ? [[t('pg.st.month'), `${monthYear(+stats.top.k.slice(0, 4), +stats.top.k.slice(5) - 1)} (${Math.round(stats.top.pct)}%)`] as [string, string]] : []),
  ];

  return (
    <Card as="section" index={index} aria-label={t('pg.act')}>
      <CardHeader title={t('pg.act')} aside={<Segmented<View> inner aria-label={t('pg.act')} value={view} onChange={setView} options={(['year', 'month', '30d'] as const).map(v => ({ value: v, label: t(`pg.view.${v}`) }))} />} />
      <div ref={map} className="pg-map" data-view={view} style={{ ['--weeks' as string]: weeks.length }} lang={i18n.language}>
        <div className="pg-map__days" aria-hidden="true">{[1, 2, 3, 4, 5, 6, 0].map((d, i) => <span key={d}>{i % 2 ? '' : weekdayName(d, 'short')}</span>)}</div>
        {weeks.map((w, i) => (
          <div key={i} className="pg-map__week">
            <span aria-hidden="true">{months[i]}</span>
            {w.map((k, r) => !k ? <i key={r} /> : k > today ? <i key={r} data-future /> : (
              <button key={r} type="button" title={title(k)} aria-label={title(k)} data-l={level(dayRatio(routine, completions[k]))} data-today={k === today || undefined} onClick={() => openInsight({ type: 'routine_day', value: k })} />
            ))}
          </div>
        ))}
      </div>
      <div className="pg-legend n-mut-card n-small" aria-hidden="true">{t('pg.less')}{[0, 1, 2, 3, 4].map(l => <i key={l} data-l={l} />)}{t('pg.more')}</div>
      <dl className="pg-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </Card>
  );
}
