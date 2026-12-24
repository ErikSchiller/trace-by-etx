import { create } from 'zustand';
import type { InsightContext } from '../utils/insightEngine';

interface InsightPanelState {
  isOpen: boolean;
  context: InsightContext | null;
  /** Reports shows the insight beside its charts, so the shared modal stays away. */
  docked: boolean;
  open: (context: InsightContext) => void;
  close: () => void;
  setDocked: (docked: boolean) => void;
}

/** Ephemeral (no persist): charts across the app open the shared insight panel. */
export const useInsightPanel = create<InsightPanelState>((set) => ({
  isOpen: false,
  context: null,
  docked: false,
  open: (context) => set({ isOpen: true, context }),
  close: () => set({ isOpen: false }),
  setDocked: (docked) => set({ docked, isOpen: false, context: null }),
}));
