import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Direction } from './tradeStore';

/** What the quick log starts from: the last asset, side and accounts used, per user. */
export interface QuickLast { asset: string; direction: Direction; accountIds: string[] }
interface QuickLogStore {
  last: Record<string, QuickLast>;
  remember: (userId: string, last: QuickLast) => void;
  forget: (userId: string) => void;
}
export const useQuickLog = create<QuickLogStore>()(
  persist(set => ({
    last: {},
    remember: (userId, last) => set(s => ({ last: { ...s.last, [userId]: last } })),
    forget: userId => set(s => ({ last: Object.fromEntries(Object.entries(s.last).filter(([id]) => id !== userId)) })),
  }), { name: 'trace_quick_log', version: 1 }),
);
