import { useState } from 'react';
import { nanoid } from 'nanoid';
import { useTranslation } from '../../i18n/i18n';
import { relTime, templateLabel } from '../../i18n/labels';
import { useDailyFlowStore, type Mood, type PreMarketData } from '../../store/dailyFlowStore';
import { useToast } from '../../components/UI/ToastProvider';
import { Btn, Card, Check, Rating, Textarea } from '../../components/noche/ui';
import type { FlowDraft } from './drafts';
import { AddRow, RemoveBtn, StepHead } from './rows';

// Saved with the day exactly as before (Spanish labels), whatever the language.
const MOOD_STORED: Record<Mood, string> = { 1: 'Muy malo', 2: 'Malo', 3: 'Neutral', 4: 'Bueno', 5: 'Excelente' };

export function PreMarket({ date, saved, draft, patch }: { date: string; saved?: PreMarketData; draft: FlowDraft; patch: (p: Partial<FlowDraft>) => void }) {
  const { t } = useTranslation();
  const save = useDailyFlowStore(s => s.savePreMarket);
  const skip = useDailyFlowStore(s => s.skipPreMarket);
  const updateTemplate = useDailyFlowStore(s => s.updateDefaultChecklist);
  const { push } = useToast();
  const [tplSaved, setTplSaved] = useState(false);
  const { mood, items, notes } = draft;
  const done = !!saved && !saved.skipped;
  const dirty = !done || saved.mood !== mood || (saved.notes ?? '') !== notes.trim() || JSON.stringify(saved.checklist) !== JSON.stringify(items);
  const setItems = (next: typeof items) => { patch({ items: next }); setTplSaved(false); };

  const submit = () => {
    if (!mood) return;
    save(date, { mood, moodLabel: MOOD_STORED[mood], checklist: items, notes: notes.trim() || undefined, completedAt: new Date().toISOString() });
    push({ kind: 'success', text: t('flow.pre.saved') });
  };

  return (
    <Card span={7} index={1} as="section" id="flow-pre_market">
      <StepHead title={t('flow.pre.title')} done={done ? t('flow.status.done', { when: relTime(t, saved.completedAt) }) : saved?.skipped ? t('flow.status.skipped') : undefined} />
      <Rating<Mood> value={mood} onChange={v => patch({ mood: v })} label={t('flow.pre.mood')} names={t('lbl.mood', { returnObjects: true }) as unknown as Record<string, string>} />

      <div className="n-sp flow-sub">
        <h3>{t('flow.pre.checklist')}</h3>
        <button type="button" className="n-link" onClick={() => { updateTemplate(items.map(({ id, label }) => ({ id, label }))); setTplSaved(true); }}>{t(tplSaved ? 'flow.pre.tplSaved' : 'flow.pre.saveTpl')}</button>
      </div>
      <div className="flow-list">
        {items.map(it => {
          const label = templateLabel(t, it.label);
          return (
            <div key={it.id} className="flow-check">
              <button type="button" className="flow-check__box" aria-pressed={it.checked} aria-label={label} onClick={() => setItems(items.map(x => x.id === it.id ? { ...x, checked: !x.checked } : x))}><Check on={it.checked} /></button>
              <input value={label} aria-label={t('flow.pre.itemAria')} onChange={e => setItems(items.map(x => x.id === it.id ? { ...x, label: e.target.value } : x))} />
              <RemoveBtn what={label} onClick={() => setItems(items.filter(x => x.id !== it.id))} />
            </div>
          );
        })}
        <AddRow placeholder={t('flow.pre.addItem')} onAdd={label => setItems([...items, { id: nanoid(), label, checked: false }])} />
      </div>

      <div className="n-sp flow-sub"><h3>{t('flow.pre.notes')}</h3><span className="n-mut n-small">{notes.length}/200</span></div>
      <Textarea rows={2} className="flow-short" value={notes} aria-label={t('flow.pre.notes')} placeholder={t('flow.pre.notesPh')} onChange={e => patch({ notes: e.target.value.slice(0, 200) })} />

      <div className="flow-foot">
        {!done && !saved?.skipped && <Btn variant="ghost" onClick={() => skip(date)}>{t('flow.pre.skip')}</Btn>}
        {!mood && <span className="n-mut n-small">{t('flow.pre.pickMood')}</span>}
        <Btn disabled={!mood || !dirty} onClick={submit}>{t(done ? 'flow.pre.update' : 'flow.pre.save')}</Btn>
      </div>
    </Card>
  );
}
