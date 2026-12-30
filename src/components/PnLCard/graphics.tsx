import { BLUE, RED, Kicker } from './shared';

/** Short id for gradients. */
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The trader's real cumulative PnL up to this trade (see curve.ts). No amounts on it. */
export function MonthCurve({ w, h, values, label, strokeWidth = 4, grid = false, scale = 1 }: { w: number; h: number; values: number[]; label?: string; strokeWidth?: number; grid?: boolean; scale?: number }) {
  const pts = [0, ...values];
  const c = pts[pts.length - 1] >= 0 ? BLUE : RED;
  const lo = Math.min(...pts), range = Math.max(...pts) - lo || 1;
  const labelH = label ? 34 * scale : 0, ch = h - labelH, pad = strokeWidth * 5;
  const xy = pts.map((v, i) => ({ x: pad + (i / (pts.length - 1)) * (w - pad * 2), y: pad + (1 - (v - lo) / range) * (ch - pad * 2) }));
  const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const end = xy[xy.length - 1], zero = pad + (1 - (0 - lo) / range) * (ch - pad * 2);
  const gid = `pnlmonth-${hashStr(line)}-${w}`;
  return (
    <div style={{ width: w, height: h }}>
      {label && <div style={{ height: labelH }}><Kicker size={20 * scale} ls="0.2em">{label}</Kicker></div>}
      <svg width={w} height={ch} viewBox={`0 0 ${w} ${ch}`} style={{ display: 'block', overflow: 'visible' }}>
        <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity="0.22" /><stop offset="100%" stopColor={c} stopOpacity="0" /></linearGradient></defs>
        {grid && [0, 0.5, 1].map(g => <line key={g} x1={0} x2={w} y1={g * ch} y2={g * ch} stroke="rgba(255,255,255,0.06)" strokeWidth={1} strokeDasharray="2 6" />)}
        <line x1={0} x2={w} y1={zero} y2={zero} stroke="rgba(255,255,255,0.16)" strokeWidth={1.5} strokeDasharray="4 8" />
        <path d={`${line} L${end.x},${ch} L${pad},${ch} Z`} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={c} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={end.x} cy={end.y} r={strokeWidth * 2.4} fill={c} />
      </svg>
    </div>
  );
}

/** Concentric radar/target grid with a crosshair (Radar variant background). */
export function RadarGrid({ size, color = 'rgba(255,255,255,0.05)', cx = size / 2, cy = size / 2 }: { size: number; color?: string; cx?: number; cy?: number }) {
  const rings = [0.22, 0.42, 0.62, 0.82, 1];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block', overflow: 'visible' }}>
      {rings.map((r, i) => <circle key={i} cx={cx} cy={cy} r={(size / 2) * r} fill="none" stroke={color} strokeWidth={2} />)}
      <line x1={cx} y1={0} x2={cx} y2={size} stroke={color} strokeWidth={2} />
      <line x1={0} y1={cy} x2={size} y2={cy} stroke={color} strokeWidth={2} />
      <line x1={cx} y1={cy - 22} x2={cx} y2={cy + 22} stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
      <line x1={cx - 22} y1={cy} x2={cx + 22} y2={cy} stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
    </svg>
  );
}
