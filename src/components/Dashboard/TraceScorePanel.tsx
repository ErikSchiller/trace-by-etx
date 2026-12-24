import { localDateKey } from '../../utils/dates';
import { useMemo, useState } from 'react';
import { RadarChart } from '../Charts/RadarChart';
import type { Trade } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useRoutineStore, dayRatio } from '../../store/routineStore';
import { useUserNotes } from '../../store/notebookStore';
import { getUserTrades } from '../../store/tradeStore';
import { computeStreaks } from '../../utils/streaks';
import { traceBreakdown, type TraceCtx } from '../../utils/traceScore';
import { TraceScoreModal } from '../Modals/TraceScoreModal';
import { useInsightPanel } from '../../store/insightPanelStore';
import { useTranslation } from '../../i18n/i18n';
import { Card, CardHeader } from '../noche/ui';
import { CountUp, useEntryAnimation } from '../noche/motion';
import { Icon } from '../noche/icons';

/** Grade colours come from traceScore; swap the fills for their text-safe tones. */
const TEXT_TONE: Record<string, string> = { '#4f8fff': 'var(--blue-text)', '#6b9fff': 'var(--blue-text)', '#ef4444': 'var(--red-text)', '#f59e0b': 'var(--warning)' };
const whole = (n: number) => String(Math.round(n));

/** 0..1 average routine completion over the last 30 calendar days. */
function useHabitRate(): number {
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  return useMemo(() => {
    if (!routine || routine.habits.length === 0) return 0;
    let sum = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      sum += dayRatio(routine, completions[localDateKey(d)]);
    }
    return sum / 30;
  }, [routine, completions]);
}

export function TraceScorePanel({ trades, prevTrades, index }: { trades: Trade[]; prevTrades?: Trade[] | null; index: number }) {
  const { t } = useTranslation();
  const animate = useEntryAnimation();
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const notes = useUserNotes();
  const habitRate01 = useHabitRate();
  const openInsight = useInsightPanel(s => s.open);
  const [modalOpen, setModalOpen] = useState(false);

  const streaks = useMemo(
    () => computeStreaks({ routine, completions, trades: getUserTrades(), notes, dailyLossLimit }),
    [routine, completions, notes, dailyLossLimit],
  );
  const ctx: TraceCtx = { dailyLossLimit, habitRate01, profitableStreak: streaks.profitable.current };

  const bd = useMemo(() => traceBreakdown(trades, ctx), [trades, ctx]);
  const prevTotal = useMemo(() => (prevTrades && prevTrades.length ? traceBreakdown(prevTrades, ctx).total : null), [prevTrades, ctx]);
  const delta = prevTotal !== null ? bd.total - prevTotal : null;

  const values = bd.dims.map(d => d.score / d.max);
  const labels = bd.dims.map(d => t(`dash.score.dims.${d.key}`, { defaultValue: d.label }));

  return (
    <Card span={4} index={index} as="section" aria-label={t('dash.score.title')} className="dash-score">
      <CardHeader title={t('dash.score.title')} aside={
        <button type="button" className="n-btn n-btn--ghost n-btn--icon n-btn--sm" aria-label={t('dash.score.how')} title={t('dash.score.how')} onClick={() => setModalOpen(true)}>
          <Icon name="help" />
        </button>
      } />
      <RadarChart values={values} labels={labels} animate={animate} onAxisClick={i => openInsight({ type: 'score_dimension', value: bd.dims[i].key, label: bd.dims[i].label })} />
      <p className="n-big dash-score__n"><CountUp value={bd.total} format={whole} index={index} /></p>
      <p style={{ color: TEXT_TONE[bd.grade.color] ?? 'var(--ink)', fontWeight: 600 }}>{t(`dash.score.grade.${bd.grade.label}`, { defaultValue: bd.grade.label })}</p>
      {delta !== null && <p className={`n-small ${delta >= 0 ? 'n-pos' : 'n-neg'}`}>{t('dash.score.delta', { d: `${delta >= 0 ? '+' : ''}${delta}` })}</p>}
      <button type="button" className="n-link" onClick={() => setModalOpen(true)}>{t('dash.score.breakdown')}</button>
      <TraceScoreModal open={modalOpen} onClose={() => setModalOpen(false)} breakdown={bd} />
    </Card>
  );
}

export default TraceScorePanel;
