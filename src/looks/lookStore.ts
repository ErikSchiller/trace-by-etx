import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Look, LookMode } from './looks';

/** What the user chose. Kept apart from settings, and never touched when the
 *  plan changes: it waits for Pro to come back. */
interface LookStore {
  look: Look;
  mode: LookMode;
  /** Picking one by hand always goes back to "fixed". */
  setLook: (look: Look) => void;
  setMode: (mode: LookMode) => void;
}
export const useLookStore = create<LookStore>()(
  persist(
    set => ({ look: 'noche', mode: 'fixed', setLook: look => set({ look, mode: 'fixed' }), setMode: mode => set({ mode }) }),
    { name: 'trace-look' },
  ),
);

/** What is on screen now. Not saved. */
interface LookView {
  shown: Look;
  /** A free account trying a Pro look for a few seconds. */
  trial: Look | null;
  windowOpen: boolean;
}
export const useLookView = create<LookView>(() => ({ shown: 'noche', trial: null, windowOpen: false }));
export const openLooks = () => useLookView.setState({ windowOpen: true });
export const tryLook = (trial: Look | null) => useLookView.setState({ trial, windowOpen: false });
