import { useAuthStore } from '../store/authStore';
import { useFilterStore } from '../store/filterStore';
import { useNotebookStore, type Block } from '../store/notebookStore';
import { useReportsStore } from '../store/reportsStore';
import { useSettingsStore } from '../store/settingsStore';
import { setupKey, useStrategyStore } from '../store/strategyStore';
import { useTradeStore } from '../store/tradeStore';
import { useUndoStore } from '../store/undoStore';

/* Renaming a setup changes its text everywhere it is stored, at once. Nothing
   else is touched, and undo gives each place back exactly the text it had. */

const uniq = (l: string[]) => [...new Set(l)];

/** Everything outside the trades that stores setup names. */
function places(from: string) {
  const user = useAuthStore.getState().user?.id;
  const is = (s: unknown) => typeof s === 'string' && setupKey(s) === from;
  const tables = new Map<string, string[]>(), widgets = new Map<string, string>();
  const scan = (owner: string, blocks?: Block[]) => blocks?.forEach(b => { const l = b.content.config?.filters?.setups; if (l?.some(is)) tables.set(`${owner}/${b.id}`, l); });
  const nb = useNotebookStore.getState();
  nb.notes.forEach(n => n.userId === user && scan(n.id, n.blocks));
  nb.customTemplates?.forEach(c => scan(c.id, c.blocks));
  useReportsStore.getState().dashboards.forEach(d => d.widgets.forEach(w => { if (is(w.config?.setup)) widgets.set(w.id, w.config!.setup as string); }));
  return {
    is, tables, widgets,
    trades: new Map(useTradeStore.getState().trades.filter(t => t.userId === user && is(t.setup)).map(t => [t.id, t.setup])),
    filter: useFilterStore.getState().setups.filter(is),
    settings: useSettingsStore.getState().setups.filter(is),
    page: useStrategyStore.getState().strategies.find(s => s.userId === user && is(s.setup)),
  };
}

export interface RenameCount { trades: number; filters: number; tables: number; widgets: number }
export function countRename(key: string): RenameCount {
  const p = places(key);
  return { trades: p.trades.size, filters: p.filter.length ? 1 : 0, tables: p.tables.size, widgets: p.widgets.size };
}

/** Writes setup names back into note tables and report widgets. */
function putTables(next: Map<string, string[]>) {
  if (!next.size) return;
  const fix = (owner: string, blocks: Block[]) => blocks.map(b => {
    const setups = next.get(`${owner}/${b.id}`), config = b.content.config;
    return setups && config ? { ...b, content: { ...b.content, config: { ...config, filters: { ...config.filters, setups } } } } : b;
  });
  const has = (owner: string, blocks?: Block[]): blocks is Block[] => !!blocks?.some(b => next.has(`${owner}/${b.id}`));
  useNotebookStore.setState(s => ({
    notes: s.notes.map(n => (has(n.id, n.blocks) ? { ...n, blocks: fix(n.id, n.blocks) } : n)),
    ...(s.customTemplates && { customTemplates: s.customTemplates.map(c => (has(c.id, c.blocks) ? { ...c, blocks: fix(c.id, c.blocks) } : c)) }),
  }));
}
function putWidgets(next: Map<string, string>) {
  if (!next.size) return;
  useReportsStore.setState(s => ({ dashboards: s.dashboards.map(d => (d.widgets.some(w => next.has(w.id)) ? { ...d, widgets: d.widgets.map(w => (next.has(w.id) ? { ...w, config: { ...w.config, setup: next.get(w.id) } } : w)) } : d)) }));
}
/** Only the label: `updateTrade` would also recalculate the result. */
function putTrades(next: Map<string, string>, when: (setup: string) => boolean = () => true) {
  if (next.size) useTradeStore.setState(s => ({ trades: s.trades.map(t => (next.has(t.id) && when(t.setup) ? { ...t, setup: next.get(t.id)! } : t)) }));
}
const same = <V,>(m: Map<string, V>, v: (old: V) => V) => new Map([...m].map(([id, old]) => [id, v(old)]));

export const RENAMED = 'trace:setup-renamed';
/** Pages showing a strategy follow it to its new name (and back). */
const tell = (from: string, to: string) => window.dispatchEvent(new CustomEvent(RENAMED, { detail: { from: setupKey(from), to: setupKey(to) } }));

export function renameSetup(key: string, newName: string) {
  const name = newName.trim(), p = places(key);
  const swap = (l: string[]) => uniq(l.map(s => (p.is(s) ? name : s)));
  putTrades(same(p.trades, () => name));
  putTables(same(p.tables, swap));
  putWidgets(same(p.widgets, () => name));
  if (p.filter.length) useFilterStore.setState(s => ({ setups: swap(s.setups) }));
  if (p.settings.length) useSettingsStore.setState(s => ({ setups: swap(s.setups) }));
  const setPage = (setup: string) => p.page && useStrategyStore.setState(s => ({ strategies: s.strategies.map(x => (x.id === p.page!.id ? { ...x, setup } : x)) }));
  setPage(name);
  tell(key, name);

  useUndoStore.getState().register({
    message: 'Estrategia renombrada',
    execute: () => {
      const back = (old: string[]) => (l: string[]) => uniq(l.flatMap(s => (s === name ? old : [s])));
      putTrades(p.trades, setup => setup === name); // one edited since then keeps its edit
      putTables(p.tables);
      putWidgets(p.widgets);
      if (p.filter.length) useFilterStore.setState(s => ({ setups: back(p.filter)(s.setups) }));
      if (p.settings.length) useSettingsStore.setState(s => ({ setups: back(p.settings)(s.setups) }));
      if (p.page) setPage(p.page.setup);
      tell(name, key);
    },
  });
}
