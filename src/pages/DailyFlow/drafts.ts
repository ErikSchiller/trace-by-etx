import { useCallback } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useDailyFlowStore, type ChecklistItem, type DailyFlowDay, type Mood, type TemplateItem } from '../../store/dailyFlowStore';

export interface FlowDraft {
  mood: Mood | null; items: ChecklistItem[]; notes: string;
  reflection: string; focus: string; energy: Mood | null;
}

/** What is written in a day and not saved yet. Daily Flow and the day panel
 *  share it, and it survives a reload; only one day is kept. Saving still goes
 *  through the daily flow store as always. */
const useDrafts = create<{ drafts: Record<string, FlowDraft> }>()(persist(() => ({ drafts: {} }), { name: 'trace_flow_draft', version: 1 }));

function initial(day: DailyFlowDay | undefined, template: TemplateItem[]): FlowDraft {
  const pre = day?.preMarket && !day.preMarket.skipped ? day.preMarket : undefined;
  return {
    mood: pre?.mood ?? null,
    items: pre?.checklist ?? template.map(i => ({ ...i, checked: false })),
    notes: pre?.notes ?? '',
    reflection: day?.dayWrap?.reflection ?? '', focus: day?.dayWrap?.tomorrowFocus ?? '', energy: day?.dayWrap?.energyLevel ?? null,
  };
}
const current = (date: string): FlowDraft => {
  const { days, defaultChecklist } = useDailyFlowStore.getState();
  return useDrafts.getState().drafts[date] ?? initial(days[date], defaultChecklist);
};
const patchDraft = (date: string, p: Partial<FlowDraft>) => useDrafts.setState({ drafts: { [date]: { ...current(date), ...p } } });

export function useFlowDraft(date: string): [FlowDraft, (p: Partial<FlowDraft>) => void] {
  const draft = useDrafts(s => s.drafts[date]);
  const day = useDailyFlowStore(s => s.days[date]);
  const template = useDailyFlowStore(s => s.defaultChecklist);
  const patch = useCallback((p: Partial<FlowDraft>) => patchDraft(date, p), [date]);
  return [draft ?? initial(day, template), patch];
}

/** Ticks a checklist item, from Daily Flow or from the day panel. Once the
 *  pre-market is saved, a tick is saved with it at once. */
export function togglePlanItem(date: string, id: string) {
  const items = current(date).items.map(x => (x.id === id ? { ...x, checked: !x.checked } : x));
  const on = items.find(x => x.id === id)?.checked ?? false;
  patchDraft(date, { items });
  const { days, savePreMarket } = useDailyFlowStore.getState(), pre = days[date]?.preMarket;
  if (pre && !pre.skipped && pre.checklist.some(x => x.id === id)) savePreMarket(date, { ...pre, checklist: pre.checklist.map(x => (x.id === id ? { ...x, checked: on } : x)) });
}

/** Ticks a discipline rule: saved at once, the step itself is finished in Daily Flow. */
export function toggleRule(date: string, id: string) {
  const { days, defaultDisciplineTasks, saveDiscipline } = useDailyFlowStore.getState();
  const tasks = days[date]?.discipline?.tasks ?? defaultDisciplineTasks.map(x => ({ ...x, done: false }));
  saveDiscipline(date, tasks.map(x => (x.id === id ? { ...x, done: !x.done, doneAt: !x.done ? new Date().toISOString() : undefined } : x)), false);
}
