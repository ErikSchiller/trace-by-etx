import type { TFunction } from 'i18next';
import { withDetails, type Trade, type Session } from '../store/tradeStore';
import type { PropFirmAccount } from '../store/propFirmStore';
import type { TradeFilters } from '../store/filterStore';
import { fmtMoney } from '../pages/Dashboard/format';
import i18n from '../i18n/i18n';
import { errorLabel, longDay, monthYear, sessionLabel, shortDate, weekdayName } from '../i18n/labels';

/**
 * Contextual insight engine: powers the click-to-explore insight panel.
 * Rule-based (no AI): given a clicked chart element, returns stats, detected
 * patterns, recommendations and the related trades.
 */

export type InsightContextType =
  | 'weekday' | 'session' | 'setup' | 'hourslot' | 'hour' | 'exit' | 'errortag' | 'emotional'
  | 'rbucket' | 'month' | 'date' | 'trade' | 'score_dimension' | 'firm' | 'routine_day';

export interface InsightContext { type: InsightContextType; value: string | number; label?: string }
export interface InsightStat { label: string; value: number; format: (n: number) => string; tone?: 'pos' | 'neg' }
export interface InsightPattern { tone?: 'pos' | 'neg'; text: string }
export interface InsightRec { title: string; description: string }
export interface InsightPanelData {
  title: string;
  /** Net PnL of the selection, or null when it has no trades. */
  pnl: number | null;
  money: (n: number) => string;
  stats: InsightStat[];
  patterns: InsightPattern[];
  recommendations: InsightRec[];
  relatedTrades: Trade[];
  filter?: Partial<TradeFilters>;
  noteSeed: string;
}

function rOfT(t: Trade) { return t.realRR || (t.pnl > 0 ? 1 : t.pnl < 0 ? -1 : 0); }

interface Agg { n: number; pnl: number; wr: number; pf: number; avg: number; expR: number }
function agg(list: Trade[]): Agg {
  const wins = list.filter(t => t.pnl > 0);
  const grossW = wins.reduce((s, t) => s + t.pnl, 0);
  const grossL = Math.abs(list.filter(t => t.pnl < 0).reduce((s, t) => s + t.pnl, 0));
  const pnl = list.reduce((s, t) => s + t.pnl, 0);
  return {
    n: list.length, pnl,
    wr: list.length ? (wins.length / list.length) * 100 : 0,
    pf: grossL > 0 ? grossW / grossL : (grossW > 0 ? Infinity : 0),
    avg: list.length ? pnl / list.length : 0,
    expR: list.length ? list.reduce((s, t) => s + rOfT(t), 0) / list.length : 0,
  };
}

const recent = (list: Trade[], n = 10) => [...list].sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, n);
const wdOf = (t: Trade) => new Date(`${t.date}T00:00:00`).getDay();
const hourOf = (t: Trade) => parseInt((t.time || '00:00').slice(0, 2), 10);
const pad = (n: number) => String(n).padStart(2, '0');
const signedR = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`;

export function getInsightsForContext(t: TFunction, ctx: InsightContext, trades: Trade[], accounts: PropFirmAccount[], sym = '$'): InsightPanelData {
  const money = (n: number) => fmtMoney(n, sym);
  const pctOf = (n: number, total: number) => ((n / (total || 1)) * 100).toFixed(0);
  // What a quick trade never said stays out of the comparisons about it.
  if (ctx.type === 'setup' || ctx.type === 'errortag' || ctx.type === 'emotional' || ctx.type === 'exit') trades = withDetails(trades);
  const all = agg(trades);
  const patterns: InsightPattern[] = [];
  const recommendations: InsightRec[] = [];
  const v = String(ctx.value);
  let subset: Trade[] = [];
  let title = v;
  let filter: Partial<TradeFilters> | undefined;
  let noteSeed: string | undefined;
  /** Whether "the rest" is a meaningful comparison for this selection. */
  let compare = true;

  const compareVs = (a: Agg, where: string) => {
    if (!all.n || !a.n || a.n === all.n) return;
    const diff = a.wr - all.wr;
    if (Math.abs(diff) >= 5) patterns.push({ tone: diff >= 0 ? 'pos' : 'neg', text: t(`ins.p.${diff >= 0 ? 'up' : 'down'}`, { n: Math.abs(diff).toFixed(0), avg: all.wr.toFixed(0), where }) });
    const share = all.pnl !== 0 ? (a.pnl / all.pnl) * 100 : 0;
    if (a.pnl > 0 && share >= 30) patterns.push({ text: t('ins.p.share', { n: share.toFixed(0) }) });
  };
  const perfRec = (a: Agg, where: string) => {
    if (a.n < 3) return;
    if (a.wr < 45) recommendations.push({ title: t('ins.r.cut'), description: t('ins.r.cutText', { where, n: a.wr.toFixed(0) }) });
    else if (a.pnl > 0 && a.wr >= Math.max(55, all.wr + 3)) recommendations.push({ title: t('ins.r.edge'), description: t('ins.r.edgeText', { where, n: a.wr.toFixed(0) }) });
    if (a.expR < 0) recommendations.push({ title: t('ins.r.neg'), description: t('ins.r.negText', { where, n: Math.abs(a.expR).toFixed(2) }) });
  };

  switch (ctx.type) {
    case 'weekday': {
      const day = weekdayName(Number(v));
      subset = trades.filter(x => wdOf(x) === Number(v));
      const a = agg(subset), where = t('ins.on.weekday', { v: midSentence(day) });
      title = day; compareVs(a, where); perfRec(a, where);
      const mid = subset.map(hourOf).filter(h => h >= 14 && h <= 16).length;
      if (subset.length && mid / subset.length >= 0.5) patterns.push({ text: t('ins.p.afternoon', { n: Math.round((mid / subset.length) * 100) }) });
      noteSeed = t('ins.seed.weekday', { v: midSentence(day) });
      break;
    }
    case 'session': {
      const name = sessionLabel(t, v);
      subset = trades.filter(x => x.session === v);
      const a = agg(subset), where = t('ins.on.session', { v: name });
      title = t('ins.title.session', { v: name }); compareVs(a, where); perfRec(a, where);
      filter = { sessions: [v as Session] }; noteSeed = t('ins.seed.session', { v: name });
      break;
    }
    case 'setup': {
      subset = trades.filter(x => (x.setup || '') === v);
      const name = v || t('rep.noSetup');
      const a = agg(subset), where = t('ins.on.setup', { v: name });
      title = v ? t('ins.title.setup', { v }) : name; compareVs(a, where); perfRec(a, where);
      if (v) filter = { setups: [v] };
      if (a.n >= 3 && a.wr >= 60) patterns.push({ tone: 'pos', text: t('ins.p.reliable', { v: name, n: a.wr.toFixed(0) }) });
      noteSeed = t('ins.seed.setup', { v: name });
      break;
    }
    case 'month': {
      subset = trades.filter(x => x.date.startsWith(v));
      const [y, m] = v.split('-').map(Number);
      title = monthYear(y, m - 1);
      const byDay: Record<string, number> = {}; subset.forEach(x => { byDay[x.date] = (byDay[x.date] || 0) + x.pnl; });
      const days = Object.entries(byDay).sort((p, q) => q[1] - p[1]);
      if (days.length) {
        const [bd, bv] = days[0], [wd, wv] = days[days.length - 1];
        if (bv > 0) patterns.push({ tone: 'pos', text: t('ins.p.bestDay', { d: longDay(bd), v: money(bv) }) });
        if (wv < 0) patterns.push({ tone: 'neg', text: t('ins.p.worstDay', { d: longDay(wd), v: money(wv) }) });
      }
      perfRec(agg(subset), t('ins.on.month'));
      break;
    }
    case 'rbucket': {
      const b = Number(v);
      subset = trades.filter(x => { const r = rOfT(x); return (r >= 3 ? 3 : r <= -3 ? -3 : Math.round(r)) === b; });
      title = t('ins.title.r', { v: b >= 3 ? '3+' : b <= -3 ? '-3' : b }); compare = false;
      patterns.push({ text: t('ins.p.rshare', { n: subset.length, p: pctOf(subset.length, all.n) }) });
      if (b <= -1) recommendations.push({ title: t('ins.r.tails'), description: t('ins.r.tailsText') });
      if (b >= 2) recommendations.push({ title: t('ins.r.repeat'), description: t('ins.r.repeatText') });
      break;
    }
    case 'errortag': {
      const name = errorLabel(t, v);
      subset = trades.filter(x => (x.errorTags || []).includes(v));
      const a = agg(subset); title = t('ins.title.error', { v: name });
      patterns.push({ text: t('ins.p.eshare', { n: subset.length, p: pctOf(subset.length, all.n) }) });
      if (a.pnl < 0) patterns.push({ tone: 'neg', text: t('ins.p.cost', { v: money(a.pnl) }) });
      recommendations.push({ title: t('ins.r.error'), description: t('ins.r.errorText') });
      noteSeed = t('ins.seed.error', { v: name });
      break;
    }
    case 'emotional': {
      const e = Number(ctx.value), name = t(`lbl.mood.${e}`), low = name.toLowerCase();
      subset = trades.filter(x => x.emotionalState === e);
      const a = agg(subset); title = t('ins.title.emotional', { v: low });
      compareVs(a, t('ins.on.emotional', { v: low }));
      if (e <= 2 && a.n && a.wr < all.wr) recommendations.push({ title: t('ins.r.stress'), description: t('ins.r.stressText', { v: low }) });
      break;
    }
    case 'firm': {
      const ids = new Set(accounts.filter(x => x.firm === v).map(x => x.id));
      subset = trades.filter(x => x.accountId && ids.has(x.accountId));
      const a = agg(subset);
      patterns.push({ text: t('ins.p.accounts', { count: ids.size }) });
      perfRec(a, t('ins.on.firm', { v }));
      if (a.n) recommendations.push(a.pnl >= 0
        ? { title: t('ins.r.firmUp'), description: t('ins.r.firmUpText', { v, m: money(a.pnl) }) }
        : { title: t('ins.r.firmDown'), description: t('ins.r.firmDownText', { v }) });
      break;
    }
    case 'hour':
    case 'hourslot': {
      const [d, h] = ctx.type === 'hour' ? [null, Number(v)] : v.split('-').map(Number);
      subset = trades.filter(x => (d === null || wdOf(x) === d) && hourOf(x) === h);
      const a = agg(subset);
      title = d === null ? t('ins.title.hour', { h: pad(h), n: pad((h + 1) % 24) }) : t('ins.title.slot', { d: weekdayName(d), h: pad(h) });
      if (d === null) compareVs(a, t('ins.on.hour'));
      patterns.push({ text: t('ins.p.slot', { n: a.n, v: signedR(a.expR) }) });
      recommendations.push({ title: t(a.expR >= 0 ? 'ins.r.slotUp' : 'ins.r.slotDown'), description: t(a.expR >= 0 ? 'ins.r.slotUpText' : 'ins.r.slotDownText') });
      break;
    }
    case 'exit': {
      subset = trades.filter(x => x.exitType === v);
      title = t('ins.title.exit', { v: t(`lbl.exit.${v}`) });
      if (v === 'manual') { const a = agg(subset); compareVs(a, t('ins.on.exit')); perfRec(a, t('ins.on.exit')); }
      break;
    }
    case 'trade': {
      subset = trades.filter(x => x.id === v);
      compare = false;
      if (subset[0]) title = `${subset[0].asset}, ${shortDate(subset[0].date)}`;
      break;
    }
    case 'date':
    case 'routine_day': {
      subset = trades.filter(x => x.date === v);
      const a = agg(subset); title = longDay(v);
      patterns.push(subset.length ? { tone: a.pnl >= 0 ? 'pos' : 'neg', text: t('ins.p.day', { v: money(a.pnl), n: a.n }) } : { text: t('ins.p.noDay') });
      noteSeed = t('ins.seed.day', { v: shortDate(v) });
      break;
    }
    case 'score_dimension': {
      subset = recent(trades, 10); title = t('ins.title.dim', { v: ctx.label ?? v }); compare = false;
      patterns.push({ text: t('ins.p.dim') });
      recommendations.push({ title: t('ins.r.dim'), description: t('ins.r.dimText') });
      break;
    }
  }

  const a = agg(subset);
  const pct = (n: number) => `${Math.round(n)}%`;
  const stats: InsightStat[] = [];
  if (a.n) {
    stats.push({ label: t('ins.wr'), value: a.wr, format: pct });
    if (compare && a.n < all.n) { const ids = new Set(subset); stats.push({ label: t('ins.rest'), value: agg(trades.filter(x => !ids.has(x))).wr, format: pct }); }
    stats.push(
      { label: t('ins.ops'), value: a.n, format: n => String(Math.round(n)) },
      { label: t('ins.pf'), value: a.pf, format: n => (isFinite(n) ? n.toFixed(2) : '∞') },
      { label: t('ins.avg'), value: a.avg, format: money, tone: a.avg >= 0 ? 'pos' : 'neg' },
      { label: t('ins.exp'), value: a.expR, format: n => `${signedR(n)}R`, tone: a.expR >= 0 ? 'pos' : 'neg' },
    );
  }
  return { title, pnl: a.n ? a.pnl : null, money, stats, patterns, recommendations, relatedTrades: recent(subset, 8), filter, noteSeed: noteSeed ?? t('ins.seed.other', { v: title }) };
}

/** Weekday names are lower case mid-sentence in Spanish, capitalised in English. */
function midSentence(day: string) { return i18n.language === 'en' ? day : day.toLowerCase(); }
