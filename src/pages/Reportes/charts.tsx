import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card, type Span } from '../../components/noche/ui';
import { useEntryAnimation } from '../../components/noche/motion';
import type { InsightContext } from '../../utils/insightEngine';
import { useSelection } from './shared';

export interface Datum {
  id: string;
  label: string;
  value: number;
  /** Shown above the bar (columns) or at the end of the row (rows). */
  text?: string;
  meta?: string;
  /** Clicking selects it and updates the insight panel. */
  ctx?: InsightContext;
  tone?: 'mut' | 'neg' | 'pos';
  /** Rows only: page the name links to. */
  to?: string;
}

const toneOf = (d: Datum) => d.tone ?? (d.value < 0 ? 'neg' : 'pos');

/** Column chart. Height is the size of the number; red means negative. */
export function Columns({ data, label, height = 150, dense, animate }: { data: Datum[]; label: string; height?: number; dense?: boolean; animate?: boolean }) {
  const { isOn, select } = useSelection();
  const entry = useEntryAnimation();
  const max = Math.max(...data.map(d => Math.abs(d.value)), 1e-9);
  return (
    <div className="rep-cols" role="group" aria-label={label} data-dense={dense || undefined} data-anim={entry || animate || undefined} style={{ ['--n' as string]: data.length }}>
      {data.map((d, i) => {
        const body = (
          <>
            {!dense && <span className={`rep-cols__v ${toneOf(d) === 'neg' ? 'n-neg' : toneOf(d) === 'pos' ? 'n-pos' : ''}`}>{d.value || d.text ? d.text : ''}</span>}
            <i style={{ height: d.value ? Math.max(6, (Math.abs(d.value) / max) * height) : 3, ['--i' as string]: Math.min(i, 16) }} data-tone={d.value ? toneOf(d) : 'mut'} />
            {(!dense || d.label) && <span className="rep-cols__l">{d.label}</span>}
          </>
        );
        const title = `${d.meta ?? d.label}: ${d.text ?? d.value}`;
        return d.ctx && d.value !== 0
          ? <button key={d.id} type="button" title={title} aria-label={title} aria-pressed={isOn(d.ctx)} onClick={() => select(d.ctx!)}>{body}</button>
          : <div key={d.id} title={title}>{body}</div>;
      })}
    </div>
  );
}

/** Rows with a bar under each one. */
export function Rows({ data, label }: { data: Datum[]; label: string }) {
  const { isOn, select } = useSelection();
  const entry = useEntryAnimation();
  const max = Math.max(...data.map(d => Math.abs(d.value)), 1e-9);
  return (
    <div className="rep-rows" role="group" aria-label={label}>
      {data.map((d, i) => {
        const neg = toneOf(d) === 'neg';
        const body = (
          <>
            <span className="n-sp"><span className="n-ellipsis"><b>{d.label}</b>{d.meta && <span className="n-mut n-small">{d.meta}</span>}</span><b className={d.tone === 'mut' ? '' : neg ? 'n-neg' : 'n-pos'}>{d.text}</b></span>
            <span className={`n-bar${neg ? ' n-bar--neg' : ''}`} data-anim={entry && i < 12 ? 'true' : undefined} style={{ ['--i' as string]: i }}><i style={{ width: `${(Math.abs(d.value) / max) * 100}%` }} /></span>
          </>
        );
        // A row with its own page: the name is the link, the rest still selects.
        if (d.to && d.ctx) return <div key={d.id} className="rep-rows__two"><button type="button" aria-pressed={isOn(d.ctx)} aria-label={`${d.label}: ${d.text}. ${d.meta ?? ''}`} onClick={() => select(d.ctx!)}>{body}</button><Link to={d.to}>{d.label}</Link></div>;
        return d.ctx ? <button key={d.id} type="button" aria-pressed={isOn(d.ctx)} onClick={() => select(d.ctx!)}>{body}</button> : <div key={d.id}>{body}</div>;
      })}
    </div>
  );
}

/** Titled card inside the report column. */
export function Panel({ title, aside, sub, span = 12, index, className, children }: { title: string; aside?: ReactNode; sub?: ReactNode; span?: Span; index?: number; className?: string; children: ReactNode }) {
  return (
    <Card span={span} index={index} as="section" aria-label={title} className={className}>
      <div className="n-sp rep-head"><div><h2 className="n-card-title">{title}</h2>{sub && <p className="n-mut n-small">{sub}</p>}</div>{aside}</div>
      {children}
    </Card>
  );
}

export function Facts({ items }: { items: { k: string; v: ReactNode; tone?: string }[] }) {
  return <dl className="rep-facts">{items.map(i => <div key={i.k}><dt>{i.k}</dt><dd className={i.tone}>{i.v}</dd></div>)}</dl>;
}

/** Plain-language takeaway under a chart. */
export const Tip = ({ children }: { children: ReactNode }) => <p className="n-inner rep-tip">{children}</p>;
