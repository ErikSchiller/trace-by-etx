import { getEquityCurve, type Trade } from '../../store/tradeStore';

/** The setup's real cumulative PnL, with the zero line. */
export function Curve({ trades }: { trades: Trade[] }) {
  if (!trades.length) return null;
  const v = [0, ...getEquityCurve(trades).map(p => p.cumPnl)];
  const min = Math.min(...v), range = Math.max(...v) - min || 1;
  const y = (n: number) => (39 - ((n - min) / range) * 38).toFixed(1);
  const pts = v.map((n, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${y(n)}`).join(' ');
  return (
    <svg className="st-curve" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" data-tone={v[v.length - 1] < 0 ? 'neg' : undefined}>
      <line x1="0" x2="100" y1={y(0)} y2={y(0)} /><polyline points={pts} />
    </svg>
  );
}
