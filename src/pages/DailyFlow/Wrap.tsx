import { useMemo } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { relTime } from '../../i18n/labels';
import { computeStreak, dayJournalled, useDailyFlowStore, type DayWrapData, type Mood } from '../../store/dailyFlowStore';
import { celebrate } from '../../utils/celebrate';
import { playSound } from '../../utils/sounds';
import { useToast } from '../../components/UI/ToastProvider';
import { Btn, Card, Rating, Textarea } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import type { FlowDraft } from './drafts';
import { StepHead } from './rows';

const MIN = 20;

export function Wrap({ date, saved, draft, patch }: { date: string; saved?: DayWrapData; draft: FlowDraft; patch: (p: Partial<FlowDraft>) => void }) {
  const { t } = useTranslation();
  const saveWrap = useDailyFlowStore(s => s.saveDayWrap);
  const days = useDailyFlowStore(s => s.days);
  const { push } = useToast();
  const streak = useMemo(() => computeStreak(days, dayJournalled, date).current, [days, date]);
  const { reflection, focus, energy } = draft;
  const len = reflection.trim().length;
  const ok = len >= MIN && !!energy;
  const dirty = !saved || saved.reflection !== reflection.trim() || (saved.tomorrowFocus ?? '') !== focus.trim() || saved.energyLevel !== energy;

  const sign = () => {
    if (!ok) return;
    saveWrap(date, { reflection: reflection.trim(), tomorrowFocus: focus.trim() || undefined, energyLevel: energy, signedAt: new Date().toISOString() });
    const s = useDailyFlowStore.getState();
    if (s.isDayFullyComplete(date)) { celebrate('huge'); playSound('success'); }
    push({ kind: 'success', text: t('flow.wrap.toast', { count: s.getJournallingStreak().current }) });
  };

  return (
    <Card span={12} index={5} as="section" id="flow-day_wrap">
      <StepHead title={t('flow.wrap.title')} done={saved && t('flow.status.signed', { when: relTime(t, saved.signedAt) })} />
      <div className="flow-wrap">
        <div>
          <label className="n-field-label" htmlFor="flow-reflection">{t('flow.wrap.reflection')}</label>
          <Textarea id="flow-reflection" rows={5} value={reflection} placeholder={t('flow.wrap.reflectionPh')} onChange={e => patch({ reflection: e.target.value })} />
        </div>
        <div className="flow-wrap__side">
          <div>
            <label className="n-field-label" htmlFor="flow-focus">{t('flow.wrap.focus')} ({t('lbl.optional')})</label>
            <Textarea id="flow-focus" rows={2} className="flow-short" value={focus} placeholder={t('flow.wrap.focusPh')} onChange={e => patch({ focus: e.target.value })} />
          </div>
          <Rating<Mood> value={energy} onChange={v => patch({ energy: v })} label={t('flow.radar.energy')} names={t('lbl.energy', { returnObjects: true }) as unknown as Record<string, string>} />
        </div>
      </div>
      <div className="flow-foot flow-foot--wrap">
        <span className="flow-streak"><b className="n-big"><CountUp value={streak} format={v => String(Math.round(v))} index={5} /></b> <span className="n-mut">{t('flow.wrap.streak', { count: streak })}</span></span>
        {!ok && (len > 0 || !!energy) && <span className="n-mut n-small">{len < MIN ? t('flow.wrap.min', { n: len }) : t('flow.wrap.needEnergy')}</span>}
        <Btn variant={saved && !dirty ? 'secondary' : 'primary'} disabled={!ok || !dirty} onClick={sign}>{t(!saved ? 'flow.wrap.sign' : dirty ? 'flow.wrap.resign' : 'flow.wrap.signed')}</Btn>
      </div>
    </Card>
  );
}
