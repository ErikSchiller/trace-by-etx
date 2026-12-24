import { useCallback, useState } from 'react';
import type { ChecklistItem, Mood } from '../../store/dailyFlowStore';

export interface FlowDraft {
  mood: Mood | null; items: ChecklistItem[]; notes: string;
  reflection: string; focus: string; energy: Mood | null;
}

/** Unsaved text for a day, kept in memory while the app is open so changing
 *  section does not lose it. Nothing here is persisted: saving goes through
 *  the store as always. */
const memory = new Map<string, FlowDraft>();

export function useFlowDraft(date: string, initial: () => FlowDraft): [FlowDraft, (p: Partial<FlowDraft>) => void] {
  const [draft, setDraft] = useState<FlowDraft>(() => memory.get(date) ?? initial());
  const patch = useCallback((p: Partial<FlowDraft>) => setDraft(d => {
    const next = { ...d, ...p };
    memory.set(date, next);
    return next;
  }), [date]);
  return [draft, patch];
}
