import { maskMoney } from '../../store/privacyStore';

/** Never masked: only for exported images and for text saved inside a note. */
export function fmtMoneyRaw(n: number, sym = '$') {
  if (!isFinite(n)) return `${sym}0`;
  const sign = n >= 0 ? '+' : '-';
  return `${sign}${sym}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

/** Trader-facing money formatters. All of them obey "Hide PnL". */
export const fmtMoney = (n: number, sym = '$') => maskMoney(fmtMoneyRaw(n, sym));

/** With cents and no sign: "$1,240.50". */
export const fmtExact = (n: number, sym = '$') => maskMoney(`${sym}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

/** Compact signed money for calendar cells: "-$1.2K" / "$340". */
export function fmtCompact(n: number, sym = '$') {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000) return maskMoney(`${sign}${sym}${(abs / 1000).toFixed(1)}K`, '•••');
  return maskMoney(`${sign}${sym}${Math.round(abs)}`, '•••');
}

/** Win rate as "100%" or "66.7%". */
export function fmtWinRate(wins: number, count: number) {
  if (count === 0) return '0%';
  const wr = (wins / count) * 100;
  return wr === 100 ? '100%' : `${wr.toFixed(1)}%`;
}

export type DeltaMode = 'pct' | 'pp' | 'abs';
export interface DeltaResult { text: string; positive: boolean }

export function formatDelta(cur: number, prev: number | undefined, mode: DeltaMode): DeltaResult | null {
  if (prev === undefined) return null;
  if (mode === 'pct') {
    if (prev === 0 || !isFinite(prev) || !isFinite(cur)) return null;
    const d = ((cur - prev) / Math.abs(prev)) * 100;
    return { text: `${d >= 0 ? '+' : ''}${d.toFixed(1)}%`, positive: d >= 0 };
  }
  if (mode === 'pp') {
    const d = cur - prev;
    return { text: `${d >= 0 ? '+' : ''}${Math.round(d)}pp`, positive: d >= 0 };
  }
  if (!isFinite(cur) || !isFinite(prev)) return null;
  const d = cur - prev;
  return { text: `${d >= 0 ? '+' : ''}${d.toFixed(2)}`, positive: d >= 0 };
}
