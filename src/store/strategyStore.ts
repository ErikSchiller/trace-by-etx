import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import { deleteTradeImages, getTradeImages, putTradeImages } from '../utils/imageStore';
import { useAuthStore } from './authStore';
import type { Session } from './tradeStore';
import { useUndoStore } from './undoStore';

export const MAX_EXAMPLES = 6;
export const MAX_IMAGES = 6;

export interface StrategyExample { tradeId: string; kind: 'good' | 'bad' }

/** What the trader wrote about a setup. The setup itself is still only the text
 *  in `Trade.setup`: a strategy without a record is one nobody has written yet. */
export interface Strategy {
  id: string;
  userId: string;
  /** Exact text used in `Trade.setup`. */
  setup: string;
  description: string;
  rules: { id: string; text: string }[];
  markets: string[];
  sessions: Session[];
  /** In memory only; the bytes live in IndexedDB. */
  images: string[];
  examples: StrategyExample[];
  createdAt: string;
  updatedAt: string;
}
export type StrategyPatch = Partial<Pick<Strategy, 'description' | 'rules' | 'markets' | 'sessions' | 'examples'>>;

/** Setups are the same when only capitals or outer spaces differ. */
export const setupKey = (name: string) => name.trim().toLowerCase();
const imageKey = (id: string) => `strategy:${id}`;

interface StrategyStore {
  strategies: Strategy[];
  /** Changes the page of a setup, creating it the first time. */
  write: (setup: string, patch: StrategyPatch) => Strategy;
  setImages: (setup: string, change: (images: string[]) => string[]) => Promise<void>;
  /** Deletes the page, never its trades. Can be undone. */
  remove: (id: string) => void;
  clearUser: (userId: string) => void;
}

export const useStrategyStore = create<StrategyStore>()(
  persist(
    (set, get) => ({
      strategies: [],
      write: (setup, patch) => {
        const userId = useAuthStore.getState().user?.id ?? 'anonymous', now = new Date().toISOString();
        const old = get().strategies.find(s => s.userId === userId && setupKey(s.setup) === setupKey(setup));
        const next: Strategy = { ...(old ?? { id: nanoid(), userId, setup: setup.trim(), description: '', rules: [], markets: [], sessions: [], images: [], examples: [], createdAt: now }), ...patch, updatedAt: now };
        set(s => ({ strategies: old ? s.strategies.map(x => (x.id === old.id ? next : x)) : [...s.strategies, next] }));
        return next;
      },
      setImages: async (setup, change) => {
        await loaded;
        const { id } = get().write(setup, {});
        const images = change(get().strategies.find(x => x.id === id)?.images ?? []);
        set(s => ({ strategies: s.strategies.map(x => (x.id === id ? { ...x, images } : x)) }));
        await putTradeImages(imageKey(id), images);
      },
      remove: id => {
        const gone = get().strategies.find(s => s.id === id);
        if (!gone) return;
        set(s => ({ strategies: s.strategies.filter(x => x.id !== id) }));
        void deleteTradeImages(imageKey(id));
        useUndoStore.getState().register({
          message: 'Página de estrategia eliminada',
          execute: () => {
            // Written again in the meantime: the newer page stays.
            if (get().strategies.some(x => x.userId === gone.userId && setupKey(x.setup) === setupKey(gone.setup))) return;
            set(s => ({ strategies: [...s.strategies, gone] }));
            if (gone.images.length) void putTradeImages(imageKey(id), gone.images);
          },
        });
      },
      clearUser: userId => {
        const gone = get().strategies.filter(s => s.userId === userId);
        set(s => ({ strategies: s.strategies.filter(x => x.userId !== userId) }));
        gone.forEach(s => void deleteTradeImages(imageKey(s.id)));
      },
    }),
    { name: 'trace-strategies', version: 1, partialize: s => ({ strategies: s.strategies.map(x => (x.images.length ? { ...x, images: [] } : x)) }) },
  ),
);

/** Images come back from IndexedDB after the texts; edits to them wait for it. */
const loaded: Promise<void> = (async () => {
  const list = await Promise.all(useStrategyStore.getState().strategies.map(async s => [s.id, await getTradeImages(imageKey(s.id))] as const));
  const found = new Map(list.filter(([, images]) => images.length));
  if (found.size) useStrategyStore.setState(s => ({ strategies: s.strategies.map(x => (found.has(x.id) ? { ...x, images: found.get(x.id)! } : x)) }));
})();
