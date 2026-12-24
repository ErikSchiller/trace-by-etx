import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useUserNotes } from '../../store/notebookStore';
import { useCalendarStore, EVENT_CATEGORY_COLOR, type CalendarEvent, type EventCategory, type RepeatRule } from '../../store/calendarStore';
import { Btn, Input, Modal, ModalHead, Select, Textarea } from '../../components/noche/ui';

const CATS: EventCategory[] = ['personal', 'trading', 'content', 'other', 'custom'];
const REPEATS: RepeatRule[] = ['none', 'daily', 'weekly', 'monthly'];

/** Create or edit a manual event. Mount it fresh for each opening. */
export function EventModal({ date, event, open, onClose }: { date: string; event?: CalendarEvent; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const notes = useUserNotes();
  const addEvent = useCalendarStore(s => s.addEvent);
  const updateEvent = useCalendarStore(s => s.updateEvent);
  const [f, setF] = useState(() => ({
    title: event?.title ?? '', date: event?.date ?? date, startTime: event?.startTime ?? '', endTime: event?.endTime ?? '',
    category: event?.category ?? 'personal' as EventCategory, description: event?.description ?? '', linkedNoteId: event?.linkedNoteId ?? '', repeat: event?.repeat ?? 'none' as RepeatRule,
  }));
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim() || !f.date) return;
    const data = {
      title: f.title.trim(), date: f.date, startTime: f.startTime || undefined, endTime: f.endTime || undefined, category: f.category,
      color: EVENT_CATEGORY_COLOR[f.category], description: f.description || undefined, linkedNoteId: f.linkedNoteId || undefined, repeat: f.repeat,
    };
    if (event) updateEvent(event.id, data); else addEvent(data);
    onClose();
  };
  // Keep the linked note selectable even if it is not among the first 50.
  const shown = notes.slice(0, 50);
  const linked = notes.find(n => n.id === f.linkedNoteId);
  if (linked && !shown.includes(linked)) shown.push(linked);

  const heading = t(event ? 'cal.ev.edit' : 'cal.ev.new');
  return (
    <Modal open={open} onClose={onClose} label={heading} className="n-modal--tall">
      <ModalHead title={heading} onClose={onClose} closeLabel={t('lbl.close')} />
      <form id="event-form" className="n-modal__body cal-form" onSubmit={save}>
        <div><Input data-autofocus label={t('cal.ev.title')} value={f.title} onChange={e => set({ title: e.target.value })} placeholder={t('cal.ev.titlePh')} required /></div>
        <div className="cal-form__row cal-form__row--3">
          <div><Input label={t('cal.ev.date')} type="date" value={f.date} onChange={e => set({ date: e.target.value })} required /></div>
          <div><Input label={t('cal.ev.start')} type="time" value={f.startTime} onChange={e => set({ startTime: e.target.value })} /></div>
          <div><Input label={t('cal.ev.end')} type="time" value={f.endTime} onChange={e => set({ endTime: e.target.value })} /></div>
        </div>
        <div>
          <span className="n-field-label">{t('cal.ev.category')}</span>
          <div className="n-chips" role="group" aria-label={t('cal.ev.category')}>
            {CATS.map(c => <button key={c} type="button" className="n-chip" aria-pressed={f.category === c} onClick={() => set({ category: c })}>{t(`cal.ev.cat.${c}`)}</button>)}
          </div>
        </div>
        <div>
          <label className="n-field-label" htmlFor="ev-desc">{t('cal.ev.desc')} ({t('lbl.optional')})</label>
          <Textarea id="ev-desc" rows={2} value={f.description} onChange={e => set({ description: e.target.value })} />
        </div>
        <div className="cal-form__row">
          <div><Select label={t('cal.ev.repeat')} value={f.repeat} onChange={e => set({ repeat: e.target.value as RepeatRule })}>{REPEATS.map(r => <option key={r} value={r}>{t(`cal.ev.rep.${r}`)}</option>)}</Select></div>
          <div><Select label={t('cal.ev.note')} value={f.linkedNoteId} onChange={e => set({ linkedNoteId: e.target.value })}><option value="">—</option>{shown.map(n => <option key={n.id} value={n.id}>{n.title || t('cal.untitled')}</option>)}</Select></div>
        </div>
      </form>
      <div className="n-modal__foot">
        <Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn>
        <Btn type="submit" form="event-form" disabled={!f.title.trim() || !f.date}>{t('lbl.save')}</Btn>
      </div>
    </Modal>
  );
}
