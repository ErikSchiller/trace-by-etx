import { createContext, useContext } from 'react';
import { getProfitFactor, withDetails, type Trade } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { InsightContext } from '../../utils/insightEngine';
import { fmtMoney } from '../Dashboard/format';

export const SESSIONS = ['london', 'new_york', 'asia', 'premarket'] as const;

/** Signed and plain money in the user's currency. */
export function useMoney() {
  const sym = useSettingsStore(s => s.currencySymbol);
  return { sym, money: (n: number) => fmtMoney(n, sym), plain: (n: number) => fmtMoney(Math.abs(n), sym).slice(1) };
}
export const pct = (n: number) => `${Math.round(n)}%`;
export const ratio = (n: number) => (isFinite(n) ? n.toFixed(2) : '∞');
export const signedR = (n: number, d = 1) => `${n >= 0 ? '+' : ''}${n.toFixed(d)}`;
export const tone = (n: number) => (n >= 0 ? 'n-pos' : 'n-neg');

/** The element selected in the charts; the insight panel shows what is behind it. */
export const Selection = createContext<{ sel: InsightContext | null; select: (c: InsightContext) => void }>({ sel: null, select: () => {} });
export const useSelection = () => {
  const { sel, select } = useContext(Selection);
  return { select, isOn: (c?: InsightContext) => !!c && !!sel && sel.type === c.type && String(sel.value) === String(c.value) };
};

export function rOf(t: Trade) { return t.realRR || (t.pnl > 0 ? 1 : t.pnl < 0 ? -1 : 0); }
export function expectancyR(list: Trade[]) { return list.length ? list.reduce((s, t) => s + rOf(t), 0) / list.length : 0; }
export const weekdayOf = (t: Trade) => new Date(`${t.date}T00:00:00`).getDay();
export const oldestFirst = (list: Trade[]) => [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

export interface GroupStats {
  n: number; pnl: number; wr: number; pf: number; aw: number; al: number;
  best: number; worst: number; exp: number;
}
export function statsFor(list: Trade[]): GroupStats {
  const wins = list.filter(t => t.pnl > 0);
  const losses = list.filter(t => t.pnl < 0);
  return {
    n: list.length,
    pnl: list.reduce((s, t) => s + t.pnl, 0),
    wr: list.length ? (wins.length / list.length) * 100 : 0,
    pf: getProfitFactor(list),
    aw: wins.length ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0,
    al: losses.length ? losses.reduce((s, t) => s + t.pnl, 0) / losses.length : 0,
    best: list.length ? Math.max(...list.map(t => t.pnl)) : 0,
    worst: list.length ? Math.min(...list.map(t => t.pnl)) : 0,
    exp: expectancyR(list),
  };
}

export function groupBy<K extends string | number>(trades: Trade[], key: (t: Trade) => K) {
  const map = new Map<K, Trade[]>();
  for (const t of trades) { const k = key(t); if (!map.has(k)) map.set(k, []); map.get(k)!.push(t); }
  return map;
}
export const bySetup = (trades: Trade[]) => [...groupBy(withDetails(trades), t => t.setup || '')].map(([setup, list]) => ({ setup, ...statsFor(list) })).sort((a, b) => b.pnl - a.pnl);

/** PnL per weekday, Monday first; weekend days only show up when traded. */
export function byWeekday(trades: Trade[]) {
  const g = groupBy(trades, weekdayOf);
  return [1, 2, 3, 4, 5, 6, 0].filter(d => (d > 0 && d < 6) || g.has(d)).map(d => ({ day: d, ...statsFor(g.get(d) ?? []) }));
}
/** PnL per month, oldest first. */
export const byMonth = (trades: Trade[]) => [...groupBy(trades, t => t.date.slice(0, 7))].map(([m, l]) => ({ month: m, pnl: l.reduce((s, t) => s + t.pnl, 0) })).sort((a, b) => a.month.localeCompare(b.month));

export const R_BUCKETS = [-3, -2, -1, 0, 1, 2, 3];
/** Trades per R bucket, rounded the same way as the insight panel does. */
export function rCounts(trades: Trade[]) {
  const c = new Array(7).fill(0);
  for (const t of trades) c[Math.round(Math.max(-3, Math.min(3, rOf(t)))) + 3]++;
  return c as number[];
}
/** Cumulative PnL after each trade. */
export function equityPoints(trades: Trade[]): { value: number }[] {
  let cum = 0;
  return oldestFirst(trades).map(t => { cum += t.pnl; return { value: cum }; });
}
