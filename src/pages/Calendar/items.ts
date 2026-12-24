import { useMemo } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { useUserNotes } from '../../store/notebookStore';
import { useUserGoals } from '../../store/goalsStore';
import { useRoutineStore, dayRatio } from '../../store/routineStore';
import { useEventsInRange, type CalendarEvent } from '../../store/calendarStore';
import { useUserAccounts } from '../../store/propFirmStore';
import type { IconName } from '../../components/noche/icons';

export type ItemKind = 'routine' | 'payout' | 'reset' | 'goal' | 'note' | 'event';
export const KINDS: ItemKind[] = ['event', 'goal', 'payout', 'reset', 'routine', 'note'];
export const KIND_ICON: Record<ItemKind, IconName> = { routine: 'check', payout: 'money', reset: 'reset', goal: 'goal', note: 'note', event: 'calendar' };

export interface CalItem { id: string; kind: ItemKind; title: string; time?: string; description?: string; noteId?: string; event?: CalendarEvent }
export interface CalDay { trades: Trade[]; pnl: number; wins: number; items: CalItem[] }
export const EMPTY_DAY: CalDay = { trades: [], pnl: 0, wins: 0, items: [] };

/** Everything that happens on each day of [from, to], from all the stores. */
export function useCalendarDays(from: string, to: string, money: (n: number) => string): Map<string, CalDay> {
  const { t } = useTranslation();
  const trades = useUserTrades();
  const notes = useUserNotes();
  const goals = useUserGoals();
  const accounts = useUserAccounts();
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const events = useEventsInRange(from, to);

  return useMemo(() => {
    const map = new Map<string, CalDay>();
    const day = (key: string) => {
      let d = map.get(key);
      if (!d) { d = { trades: [], pnl: 0, wins: 0, items: [] }; map.set(key, d); }
      return d;
    };
    const within = (key?: string) => !!key && key.slice(0, 10) >= from && key.slice(0, 10) <= to;
    const add = (date: string, item: CalItem) => day(date.slice(0, 10)).items.push(item);

    for (const tr of trades) {
      if (!within(tr.date)) continue;
      const d = day(tr.date);
      d.trades.push(tr); d.pnl += tr.pnl; if (tr.pnl > 0) d.wins += 1;
    }
    for (const e of events) add(e.occurrenceDate, { id: `ev-${e.id}-${e.occurrenceDate}`, kind: 'event', title: e.title, time: e.startTime && (e.endTime ? `${e.startTime}–${e.endTime}` : e.startTime), description: e.description, noteId: e.linkedNoteId, event: e });
    for (const g of goals) if (within(g.deadline)) add(g.deadline!, { id: `gl-${g.id}`, kind: 'goal', title: g.title });
    for (const a of accounts) {
      for (const p of a.payouts) if (within(p.date)) add(p.date, { id: `pay-${p.id}`, kind: 'payout', title: t('cal.payout', { v: money(p.netAmount) }), description: a.firm });
      a.resets.forEach((r, i) => { if (within(r.date)) add(r.date, { id: `rs-${a.id}-${i}`, kind: 'reset', title: t('cal.reset', { v: money(r.cost).replace(/^[+-]/, '') }), description: a.firm }); });
    }
    for (const [date, ids] of Object.entries(completions)) if (within(date) && dayRatio(routine, ids) > 0) add(date, { id: `ro-${date}`, kind: 'routine', title: t('cal.routine') });
    for (const n of notes) if (within(n.properties?.date)) add(n.properties!.date!, { id: `nt-${n.id}`, kind: 'note', title: n.title || t('cal.untitled'), noteId: n.id });
    for (const d of map.values()) {
      d.trades.sort((a, b) => a.time.localeCompare(b.time));
      d.items.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.time ?? '').localeCompare(b.time ?? ''));
    }
    return map;
    // `money` only depends on the currency, which re-renders the caller anyway
  }, [trades, notes, goals, accounts, routine, completions, events, from, to, t, money]);
}
