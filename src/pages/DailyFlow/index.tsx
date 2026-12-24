import { useMemo } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { relTime, decimal1 } from '../../i18n/labels';
import { useUserTrades } from '../../store/tradeStore';
import {
  useDailyFlowStore, useDailyFlowDay, localDateKey, stepComplete, stepHandled, stepSkipped,
  STEP_ORDER, type DailyFlowDay, type Grade, type StepId,
} from '../../store/dailyFlowStore';
import { Card } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { RadarChart } from '../../components/Charts/RadarChart';
import { useFlowDraft } from './drafts';
import { PreMarket } from './PreMarket';
import { Rules } from './Rules';
import { Recap } from './Recap';
import { Wrap } from './Wrap';
import './flow.css';

const GRADE_SCORE: Record<Grade, number> = { A: 1, B: .8, C: .6, D: .4, F: .2 };
const ratio = (n: number, of: number) => (of ? n / of : null);

export function DailyFlow() {
  // A new day remounts everything, so no draft leaks into the next date.
  const today = localDateKey();
  return <FlowDay key={today} date={today} />;
}

function FlowDay({ date }: { date: string }) {
  const { t } = useTranslation();
  const day = useDailyFlowDay(date);
  const template = useDailyFlowStore(s => s.defaultChecklist);
  const trades = useUserTrades();
  const todayTrades = useMemo(() => trades.filter(x => x.date === date).sort((a, b) => a.time.localeCompare(b.time)), [trades, date]);

  const [draft, patch] = useFlowDraft(date, () => {
    const pre = day.preMarket && !day.preMarket.skipped ? day.preMarket : undefined;
    return {
      mood: pre?.mood ?? null,
      items: pre?.checklist ?? template.map(i => ({ ...i, checked: false })),
      notes: pre?.notes ?? '',
      reflection: day.dayWrap?.reflection ?? '', focus: day.dayWrap?.tomorrowFocus ?? '', energy: day.dayWrap?.energyLevel ?? null,
    };
  });

  // The radar only uses what the day really records; an axis with nothing yet
  // stays at the centre and is left out of the average.
  const rules = day.discipline?.tasks ?? [];
  const grades = (day.tradeRecap?.entries ?? []).filter(e => todayTrades.some(x => x.id === e.tradeId));
  const checked = draft.items.filter(i => i.checked).length;
  const axes: { key: string; v: number | null }[] = [
    { key: 'mood', v: draft.mood && draft.mood / 5 },
    { key: 'checklist', v: checked ? ratio(checked, draft.items.length) : null },
    { key: 'rules', v: rules.some(r => r.done) ? ratio(rules.filter(r => r.done).length, rules.length) : null },
    { key: 'execution', v: ratio(grades.reduce((s, e) => s + GRADE_SCORE[e.grade], 0), grades.length) },
    { key: 'energy', v: draft.energy && draft.energy / 5 },
  ];
  const rated = axes.filter(a => a.v !== null);
  const score = rated.length ? rated.reduce((s, a) => s + a.v!, 0) / rated.length * 10 : 0;
  const labels = axes.map(a => t(`flow.radar.${a.key}`));

  return (
    <div className="n-grid flow">
      <Steps day={day} tradeIds={todayTrades.map(x => x.id)} />
      <PreMarket date={date} saved={day.preMarket} draft={draft} patch={patch} />
      <Card span={5} index={2} as="section" className="flow-radar" aria-label={t('flow.radar.aria', { list: axes.map((a, i) => `${labels[i]} ${a.v === null ? '-' : decimal1(a.v * 10)}`).join(', ') })}>
        <RadarChart values={axes.map(a => a.v ?? 0)} labels={labels} size={300} morph />
        <b className="n-big flow-radar__n">{rated.length ? <CountUp value={score} format={decimal1} /> : '—'}</b>
        <span className="n-mut n-small">{t(rated.length ? 'flow.radar.caption' : 'flow.radar.empty')}</span>
      </Card>
      <Rules date={date} />
      <Recap date={date} trades={todayTrades} />
      <Wrap date={date} saved={day.dayWrap} draft={draft} patch={patch} />
    </div>
  );
}

function Steps({ day, tradeIds }: { day: DailyFlowDay; tradeIds: string[] }) {
  const { t } = useTranslation();
  const next = STEP_ORDER.find(s => !stepHandled(day, s));
  const status = (s: StepId): string => {
    if (stepSkipped(day, s)) return t('flow.status.skipped');
    const done = (iso?: string) => t('flow.status.done', { when: iso ? relTime(t, iso) : '' }).trim();
    if (s === 'discipline') {
      const tasks = day.discipline?.tasks ?? [];
      const n = t('flow.status.rules', { done: tasks.filter(x => x.done).length, total: tasks.length });
      if (stepComplete(day, s)) return `${done(day.discipline?.completedAt)} · ${n}`;
      if (tasks.length) return n;
    } else if (s === 'trade_recap') {
      const graded = (day.tradeRecap?.entries ?? []).filter(e => tradeIds.includes(e.tradeId)).length;
      const n = tradeIds.length ? t('flow.status.graded', { done: graded, total: tradeIds.length }) : t('flow.status.noTrades');
      return stepComplete(day, s) ? `${done(day.tradeRecap?.completedAt)} · ${n}` : n;
    } else if (stepComplete(day, s)) {
      return s === 'day_wrap' ? t('flow.status.signed', { when: relTime(t, day.dayWrap!.signedAt) }) : done(day.preMarket?.completedAt);
    }
    return t(s === next ? 'flow.status.next' : 'flow.status.none');
  };
  return (
    <Card span={12} index={0} as="section" className="flow-steps">
      {STEP_ORDER.map(s => (
        <button key={s} type="button" data-done={stepComplete(day, s) || undefined} data-skipped={stepSkipped(day, s) || undefined} aria-current={s === next ? 'step' : undefined}
          onClick={() => document.getElementById(`flow-${s}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
          <b>{t(`dash.flow.steps.${s}`)}</b>
          <span className="n-mut n-small">{status(s)}</span>
        </button>
      ))}
    </Card>
  );
}

export default DailyFlow;
