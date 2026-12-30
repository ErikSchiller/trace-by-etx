import { useMemo, useState, type ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, sessionLabel, shortDate } from '../../i18n/labels';
import { localDateKey } from '../../utils/dates';
import type { TradesTableConfig } from '../../store/notebookStore';
import { withDetails, type Trade } from '../../store/tradeStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { maskMoney } from '../../store/privacyStore';
import { fmtMoney } from '../../pages/Dashboard/format';
import { accountName } from '../../pages/PropFirms/shared';
import { Btn, Input, Modal, ModalHead } from '../noche/ui';
import { DirTag } from '../noche/trade';
import { Icon } from '../noche/icons';

const COLUMNS = ['date', 'asset', 'direction', 'pnl', 'rr', 'setup', 'session', 'note'];
type Kind = TradesTableConfig['template'];
const TEMPLATES: { key: Kind; range: TradesTableConfig['dateRange']['type']; groupBy: TradesTableConfig['groupBy']; chart: TradesTableConfig['chart']['type'] }[] = [
  { key: 'weekly_review', range: 'this_week', groupBy: 'day', chart: 'equity' },
  { key: 'monthly_review', range: 'this_month', groupBy: 'day', chart: 'bars' },
  { key: 'by_setup', range: 'all', groupBy: 'setup', chart: 'pie' },
  { key: 'by_account', range: 'all', groupBy: 'account', chart: 'bars' },
  { key: 'best', range: 'all', groupBy: 'none', chart: 'bars' },
  { key: 'worst', range: 'all', groupBy: 'none', chart: 'bars' },
  { key: 'custom', range: 'this_month', groupBy: 'none', chart: 'equity' },
];
const words = (t: TFunction, k: Kind) => t(`nb.tt.k.${k}`, { returnObjects: true }) as unknown as [string, string];
function fromTemplate(t: TFunction, i: number): TradesTableConfig {
  const x = TEMPLATES[i];
  return { template: x.key, title: x.key === 'custom' ? t('nb.tt.t') : words(t, x.key)[0], dateRange: { type: x.range }, filters: {}, columns: COLUMNS.slice(0, 6), groupBy: x.groupBy, chart: { enabled: true, type: x.chart, position: 'top' } };
}

const iso = localDateKey;
function rangeBounds(dr: TradesTableConfig['dateRange']): { from?: string; to?: string } {
  const today = new Date();
  if (dr.type === 'custom') return { from: dr.from, to: dr.to };
  if (dr.type === 'all') return {};
  if (dr.type === 'last_30') { const f = new Date(today); f.setDate(f.getDate() - 30); return { from: iso(f), to: iso(today) }; }
  if (dr.type === 'this_month') return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  const f = new Date(today); f.setDate(today.getDate() - ((today.getDay() + 6) % 7)); return { from: iso(f), to: iso(today) };
}

/** Pure selector: live data from the current trades list, filtered by config. */
function selectTrades(trades: Trade[], config: TradesTableConfig): Trade[] {
  const { from, to } = rangeBounds(config.dateRange);
  const f = config.filters;
  const list = trades.filter(t => !(from && t.date < from) && !(to && t.date > to)
    && !(f.accountIds?.length && !(t.accountId && f.accountIds.includes(t.accountId)))
    && !(f.setups?.length && !f.setups.includes(t.setup))
    && !(f.sessions?.length && !f.sessions.includes(t.session))
    && !(f.directions?.length && !f.directions.includes(t.direction)));
  // Tables made before the redesign are only recognised by their title.
  if (config.template === 'best' || /mejores/i.test(config.title)) return list.sort((a, b) => b.pnl - a.pnl).slice(0, 10);
  if (config.template === 'worst' || /peores/i.test(config.title)) return list.sort((a, b) => a.pnl - b.pnl).slice(0, 10);
  return list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/* ── Table inside a note ── */
export function EmbeddedTradesTable({ config, trades, onConfigChange, onRemove, onOpenTrade }: { config?: TradesTableConfig; trades: Trade[]; onConfigChange: (c: TradesTableConfig) => void; onRemove: () => void; onOpenTrade: (id: string) => void }) {
  const { t } = useTranslation();
  const accounts = useUserAccounts();
  const sym = useSettingsStore(s => s.currencySymbol);
  const [open, setOpen] = useState(false);
  const cfg = useMemo(() => config ?? fromTemplate(t, 0), [config, t]);
  const rows = useMemo(() => selectTrades(trades, cfg), [trades, cfg]);
  const cols = cfg.columns.length ? cfg.columns : COLUMNS.slice(0, 4);
  const sum = (l: Trade[]) => l.reduce((s, x) => s + x.pnl, 0);
  const net = sum(rows), tone = (n: number) => (n >= 0 ? 'n-pos' : 'n-neg');
  const wr = rows.length ? Math.round((rows.filter(x => x.pnl > 0).length / rows.length) * 100) : 0;

  const groups = new Map<string, Trade[]>();
  for (const x of rows) {
    const acc = accounts.find(a => a.id === x.accountId);
    const k = cfg.groupBy === 'day' ? shortDate(x.date) : cfg.groupBy === 'setup' ? x.setup || t(x.needsDetails ? 'ql.pending' : 'rep.noSetup') : cfg.groupBy === 'account' ? (acc ? accountName(acc) : t('lbl.noAccount')) : '';
    groups.set(k, [...(groups.get(k) ?? []), x]);
  }
  const cell = (x: Trade, c: string): ReactNode => {
    switch (c) {
      case 'date': return dayMonth(x.date);
      case 'asset': return <button type="button" onClick={() => onOpenTrade(x.id)}>{x.asset}</button>;
      case 'direction': return <DirTag direction={x.direction} />;
      case 'pnl': return <b className={tone(x.pnl)}>{fmtMoney(x.pnl, sym)}</b>;
      case 'rr': return (x.realRR ?? 0).toFixed(2);
      case 'setup': return x.setup || '—';
      case 'session': return sessionLabel(t, x.session);
      case 'note': return <span className="nb-tt__note">{x.quickNote || '—'}</span>;
      default: return '—';
    }
  };
  const chart = cfg.chart.enabled && rows.length > 0 && <TableChart type={cfg.chart.type} rows={rows} sym={sym} />;

  return (
    <section className="n-inner nb-tt" aria-label={cfg.title}>
      <div className="n-sp">
        <h3 className="n-card-title n-ellipsis">{cfg.title}</h3>
        <span className="nb-tt__acts">
          <Btn variant="ghost" size="sm" icon aria-label={t('nb.tt.config')} onClick={() => setOpen(true)}><Icon name="settings" size={16} /></Btn>
          <Btn variant="ghost" size="sm" icon aria-label={t('nb.tt.rm')} onClick={onRemove}><Icon name="close" size={16} /></Btn>
        </span>
      </div>
      <p className="n-mut-card n-small">{t('nb.nOps', { count: rows.length })}{rows.length > 0 && <>, {wr}%, <b className={tone(net)}>{fmtMoney(net, sym)}</b></>}</p>
      <div className="nb-tt__body" data-pos={cfg.chart.position}>
        {chart}
        {rows.length === 0 ? <p className="n-mut-card">{t('nb.tt.none')}</p> : (
          <div className="n-scroll nb-tt__scroll" tabIndex={0} role="region" aria-label={cfg.title}>
            <table className="n-table">
              <thead><tr>{cols.map(c => <th key={c} scope="col">{t(`nb.tt.col.${c}`)}</th>)}</tr></thead>
              {[...groups].map(([k, list]) => (
                <tbody key={k}>
                  {cfg.groupBy !== 'none' && <tr className="nb-tt__group"><th scope="rowgroup" colSpan={cols.length}>{k} <span className={tone(sum(list))}>{fmtMoney(sum(list), sym)}</span></th></tr>}
                  {list.map(x => <tr key={x.id} data-pick onClick={() => onOpenTrade(x.id)}>{cols.map(c => <td key={c}>{cell(x, c)}</td>)}</tr>)}
                </tbody>
              ))}
            </table>
          </div>
        )}
      </div>
      <TradesTableConfigModal open={open} initial={cfg} trades={trades} onInsert={c => { onConfigChange(c); setOpen(false); }} onClose={() => setOpen(false)} />
    </section>
  );
}

/* ── Chart ── */
const BLUE = 'var(--blue)', RED = 'var(--red)', GRID = 'var(--line)', INK = 'var(--mut-card)';
const SHADES = [BLUE, ...[2, 3, 4, 5, 6].map(n => `var(--cat-${n})`)];
const tip = { background: 'var(--pop)', border: 0, borderRadius: 12, fontSize: 13, color: 'var(--ink)', boxShadow: 'var(--shadow-tip)' };
const axisMoney = (n: number) => maskMoney(String(n));
const axis = { stroke: INK, tick: { fill: INK }, fontSize: 12, tickLine: false, axisLine: false } as const;

function TableChart({ type, rows, sym }: { type: TradesTableConfig['chart']['type']; rows: Trade[]; sym: string }) {
  const { t } = useTranslation();
  const money = (v: unknown) => fmtMoney(Number(v), sym);
  const margin = { top: 8, right: 8, bottom: 0, left: -6 };
  const chart = () => {
    if (type === 'equity') {
      let cum = 0;
      const data = rows.map((x, i) => ({ i: i + 1, cum: (cum += x.pnl) }));
      return <LineChart data={data} margin={margin}><CartesianGrid stroke={GRID} vertical={false} /><XAxis dataKey="i" {...axis} /><YAxis {...axis} tickFormatter={axisMoney} /><Tooltip contentStyle={tip} formatter={v => [money(v), 'PnL']} /><ReferenceLine y={0} stroke={GRID} /><Line type="monotone" dataKey="cum" stroke={cum >= 0 ? BLUE : RED} strokeWidth={2.5} dot={rows.length === 1} isAnimationActive={false} /></LineChart>;
    }
    if (type === 'bars') {
      const m = new Map<string, number>();
      [...rows].sort((a, b) => a.date.localeCompare(b.date)).forEach(x => m.set(x.date, (m.get(x.date) ?? 0) + x.pnl));
      const data = [...m].map(([d, pnl]) => ({ d: dayMonth(d), pnl }));
      return <BarChart data={data} margin={margin}><CartesianGrid stroke={GRID} vertical={false} /><XAxis dataKey="d" {...axis} /><YAxis {...axis} tickFormatter={axisMoney} /><Tooltip contentStyle={tip} cursor={{ fill: GRID }} formatter={v => [money(v), 'PnL']} /><ReferenceLine y={0} stroke={GRID} /><Bar dataKey="pnl" radius={5} maxBarSize={46} isAnimationActive={false}>{data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? BLUE : RED} />)}</Bar></BarChart>;
    }
    if (type === 'pie') {
      const m = new Map<string, number>();
      withDetails(rows).forEach(x => { const k = x.setup || t('rep.noSetup'); m.set(k, (m.get(k) ?? 0) + 1); });
      const data = [...m].map(([name, value]) => ({ name, value }));
      return <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={46} outerRadius={78} paddingAngle={2} stroke="none" isAnimationActive={false}>{data.map((_, i) => <Cell key={i} fill={SHADES[i % SHADES.length]} />)}</Pie><Tooltip contentStyle={tip} itemStyle={{ color: 'var(--ink)' }} /></PieChart>;
    }
    const data = rows.map(x => ({ rr: x.realRR ?? 0, pnl: x.pnl }));
    return <ScatterChart margin={margin}><CartesianGrid stroke={GRID} /><XAxis type="number" dataKey="rr" name="R:R" {...axis} /><YAxis type="number" dataKey="pnl" name="PnL" {...axis} tickFormatter={axisMoney} /><Tooltip contentStyle={tip} itemStyle={{ color: 'var(--ink)' }} formatter={(v, name) => (name === 'PnL' ? money(v) : v)} /><Scatter data={data} isAnimationActive={false}>{data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? BLUE : RED} />)}</Scatter></ScatterChart>;
  };
  return <div className="nb-tt__chart"><ResponsiveContainer width="100%" height={190}>{chart()}</ResponsiveContainer></div>;
}

/* ── Config ── */
export function TradesTableConfigModal({ open, initial, trades, onInsert, onClose }: { open: boolean; initial?: TradesTableConfig; trades: Trade[]; onInsert: (c: TradesTableConfig) => void; onClose: () => void }) {
  const { t } = useTranslation();
  return <Modal open={open} onClose={onClose} label={t('nb.tt.t')} width={600} className="n-modal--tall"><ConfigForm initial={initial} trades={trades} onInsert={onInsert} onClose={onClose} /></Modal>;
}

function ConfigForm({ initial, trades, onInsert, onClose }: { initial?: TradesTableConfig; trades: Trade[]; onInsert: (c: TradesTableConfig) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [cfg, setCfg] = useState<TradesTableConfig | null>(initial ?? null);
  const head = <ModalHead title={t('nb.tt.t')} onClose={onClose} closeLabel={t('lbl.close')} />;
  if (!cfg) {
    return (
      <>{head}<div className="n-modal__body"><p className="n-mut-card">{t('nb.tt.tplStep')}</p>
        <div className="nb-ttpls">{TEMPLATES.map((x, i) => { const [a, b] = words(t, x.key); return <button key={x.key} type="button" className="n-inner" onClick={() => setCfg(fromTemplate(t, i))}><b>{a}</b><span className="n-mut-card n-small">{b}</span></button>; })}</div>
      </div></>
    );
  }
  const set = (patch: Partial<TradesTableConfig>) => setCfg({ ...cfg, ...patch });
  const flip = <T,>(arr: T[] | undefined, v: T): T[] => (arr?.includes(v) ? arr.filter(x => x !== v) : [...(arr ?? []), v]);
  const setups = [...new Set(trades.map(x => x.setup).filter(Boolean))];
  const chips = (label: string, items: { k: string; label: string; on: boolean; go: () => void }[]) => (
    <div role="group" aria-label={label}><span className="n-field-label">{label}</span><div className="n-chips">{items.map(i => <button key={i.k} type="button" className="n-chip" aria-pressed={i.on} onClick={i.go}>{i.label}</button>)}</div></div>
  );
  return (
    <>
      {head}
      <div className="n-modal__body nb-form">
        <div><Input label={t('nb.tt.title')} value={cfg.title} onChange={e => set({ title: e.target.value })} /></div>
        {chips(t('nb.tt.range'), (['this_week', 'this_month', 'last_30', 'all'] as const).map(k => ({ k, label: t(`nb.tt.r.${k}`), on: cfg.dateRange.type === k, go: () => set({ dateRange: { type: k } }) })))}
        {setups.length > 0 && chips(t('nb.tt.bySetup'), setups.map(k => ({ k, label: k, on: !!cfg.filters.setups?.includes(k), go: () => set({ filters: { ...cfg.filters, setups: flip(cfg.filters.setups, k) } }) })))}
        {chips(t('nb.tt.dir'), (['long', 'short'] as const).map(k => ({ k, label: t(`lbl.dir.${k}`), on: !!cfg.filters.directions?.includes(k), go: () => set({ filters: { ...cfg.filters, directions: flip(cfg.filters.directions, k) } }) })))}
        {chips(t('nb.tt.cols'), COLUMNS.map(k => ({ k, label: t(`nb.tt.col.${k}`), on: cfg.columns.includes(k), go: () => set({ columns: flip(cfg.columns, k) }) })))}
        {chips(t('nb.tt.group'), (['none', 'day', 'setup', 'account'] as const).map(k => ({ k, label: t(`nb.tt.g.${k}`), on: cfg.groupBy === k, go: () => set({ groupBy: k }) })))}
        {chips(t('nb.tt.chart'), (['none', 'equity', 'bars', 'pie', 'scatter'] as const).map(k => ({ k, label: t(`nb.tt.c.${k}`), on: k === 'none' ? !cfg.chart.enabled : cfg.chart.enabled && cfg.chart.type === k, go: () => set({ chart: k === 'none' ? { ...cfg.chart, enabled: false } : { ...cfg.chart, enabled: true, type: k } }) })))}
        {cfg.chart.enabled && chips(t('nb.tt.pos'), (['top', 'bottom', 'side'] as const).map(k => ({ k, label: t(`nb.tt.p.${k}`), on: cfg.chart.position === k, go: () => set({ chart: { ...cfg.chart, position: k } }) })))}
      </div>
      <div className="n-modal__foot">{!initial && <Btn variant="ghost" onClick={() => setCfg(null)}>{t('nb.tt.back')}</Btn>}<Btn onClick={() => onInsert(cfg)}>{t(initial ? 'lbl.save' : 'nb.tt.insert')}</Btn></div>
    </>
  );
}
