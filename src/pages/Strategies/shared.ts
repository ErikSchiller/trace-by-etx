import type { Trade } from '../../store/tradeStore';

/** Below these there is nothing to conclude. */
export const MIN_TOTAL = 10;
export const MIN_GROUP = 5;

/** Average result in R of the trades that had a stop; the others have no R. */
export function averageR(trades: Trade[]) {
  const list = trades.filter(x => x.plannedRR || x.realRR);
  return { n: list.length, r: list.length ? list.reduce((s, x) => s + x.realRR, 0) / list.length : 0 };
}
