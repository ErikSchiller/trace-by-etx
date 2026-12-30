import type { Session } from '../store/tradeStore';

/** Regular hours of each market, on its own clock. Going through Intl keeps
 *  them right all year, also in the weeks when only some have changed the hour. */
export type MarketId = 'asia' | 'london' | 'new_york';
interface Market { id: MarketId; tz: string; open: number; close: number }   // minutes of the day
export const MARKETS: Market[] = [
  { id: 'asia', tz: 'Asia/Tokyo', open: 9 * 60, close: 15 * 60 + 30 },
  { id: 'london', tz: 'Europe/London', open: 8 * 60, close: 16 * 60 + 30 },
  { id: 'new_york', tz: 'America/New_York', open: 9 * 60 + 30, close: 16 * 60 },
];

const formats = new Map<string, Intl.DateTimeFormat>();
/** What the wall clock and the calendar say in a time zone. */
function wall(tz: string, at: number) {
  let f = formats.get(tz);
  if (!f) formats.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(at)) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return { y: p.year, m: p.month, d: p.day, min: p.hour * 60 + p.minute, sec: p.second };
}
/** The instant at which a market's clock reads that time. */
function instant(tz: string, y: number, m: number, d: number, min: number): number {
  const want = Date.UTC(y, m - 1, d, 0, min);
  let at = want;
  for (let i = 0; i < 2; i++) { const w = wall(tz, at); at += want - Date.UTC(w.y, w.m - 1, w.d, 0, w.min, w.sec); }
  return at;
}
const weekend = (y: number, m: number, d: number) => { const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); return day === 0 || day === 6; };

/** Whether a market is open and when that changes. Bank holidays are not known. */
export function marketState(mk: Market, now: number): { open: boolean; until: number } {
  const w = wall(mk.tz, now);
  for (let i = 0; i < 8; i++) {
    const day = new Date(Date.UTC(w.y, w.m - 1, w.d + i));
    const [y, m, d] = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()];
    if (weekend(y, m, d)) continue;
    const opens = instant(mk.tz, y, m, d, mk.open), closes = instant(mk.tz, y, m, d, mk.close);
    if (now < opens) return { open: false, until: opens };
    if (now < closes) return { open: true, until: closes };
  }
  return { open: false, until: now };
}

/**
 * The session a moment belongs to, for trades logged without choosing one.
 * The day is split so every hour has a session: Asia from the futures reopening
 * (18:00 in New York), London from its opening, pre-market the 90 minutes before
 * New York opens, and New York until the reopening.
 */
export function sessionAt(now: number): Session {
  const ny = wall('America/New_York', now).min, london = wall('Europe/London', now).min;
  if (ny >= 9 * 60 + 30 && ny < 18 * 60) return 'new_york';
  if (ny >= 8 * 60 && ny < 9 * 60 + 30) return 'premarket';
  if (london >= 8 * 60 && ny < 8 * 60) return 'london';
  return 'asia';
}
