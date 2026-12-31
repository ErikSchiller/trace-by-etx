import { useMemo } from 'react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { setupKey, useStrategyStore, type Strategy } from '../store/strategyStore';
import { useTradeStore, withDetails, type Trade } from '../store/tradeStore';

export interface StrategyItem {
  key: string;
  /** The most used spelling. */
  name: string;
  spellings: string[];
  /** Newest first, whatever the filters of the top bar say. */
  trades: Trade[];
  /** Only when something has been written about it. */
  page?: Strategy;
}

export const strategyPath = (setup: string) => `/strategies/${encodeURIComponent(setupKey(setup))}`;

/** Every setup: the ones in Settings, the ones found in trades and the ones with a page. */
export function useStrategies(): StrategyItem[] {
  const userId = useAuthStore(s => s.user?.id);
  const all = useTradeStore(s => s.trades);
  const setups = useSettingsStore(s => s.setups);
  const pages = useStrategyStore(s => s.strategies);
  return useMemo(() => {
    const items = new Map<string, StrategyItem & { uses: Map<string, number> }>();
    const at = (text: string) => {
      const key = setupKey(text);
      let it = items.get(key);
      if (!it) items.set(key, it = { key, name: '', spellings: [], trades: [], uses: new Map() });
      return it;
    };
    const add = (text: string, n: number) => { const it = at(text), s = text.trim(); it.uses.set(s, (it.uses.get(s) ?? 0) + n); return it; };
    for (const s of setups) if (s.trim()) add(s, 0);
    for (const p of pages) if (p.userId === userId) add(p.setup, 0).page = p;
    for (const x of withDetails(all)) if (x.userId === userId && x.setup?.trim()) add(x.setup, 1).trades.push(x);
    return [...items.values()].map(({ uses, ...it }) => {
      const spellings = [...uses].sort((a, b) => b[1] - a[1]).map(([s]) => s);
      return { ...it, spellings, name: spellings[0], trades: it.trades.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)) };
    });
  }, [all, setups, pages, userId]);
}
