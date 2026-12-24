import { useState } from 'react';
import { nanoid } from 'nanoid';
import { useTranslation } from '../../i18n/i18n';
import { relTime, templateLabel } from '../../i18n/labels';
import { useDailyFlowStore, type DisciplineTask } from '../../store/dailyFlowStore';
import { Btn, Card, Check } from '../../components/noche/ui';
import { AddRow, RemoveBtn, StepHead } from './rows';

export function Rules({ date }: { date: string }) {
  const { t } = useTranslation();
  const existing = useDailyFlowStore(s => s.days[date]?.discipline);
  const template = useDailyFlowStore(s => s.defaultDisciplineTasks);
  const save = useDailyFlowStore(s => s.saveDiscipline);
  const updateTemplate = useDailyFlowStore(s => s.updateDefaultDisciplineTasks);
  const [tplSaved, setTplSaved] = useState(false);
  const tasks: DisciplineTask[] = existing?.tasks ?? template.map(x => ({ ...x, done: false }));
  // Every change is saved at once; the step only completes with the button.
  const update = (next: DisciplineTask[]) => { save(date, next, false); setTplSaved(false); };

  return (
    <Card span={5} index={3} as="section" id="flow-discipline" className="flow-col">
      <StepHead title={t('flow.rules.title')} sub={t('flow.rules.sub')} done={existing?.completedAt && t('flow.status.done', { when: relTime(t, existing.completedAt) })} />
      <div className="flow-list">
        {tasks.map(x => {
          const label = templateLabel(t, x.label);
          return (
            <div key={x.id} className="flow-check">
              <button type="button" className="flow-check__full" aria-pressed={x.done} onClick={() => update(tasks.map(y => y.id === x.id ? { ...y, done: !y.done, doneAt: !y.done ? new Date().toISOString() : undefined } : y))}>
                <Check on={x.done} /><span>{label}</span>
              </button>
              <RemoveBtn what={label} onClick={() => update(tasks.filter(y => y.id !== x.id))} />
            </div>
          );
        })}
        {!tasks.length && <p className="n-mut n-small">{t('flow.rules.empty')}</p>}
        <AddRow placeholder={t('flow.rules.add')} onAdd={label => update([...tasks, { id: nanoid(), label, done: false }])} />
      </div>
      <div className="flow-foot">
        <button type="button" className="n-link" onClick={() => { updateTemplate(tasks.map(({ id, label }) => ({ id, label }))); setTplSaved(true); }}>{t(tplSaved ? 'flow.pre.tplSaved' : 'flow.pre.saveTpl')}</button>
        {!existing?.completedAt && <Btn disabled={!tasks.length} onClick={() => save(date, tasks, true)}>{t('flow.rules.finish')}</Btn>}
      </div>
    </Card>
  );
}
