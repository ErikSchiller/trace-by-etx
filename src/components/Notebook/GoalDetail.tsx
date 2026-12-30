import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { notebookText } from '../../i18n/labels';
import { useGoalsStore, goalProgress, type Goal, type GoalCategory, type GoalMilestone } from '../../store/goalsStore';
import { maskMoney } from '../../store/privacyStore';
import type { Note } from '../../store/notebookStore';
import { EditableText } from '../../pages/Notebook/NotebookBlocks';
import { ConfirmDialog } from '../UI/ConfirmDialog';
import { Bar, Btn, Card, Check, EmptyState, Input } from '../noche/ui';
import { Icon } from '../noche/icons';
import { CoverBar, CoverImagePicker } from './CoverImagePicker';

const CATS: GoalCategory[] = ['trading', 'financial', 'health', 'personal', 'other'];
export const goalPct = (g: Goal) => Math.round(goalProgress(g) * 100);

export function GoalDetail({ goalId, notes, onOpenNote, onBack }: { goalId: string; notes: Note[]; onOpenNote: (id: string) => void; onBack: () => void }) {
  const { t } = useTranslation();
  const goal = useGoalsStore(s => s.goals.find(g => g.id === goalId));
  const s = useGoalsStore();
  const [coverOpen, setCoverOpen] = useState(false);
  const [del, setDel] = useState(false);
  const back = <Btn variant="ghost" size="sm" onClick={onBack}><Icon name="chevron" size={16} className="n-icon n-rot-l" />{t('nb.goals.back')}</Btn>;
  if (!goal) return <Card className="nb-paper"><div className="nb-bar">{back}</div><EmptyState title={t('nb.goals.gone')} /></Card>;

  const pct = goalPct(goal);
  const cover = goal.cover ?? { type: 'gradient' as const, color: '' };
  const linked = notes.filter(n => goal.linkedNoteIds?.includes(n.id));
  const steps = [...(goal.milestones ?? []), ...(goal.actions ?? [])];

  return (
    <Card as="article" className="nb-paper" index={2} aria-label={notebookText(t, goal.title)}>
      <div className="nb-bar">
        {back}<span />
        <Btn variant="ghost" size="sm" onClick={() => setCoverOpen(true)}>{t('nb.cover.t')}</Btn>
        <Btn variant="ghost" size="sm" icon aria-label={t('nb.goals.delTitle')} onClick={() => setDel(true)}><Icon name="trash" size={16} /></Btn>
      </div>
      <CoverBar cover={cover} onReposition={position => s.updateGoal(goal.id, { cover: { ...cover, position } })} onChange={() => setCoverOpen(true)} onRemove={goal.cover && (() => s.updateGoal(goal.id, { cover: undefined }))} />
      <div className="nb-col">
        <EditableText className="nb-title" value={notebookText(t, goal.title)} onChange={title => s.updateGoal(goal.id, { title })} placeholder={t('nb.goals.untitled')} />
        <div className="n-chips nb-gap" role="group" aria-label={t('nb.goals.catAria')}>
          {CATS.map(c => <button key={c} type="button" className="n-chip" aria-pressed={goal.category === c} onClick={() => s.updateGoal(goal.id, { category: c })}>{t(`nb.goals.cat.${c}`)}</button>)}
        </div>
        <div className="n-inner nb-box">
          <div className="n-sp"><b>{t('nb.goals.progress')}</b><b className="n-pos">{pct}%</b></div>
          <Bar pct={pct} label={`${pct}%`} />
          {goal.type === 'metric' && goal.target != null && (
            <div className="nb-metric"><Input type="number" aria-label={t('nb.goals.current')} value={goal.current ?? 0} onChange={e => s.setCurrent(goal.id, parseFloat(e.target.value) || 0)} /><span className="n-mut-card">/ {/[$€£]/.test(goal.unit ?? '') ? maskMoney(goal.target.toLocaleString('en-US')) : goal.target.toLocaleString('en-US')} {notebookText(t, goal.unit ?? '')}</span></div>
          )}
        </div>
        <Steps title={t('nb.goals.main')} add={t('nb.goals.addMain')} items={goal.milestones} onToggle={id => s.toggleMilestone(goal.id, id)} onDelete={id => s.deleteMilestone(goal.id, id)} onAdd={x => s.addMilestone(goal.id, x)} />
        <Steps title={t('nb.goals.actions')} add={t('nb.goals.addAction')} items={goal.actions} onToggle={id => s.toggleAction(goal.id, id)} onDelete={id => s.deleteAction(goal.id, id)} onAdd={x => s.addAction(goal.id, x)} />
        <div className="nb-side">
          <section className="n-inner nb-box">
            <h3 className="n-card-title">{t('nb.goals.timeline')}</h3>
            {steps.length === 0 && <p className="n-mut-card n-small">{t('nb.goals.noTimeline')}</p>}
            <ol className="nb-line">{steps.map(m => <li key={m.id} data-on={m.completed || undefined}>{notebookText(t, m.label) || '—'}</li>)}</ol>
          </section>
          <section className="n-inner nb-box">
            <h3 className="n-card-title">{t('nb.goals.notes')}</h3>
            {linked.length === 0 && <p className="n-mut-card n-small">{t('nb.goals.noNotes')}</p>}
            {linked.map(n => <button key={n.id} type="button" className="n-link nb-linkrow" onClick={() => onOpenNote(n.id)}><Icon name="note" size={16} /><span className="n-ellipsis">{n.title || t('nb.untitled')}</span></button>)}
          </section>
        </div>
      </div>
      <CoverImagePicker open={coverOpen} recent={[]} onPick={c => { s.updateGoal(goal.id, { cover: c }); setCoverOpen(false); }} onClose={() => setCoverOpen(false)} />
      <ConfirmDialog open={del} title={t('nb.goals.delTitle')} description={t('nb.goals.delText')} confirmText={t('lbl.delete')} destructive onCancel={() => setDel(false)} onConfirm={() => { setDel(false); onBack(); s.deleteGoal(goal.id); }} />
    </Card>
  );
}

function Steps({ title, add, items = [], onToggle, onDelete, onAdd }: { title: string; add: string; items?: GoalMilestone[]; onToggle: (id: string) => void; onDelete: (id: string) => void; onAdd: (label: string) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  return (
    <section className="nb-steps">
      <h3>{title}</h3>
      {items.map(m => {
        const label = notebookText(t, m.label);
        return (
          <div key={m.id} className="nb-step">
            <button type="button" role="checkbox" aria-checked={m.completed} className="nb-step__check" onClick={() => onToggle(m.id)}><Check on={m.completed} /><span>{label}</span></button>
            <Btn variant="ghost" size="sm" icon aria-label={`${t('lbl.delete')}: ${label}`} onClick={() => onDelete(m.id)}><Icon name="close" size={16} /></Btn>
          </div>
        );
      })}
      <form className="nb-addrow" onSubmit={e => { e.preventDefault(); if (text.trim()) { onAdd(text.trim()); setText(''); } }}>
        <Input aria-label={add} placeholder={add} value={text} onChange={e => setText(e.target.value)} />
        <Btn type="submit" variant="ghost" icon aria-label={t('lbl.add')} disabled={!text.trim()}><Icon name="plus" /></Btn>
      </form>
    </section>
  );
}

export function GoalBlockView({ goal, onOpen }: { goal?: Goal; onOpen: () => void }) {
  const { t } = useTranslation();
  if (!goal) return <p className="n-inner nb-embed n-mut-card">{t('nb.goals.gone')}</p>;
  const pct = goalPct(goal);
  return (
    <button type="button" className="n-inner nb-embed" onClick={onOpen}>
      <Icon name="goal" /><span className="nb-embed__t"><b>{notebookText(t, goal.title)}</b><Bar pct={pct} /></span><b className="n-pos">{pct}%</b>
    </button>
  );
}
