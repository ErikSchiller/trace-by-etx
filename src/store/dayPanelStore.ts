import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DayPanelStore { open: boolean; toggle: () => void; close: () => void }
/** The day panel stays as it was left. */
export const useDayPanel = create<DayPanelStore>()(
  persist(set => ({ open: false, toggle: () => set(s => ({ open: !s.open })), close: () => set({ open: false }) }), { name: 'trace_day_panel', version: 1 }),
);
