import type { Trade } from '../../store/tradeStore';
import type { CardFormat, VariantId } from './shared';

/** With fewer trades than this there is no curve worth drawing, so the card has none. */
export const CURVE_MIN = 5;
const LAST = 20;

export interface CardCurve { values: number[]; kind: 'month' | 'last' }

/** Designs that always carry a chart; the others have it as an extra. */
const CHART_DESIGNS: VariantId[] = ['terminal', 'bold', 'editorial', 'dossier'];
export const curveByDefault = (v: VariantId) => CHART_DESIGNS.includes(v);

/** Designs with a good place for the curve. */
export function hasCurveSpot(variant: VariantId, format: CardFormat): boolean {
  if (variant === 'terminal' || variant === 'bold' || variant === 'editorial') return true;
  return format === 'vertical' && (variant === 'radar' || variant === 'eclipse' || variant === 'dossier');
}

/** The trader's real cumulative PnL up to a trade: that month's, or that of the
 *  last trades when the month has just begun. Null when there is too little.
 *  Sorts once, so the gallery can ask for many cards. */
export function curveMaker(trades: Trade[]): (trade: Trade) => CardCurve | null {
  const at = (x: Trade) => `${x.date} ${x.time}`;
  const sorted = [...trades].sort((a, b) => at(a).localeCompare(at(b)));
  const index = new Map(sorted.map((x, i) => [x.id, i]));
  return trade => {
    const i = index.get(trade.id);
    if (i === undefined) return null;
    const upTo = sorted.slice(0, i + 1);
    const month = upTo.filter(x => x.date.slice(0, 7) === trade.date.slice(0, 7));
    const kind = month.length >= CURVE_MIN ? 'month' : 'last';
    const list = kind === 'month' ? month : upTo.slice(-LAST);
    if (list.length < CURVE_MIN) return null;
    let sum = 0;
    return { kind, values: list.map(x => { sum += x.pnl; return sum; }) };
  };
}
