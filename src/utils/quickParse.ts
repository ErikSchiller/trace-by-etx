import type { Direction } from '../store/tradeStore';

/** What cannot be read for sure. The form asks; it never picks for the trader. */
export type QuickProblem =
  | { kind: 'sign'; abs: number }        // a number that could be a win or a loss
  | { kind: 'word'; word: string }       // something that is not asset, side or result
  | { kind: 'numbers' }                  // more than one result
  | { kind: 'sides' };                   // long and short at once
export interface QuickParsed { asset?: string; direction?: Direction; amount?: number; problem?: QuickProblem }

const LONG = ['l', 'long', 'buy', 'compra', 'largo', 'larga'];
const SHORT = ['s', 'short', 'sell', 'venta', 'corto', 'corta'];
const WON = ['win', 'won', 'profit', 'gain', 'gane', 'gané', 'ganado', 'ganancia'];
const LOST = ['loss', 'lost', 'lose', 'perdi', 'perdí', 'perdido', 'perdida', 'pérdida'];
const MONEY = ['usd', 'eur', 'gbp'];

/** "1,250", "1.250", "1.250,50" and "250.5" as people write them. Null if it is no amount. */
function toNumber(s: string): number | null {
  const seps = s.replace(/\d/g, '');
  if (!/\d/.test(s)) return null;
  if (!seps) return Number(s);
  const last = seps[seps.length - 1], cut = s.lastIndexOf(last);
  const whole = s.slice(0, cut), end = s.slice(cut + 1);
  const grouped = (x: string, sep: string) => { const g = x.split(sep); return g[0].length >= 1 && g[0].length <= 3 && g[0] !== '0' && g.slice(1).every(p => p.length === 3); };
  const kinds = new Set(seps).size;
  if (kinds === 1) {
    if (grouped(s, last)) return Number(s.split(last).join(''));
    return seps.length === 1 && end.length > 0 ? Number(`${whole || 0}.${end}`) : null;
  }
  const other = last === ',' ? '.' : ',';
  if (seps.indexOf(last) !== seps.length - 1 || !end || !grouped(whole, other)) return null;
  return Number(`${whole.split(other).join('')}.${end}`);
}

/** Reads "NQ long 250" or "ES s -180". With one single word, `lone` says it is the asset. */
export function parseQuick(text: string, lone = false): QuickParsed {
  const clean = text.replace(/[−–—]/g, '-').replace(/[$€£]/g, '').replace(/\+\s+(?=[\d.,])/g, '+').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const out: QuickParsed = {};
  let sign = '', abs: number | null = null, told = '', loose = false;
  const fail = (p: QuickProblem) => { out.problem ??= p; };
  for (const word of words) {
    const w = word.toLowerCase();
    const num = /^([+-]*)(\()?([\d.,]+)(k)?(\))?([+-]*)$/.exec(w);
    if (num) {
      const n = toNumber(num[3]);
      if (n === null) { fail({ kind: 'word', word }); continue; }
      if (abs !== null) { fail({ kind: 'numbers' }); continue; }
      abs = Math.round((num[4] ? n * 1000 : n) * 100) / 100;
      sign = num[1];
      if (sign.length > 1 || num[2] || num[5] || num[6]) loose = true;
    } else if (/^[+-]+$/.test(w)) loose = true;   // a sign on its own: whose is it?
    else if (lone && words.length === 1) out.asset = word.toUpperCase();
    else if (LONG.includes(w) || SHORT.includes(w)) {
      const d: Direction = LONG.includes(w) ? 'long' : 'short';
      if (out.direction && out.direction !== d) fail({ kind: 'sides' }); else out.direction = d;
    } else if (WON.includes(w) || LOST.includes(w)) {
      const s = WON.includes(w) ? '+' : '-';
      if (told && told !== s) loose = true;
      told = s;
    } else if (MONEY.includes(w)) continue;
    else if (out.asset || !/^[a-z0-9][a-z0-9./_!-]{0,14}$/.test(w)) fail({ kind: 'word', word });
    else out.asset = word.toUpperCase();
  }
  if (abs !== null) {
    if (abs === 0) out.amount = 0;
    else if (loose || (sign && told && sign !== told)) fail({ kind: 'sign', abs });
    else out.amount = (sign || told) === '-' ? -abs : abs;
  }
  return out;
}
