import type { TFunction } from 'i18next';
import i18n from '../i18n/i18n';
import { errorLabel, sessionLabel, weekdayName } from '../i18n/labels';
import { maskMoney } from '../store/privacyStore';
import { fmtMoney } from '../pages/Dashboard/format';
import { useTradeStore, withDetails, type Trade } from '../store/tradeStore';
import { type PropFirmAccount, getActiveAccounts, computeAccountStatus, effectivePhaseId, getTotalInvested, getNetPnL } from '../store/propFirmStore';

export type InsightSeverity = 'warning' | 'positive' | 'info';
export type InsightTab = 'tecnico' | 'psicologico' | 'propfirms' | 'overview';

export interface Insight {
  id: string;
  category: string;
  severity: InsightSeverity;
  title: string;
  description: string;
  impact: number;          // 0-100
  actionLabel?: string;
  actionTab?: InsightTab;   // switch to this Reportes tab
  actionHref?: string;      // or navigate to a route
}

type Money = (n: number) => string;
const day = (d: number) => (i18n.language === 'en' ? weekdayName(d) : weekdayName(d).toLowerCase());
const span = (h: number) => `${String(h).padStart(2, '0')}:00-${String((h + 1) % 24).padStart(2, '0')}:00`;
function rOf(t: Trade) { return t.realRR || (t.pnl > 0 ? 1 : t.pnl < 0 ? -1 : 0); }
function expectancy(list: Trade[]) { return list.length ? list.reduce((s, t) => s + rOf(t), 0) / list.length : 0; }
function winRate(list: Trade[]) { return list.length ? (list.filter(t => t.pnl > 0).length / list.length) * 100 : 0; }
function net(list: Trade[]) { return list.reduce((s, t) => s + t.pnl, 0); }

/* ============ Rule sets ============ */

function winRateInsights(t: TFunction, trades: Trade[]): Insight[] {
  if (trades.length < 10) return [];
  const out: Insight[] = [];
  const avgWr = winRate(trades);
  for (let d = 0; d < 7; d++) {
    const list = trades.filter(t => new Date(`${t.date}T00:00:00`).getDay() === d);
    if (list.length < 5) continue;
    const wr = winRate(list);
    if (wr >= avgWr + 15) {
      out.push({ id: `wr-good-${d}`, category: 'win_rate', severity: 'positive',
        title: t('ins.a.wdGood', { d: day(d) }), description: t('ins.a.wdGoodText', { n: wr.toFixed(0), avg: avgWr.toFixed(0) }),
        impact: 50 + Math.min(30, wr - avgWr), actionLabel: t('ins.a.go.byDay'), actionTab: 'tecnico' });
    } else if (wr <= avgWr - 15) {
      out.push({ id: `wr-bad-${d}`, category: 'win_rate', severity: 'warning',
        title: t('ins.a.wdBad', { d: day(d) }), description: t('ins.a.wdBadText', { n: wr.toFixed(0), avg: avgWr.toFixed(0) }),
        impact: 55 + Math.min(30, avgWr - wr), actionLabel: t('ins.a.go.byDay'), actionTab: 'tecnico' });
    }
  }
  return out;
}

function sessionInsights(t: TFunction, trades: Trade[]): Insight[] {
  const sessions = ['london', 'new_york', 'asia', 'premarket'];
  const rows = sessions.map(s => ({ s, list: trades.filter(t => t.session === s) })).filter(r => r.list.length >= 5);
  if (rows.length < 2) return [];
  const withExp = rows.map(r => ({ s: r.s, exp: expectancy(r.list), n: r.list.length })).sort((a, b) => b.exp - a.exp);
  const best = withExp[0], worst = withExp[withExp.length - 1];
  if (best.exp > 0 && worst.exp !== 0 && best.exp > 2 * Math.abs(worst.exp)) {
    return [{ id: 'session-best', category: 'session', severity: 'positive',
      title: t('ins.a.session', { v: sessionLabel(t, best.s) }), description: t('ins.a.sessionText', { a: best.exp.toFixed(1), b: worst.exp.toFixed(1), w: sessionLabel(t, worst.s) }),
      impact: 60, actionLabel: t('ins.a.go.sessions'), actionTab: 'tecnico' }];
  }
  return [];
}

function setupInsights(t: TFunction, trades: Trade[], money: Money): Insight[] {
  const out: Insight[] = [];
  const setups = new Map<string, Trade[]>();
  for (const x of withDetails(trades)) { const k = x.setup || t('rep.noSetup'); if (!setups.has(k)) setups.set(k, []); setups.get(k)!.push(x); }
  for (const [setup, list] of setups) {
    if (list.length < 10) continue;
    const wr = winRate(list); const p = net(list);
    if (wr >= 70) out.push({ id: `setup-king-${setup}`, category: 'setup', severity: 'positive',
      title: t('ins.a.king', { v: setup }), description: t('ins.a.kingText', { n: wr.toFixed(0), c: list.length }),
      impact: 65, actionLabel: t('ins.a.go.setups'), actionTab: 'tecnico' });
    if (p < 0) out.push({ id: `setup-bad-${setup}`, category: 'setup', severity: 'warning',
      title: t('ins.a.bad', { v: setup }), description: t('ins.a.badText', { m: money(p), c: list.length }),
      impact: 70, actionLabel: t('ins.a.go.setups'), actionTab: 'tecnico' });
  }
  return out;
}

function timingInsights(t: TFunction, trades: Trade[], money: Money): Insight[] {
  if (trades.length < 10) return [];
  const out: Insight[] = [];
  const byHour = new Map<number, Trade[]>();
  for (const t of trades) { const h = parseInt(t.time.slice(0, 2), 10); if (isNaN(h)) continue; if (!byHour.has(h)) byHour.set(h, []); byHour.get(h)!.push(t); }
  const avgExp = expectancy(trades);
  for (const [h, list] of byHour) {
    if (list.length < 5) continue;
    const exp = expectancy(list);
    if (avgExp > 0 && exp > 2 * avgExp) {
      out.push({ id: `time-good-${h}`, category: 'timing', severity: 'positive',
        title: t('ins.a.hourGood', { h: span(h) }), description: t('ins.a.hourGoodText', { a: exp.toFixed(1), b: avgExp.toFixed(1) }),
        impact: 55, actionLabel: t('ins.a.go.hours'), actionTab: 'tecnico' });
    }
    const p = net(list);
    if (p < 0 && list.length >= 5) {
      out.push({ id: `time-bad-${h}`, category: 'timing', severity: 'warning',
        title: t('ins.a.hourBad', { h: span(h) }), description: t('ins.a.hourBadText', { m: money(p), c: list.length }),
        impact: 62, actionLabel: t('ins.a.go.hours'), actionTab: 'tecnico' });
    }
  }
  return out;
}

function consistencyInsights(t: TFunction, trades: Trade[]): Insight[] {
  const total = net(trades);
  if (total <= 0) return [];
  const byDay = new Map<string, number>();
  for (const t of trades) byDay.set(t.date, (byDay.get(t.date) || 0) + t.pnl);
  let bestDay = 0;
  for (const v of byDay.values()) if (v > bestDay) bestDay = v;
  const pct = (bestDay / total) * 100;
  if (pct > 40) return [{ id: 'consistency', category: 'consistency', severity: 'warning',
    title: t('ins.a.cons', { n: pct.toFixed(0) }), description: t('ins.a.consText'),
    impact: 58, actionTab: 'overview' }];
  return [];
}

function streakInsights(t: TFunction, trades: Trade[]): Insight[] {
  const sorted = [...trades].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const out: Insight[] = [];
  // trailing losing streak
  let losing = 0;
  for (let i = sorted.length - 1; i >= 0; i--) { if (sorted[i].pnl < 0) losing++; else break; }
  if (losing >= 3) out.push({ id: 'streak-loss', category: 'streak', severity: 'warning',
    title: t('ins.a.losing', { n: losing }), description: t('ins.a.losingText'), impact: 75 });
  // profitable-day streak
  const byDay = new Map<string, number>();
  for (const t of trades) byDay.set(t.date, (byDay.get(t.date) || 0) + t.pnl);
  const days = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  let dayStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) { if (days[i][1] > 0) dayStreak++; else break; }
  if (dayStreak > 3) out.push({ id: 'streak-profit', category: 'streak', severity: 'positive',
    title: t('ins.a.streak', { n: dayStreak }), description: t('ins.a.streakText'), impact: 48 });
  return out;
}

function emotionalInsights(t: TFunction, trades: Trade[]): Insight[] {
  const bad = withDetails(trades).filter(t => t.emotionalState <= 2);
  if (bad.length < 5) return [];
  const wr = winRate(bad);
  if (wr < 30) return [{ id: 'emotion-bad', category: 'emotional', severity: 'warning',
    title: t('ins.a.emotion', { n: wr.toFixed(0) }), description: t('ins.a.emotionText'),
    impact: 66, actionLabel: t('ins.a.go.psy'), actionTab: 'psicologico' }];
  return [];
}

function errorTagInsights(t: TFunction, all: Trade[]): Insight[] {
  const trades = withDetails(all);
  if (trades.length < 5) return [];
  const out: Insight[] = [];
  const counts = new Map<string, number>();
  for (const t of trades) for (const tag of t.errorTags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
  for (const [tag, n] of counts) {
    const pct = (n / trades.length) * 100;
    if (pct > 20) out.push({ id: `tag-${tag}`, category: 'error_tag', severity: 'warning',
      title: t('ins.a.tag', { v: errorLabel(t, tag) }), description: t('ins.a.tagText', { n: pct.toFixed(0) }),
      impact: 60, actionLabel: t('ins.a.go.errors'), actionTab: 'psicologico' });
  }
  return out;
}

function propFirmInsights(t: TFunction, accounts: PropFirmAccount[]): Insight[] {
  if (accounts.length === 0) return [];
  const out: Insight[] = [];
  const trades = useTradeStore.getState().trades;
  const linkedFor = (a: PropFirmAccount) => trades.filter(x => x.accountId === a.id && effectivePhaseId(x, a) === a.currentPhaseId);
  for (const a of getActiveAccounts(accounts)) {
    const st = computeAccountStatus(a, linkedFor(a));
    if (st.ddBufferPct <= 0.15 && st.ddBufferPct >= 0) {
      out.push({ id: `pf-dd-${a.id}`, category: 'prop_firm', severity: 'warning',
        title: t('ins.a.dd', { v: `${a.firm} ${Math.round(a.accountSize / 1000)}K` }), description: t('ins.a.ddText', { n: (st.ddBufferPct * 100).toFixed(0) }),
        impact: 80, actionLabel: t('ins.a.go.account'), actionHref: `/prop-firms/${a.id}` });
    }
  }
  const invested = getTotalInvested(accounts);
  const netPnl = getNetPnL(accounts);
  if (invested > 0) {
    const roi = (netPnl / invested) * 100;
    if (roi > 200) out.push({ id: 'pf-roi', category: 'prop_firm', severity: 'positive',
      title: t('ins.a.roi', { n: roi.toFixed(0) }), description: t('ins.a.roiText', { m: maskMoney(`$${Math.round(invested).toLocaleString('en-US')}`) }),
      impact: 55, actionLabel: t('ins.a.go.prop'), actionTab: 'propfirms' });
  }
  return out;
}

/**
 * Runs all rule sets over the data and returns insights sorted by weighted
 * impact (warnings weighted 1.5x). Use `pickTopInsights` for a varied top-N.
 */
export function generateInsights(t: TFunction, trades: Trade[], accounts: PropFirmAccount[], sym = '$'): Insight[] {
  const money: Money = n => fmtMoney(n, sym);
  const all = [
    ...winRateInsights(t, trades), ...sessionInsights(t, trades), ...setupInsights(t, trades, money),
    ...timingInsights(t, trades, money), ...consistencyInsights(t, trades), ...streakInsights(t, trades),
    ...emotionalInsights(t, trades), ...errorTagInsights(t, trades), ...propFirmInsights(t, accounts),
  ];
  return all.sort((a, b) => weighted(b) - weighted(a));
}

function weighted(i: Insight) { return i.impact * (i.severity === 'warning' ? 1.5 : 1); }

/** Top-N insights with severity variety (avoid showing only warnings). */
export function pickTopInsights(insights: Insight[], n = 3): Insight[] {
  const picked: Insight[] = [];
  let warnings = 0;
  for (const ins of insights) {
    if (picked.length >= n) break;
    if (ins.severity === 'warning' && warnings >= n - 1 && insights.some(x => x.severity !== 'warning' && !picked.includes(x))) continue;
    picked.push(ins);
    if (ins.severity === 'warning') warnings++;
  }
  // top up if we skipped some
  for (const ins of insights) { if (picked.length >= n) break; if (!picked.includes(ins)) picked.push(ins); }
  return picked;
}
