interface RadarChartProps {
  /** Each value 0..1, same order as labels. */
  values: number[];
  labels: string[];
  size?: number;
  /** Grow the shape from its centre (page entrance). */
  animate?: boolean;
  /** When set, axis labels become clickable (passes the axis index). */
  onAxisClick?: (index: number) => void;
}

/** Hexagonal radar for the TRACE Score dimensions. */
export function RadarChart({ values, labels, size = 240, animate, onAxisClick }: RadarChartProps) {
  const cx = size / 2, cy = size / 2;
  const rMax = size * 0.36;
  const angles = labels.map((_, i) => (2 * Math.PI / labels.length) * i - Math.PI / 2);
  const at = (a: number, r: number) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  const ring = (f: number) => angles.map(a => at(a, rMax * f)).join(' ');
  const poly = angles.map((a, i) => at(a, rMax * Math.max(0, Math.min(1, values[i] ?? 0)))).join(' ');

  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size, display: 'block', margin: '0 auto', overflow: 'visible' }}>
      {[0.34, 0.67, 1].map(f => <polygon key={f} points={ring(f)} fill="none" stroke="var(--line)" strokeWidth="1.2" />)}
      <polygon points={poly} className={animate ? 'n-radar' : undefined} fill="var(--blue)" fillOpacity=".5" stroke="var(--blue)" strokeWidth="2" strokeLinejoin="round" />
      {angles.map((a, i) => {
        const c = Math.cos(a);
        const act = onAxisClick ? () => onAxisClick(i) : undefined;
        return (
          <text key={labels[i]} x={cx + (rMax + 12) * c} y={cy + (rMax + 16) * Math.sin(a)} fontSize="13" fill="var(--mut-card)"
            textAnchor={Math.abs(c) < 0.1 ? 'middle' : c > 0 ? 'start' : 'end'} dominantBaseline="middle"
            onClick={act} role={act ? 'button' : undefined} tabIndex={act ? 0 : undefined}
            onKeyDown={act ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } } : undefined}
            style={act ? { cursor: 'pointer' } : undefined}>
            {labels[i]}
          </text>
        );
      })}
    </svg>
  );
}

export default RadarChart;
