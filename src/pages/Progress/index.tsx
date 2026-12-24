import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { nanoid } from 'nanoid';
import { useTranslation } from '../../i18n/i18n';
import { routineText } from '../../i18n/labels';
import { localDateKey, shiftDateKey } from '../../utils/dates';
import { useFilteredTrades, getWinRate, getCumulativePnL, type Trade } from '../../store/tradeStore';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useRoutineStore, TEMPLATES, SUGGESTED_HABITS, type Habit } from '../../store/routineStore';
import { useUserNotes } from '../../store/notebookStore';
import { celebrateRoutineComplete, celebrateStreakMilestone } from '../../utils/milestones';
import { computeStreaks, detectStreakEvents, STREAK_KEYS, type StreakInfo } from '../../utils/streaks';
import { ProLock } from '../../components/UI/ProLock';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { useToast } from '../../components/UI/ToastProvider';
import { ProgressHeatmap } from '../../components/Progress/ProgressHeatmap';
import { Bar, Btn, Card, CardHeader, Check, Input, Modal, ModalHead, Select } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { fmtMoney } from '../Dashboard/format';
import './progress.css';

type GoalType = 'pnl' | 'winrate' | 'maxops' | 'streak';
interface Goal { id: string; type: GoalType; label: string; target: number }
const GOAL_TYPES: GoalType[] = ['pnl', 'winrate', 'maxops', 'streak'];
const MAX_HABITS = 15;
function loadGoals(u: string): Goal[] { try { return JSON.parse(localStorage.getItem(`trace_goals_${u}`) || '[]'); } catch { return []; } }

export default function Progress() {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id) ?? 'anon';
  const trades = useFilteredTrades();
  const notes = useUserNotes();
  const { push } = useToast();
  const { routine, completions, setRoutine, toggleHabit } = useRoutineStore();
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const notifyStreak = useSettingsStore(s => s.notifyStreak);
  const sym = useSettingsStore(s => s.currencySymbol);
  const [modal, setModal] = useState<'tpl' | 'new' | 'edit' | null>(null);
  const [goals, setGoals] = useState<Goal[]>(() => loadGoals(userId));
  const [adding, setAdding] = useState(false);
  useEffect(() => { localStorage.setItem(`trace_goals_${userId}`, JSON.stringify(goals)); }, [goals, userId]);

  const streaks = useMemo(() => computeStreaks({ routine, completions, trades, notes, dailyLossLimit }), [routine, completions, trades, notes, dailyLossLimit]);
  const current = streaks.routine.current;
  const insights = useMemo(() => buildInsights(t, trades, current, sym), [t, trades, current, sym]);

  // A streak that reaches a milestone, sets a record or breaks is announced once.
  useEffect(() => {
    for (const ev of detectStreakEvents(streaks)) {
      if (notifyStreak) push({ kind: ev.kind === 'broken' ? 'info' : 'success', title: ev.kind === 'milestone' ? t(`pg.ev.${ev.value}`) : t(`pg.ev.${ev.kind}`, { n: ev.value }), description: t(`pg.streak.${ev.key}`) });
      if (ev.kind !== 'broken') celebrateStreakMilestone(ev.key, streaks[ev.key].current);
    }
  }, [streaks, notifyStreak, push, t]);

  const create = (name: string, habits: string[]) => { setRoutine(name, habits); setModal(null); push({ kind: 'success', text: t('pg.m.ok') }); };
  const modals = (
    <>
      <Modal open={modal === 'tpl'} onClose={() => setModal(null)} label={t('pg.m.tpl')} width={620} className="n-modal--tall">
        <ModalHead title={t('pg.m.tpl')} onClose={() => setModal(null)} closeLabel={t('lbl.close')} />
        <div className="n-modal__body pg-tpls">
          {TEMPLATES.map(x => (
            <article key={x.id} className="n-inner">
              <div className="n-sp"><h3 className="n-card-title">{routineText(t, x.title)}</h3><Btn size="sm" onClick={() => create(routineText(t, x.title), x.habits.map(h => routineText(t, h)))}>{t('pg.m.use')}</Btn></div>
              <p className="n-mut-card">{routineText(t, x.description)}</p>
              <ul>{x.habits.slice(0, 3).map(h => <li key={h}>{routineText(t, h)}</li>)}{x.habits.length > 3 && <li className="n-pos">{t('pg.m.plus', { n: x.habits.length - 3 })}</li>}</ul>
            </article>
          ))}
        </div>
      </Modal>
      <Modal open={modal === 'new'} onClose={() => setModal(null)} label={t('pg.m.own')} width={540} className="n-modal--tall">
        <RoutineForm title={t('pg.m.own')} name={t('pg.m.def')} habits={[{ id: 'first', text: '' }]} ideas onClose={() => setModal(null)} onSave={(n, h) => create(n, h.map(x => x.text))} />
      </Modal>
      {routine && (
        <Modal open={modal === 'edit'} onClose={() => setModal(null)} label={t('pg.edit')} width={540} className="n-modal--tall">
          <EditRoutine onClose={() => setModal(null)} />
        </Modal>
      )}
    </>
  );

  if (!routine) {
    const path = (icon: 'flow' | 'plus', title: string, text: string, cta: string, go: () => void, i: number) => (
      <Card span={6} index={i} className="pg-path"><span className="n-empty__icon"><Icon name={icon} size={22} /></span><h2 className="n-card-title">{title}</h2><p className="n-mut-card">{text}</p><Btn variant={i === 2 ? 'primary' : 'secondary'} onClick={go}>{cta}</Btn></Card>
    );
    return (
      <div className="pg-start">
        <div className="pg-start__t n-scrim"><h2>{t('pg.introT')}</h2><p className="n-mut">{t('pg.introD')}</p></div>
        <div className="n-grid">
          {path('flow', t('pg.tplT'), t('pg.tplD'), t('pg.tplGo'), () => setModal('tpl'), 2)}
          {path('plus', t('pg.ownT'), t('pg.ownD'), t('pg.ownGo'), () => setModal('new'), 3)}
        </div>
        {modals}
      </div>
    );
  }

  const today = localDateKey();
  const done = new Set(completions[today] ?? []);
  const n = routine.habits.length, nDone = routine.habits.filter(h => done.has(h.id)).length;
  const toggle = (id: string) => {
    toggleHabit(today, id);
    const now = useRoutineStore.getState().completions[today] ?? [];
    if (n > 0 && routine.habits.every(h => now.includes(h.id))) celebrateRoutineComplete(today);
  };

  return (
    <div className="pg">
      <Card as="section" index={1} aria-label={t('pg.today')}>
        <CardHeader title={<>{t('pg.today')} <span className="n-mut-card pg-name">{routineText(t, routine.name)}</span></>} aside={<button type="button" className="n-link" onClick={() => setModal('edit')}>{t('pg.edit')}</button>} />
        <div className="pg-prog"><Bar pct={n ? (nDone / n) * 100 : 0} /><b>{t('pg.doneOf', { d: nDone, n })}</b></div>
        <div className="pg-habits" data-two={n > 5 || undefined}>
          {routine.habits.map(h => <button key={h.id} type="button" role="checkbox" aria-checked={done.has(h.id)} onClick={() => toggle(h.id)}><Check on={done.has(h.id)} /><span>{routineText(t, h.text)}</span></button>)}
        </div>
        {n > 0 && nDone === n && <p className="pg-perfect" role="status"><b className="n-pos">{t('pg.perfect')}</b> <span className="n-mut-card">{t('pg.perfectText', { count: current })}</span></p>}
      </Card>

      <ProLock feature={t('pg.lock')} description={t('pg.lockText')}>
        <div className="pg">
          <Card index={2} className="pg-streaks">{STREAK_KEYS.map((k, i) => <Streak key={k} name={t(`pg.streak.${k}`)} info={streaks[k]} index={i} />)}</Card>
          <ProgressHeatmap index={3} />
          <div className="n-grid">
            <Card as="section" span={insights.length ? 7 : 12} index={4} aria-label={t('pg.goals')}>
              <CardHeader title={t('pg.goals')} aside={<Btn variant="ghost" size="sm" aria-expanded={adding} onClick={() => setAdding(v => !v)}><Icon name="plus" size={16} />{t('pg.addGoal')}</Btn>} />
              {adding && <GoalForm onAdd={g => { setGoals(gs => [...gs, g]); setAdding(false); push({ kind: 'success', text: t('pg.goalOk') }); }} />}
              {goals.length === 0 && !adding && <p className="n-mut-card pg-gap">{t('pg.noGoals')}</p>}
              {goals.map(g => <GoalRow key={g.id} goal={g} trades={trades} streak={current} onDelete={() => { setGoals(gs => gs.filter(x => x.id !== g.id)); push({ kind: 'success', text: t('pg.goalRm') }); }} />)}
            </Card>
            {insights.length > 0 && (
              <Card as="section" span={5} index={5} aria-label={t('pg.ins')}>
                <CardHeader title={t('pg.ins')} />
                {insights.map(x => <div key={x.title} className="pg-ins"><span className="n-empty__icon"><Icon name={x.icon} /></span><div><b>{x.title}</b><p className="n-mut-card n-small">{x.desc}</p></div></div>)}
              </Card>
            )}
          </div>
        </div>
      </ProLock>
      {modals}
    </div>
  );
}

function Streak({ name, info, index }: { name: string; info: StreakInfo; index: number }) {
  const { t } = useTranslation();
  return (
    <div>
      <span className="n-mut-card">{name}</span>
      <b className={info.current > 0 ? 'n-pos' : ''}><CountUp value={info.current} format={v => String(Math.round(v))} index={index} /></b>
      <span className="pg-dots" role="img" aria-label={t('pg.last7', { n: info.last7.filter(Boolean).length })}>{info.last7.map((on, i) => <i key={i} data-on={on || undefined} />)}</span>
      <span className="n-mut-card n-small">{t('pg.best', { n: info.best })}</span>
    </div>
  );
}

function RoutineForm({ title, name: initName, habits, ideas, onClose, onSave, onDelete }: { title: string; name: string; habits: Habit[]; ideas?: boolean; onClose: () => void; onSave: (name: string, habits: Habit[]) => void; onDelete?: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(initName);
  const [items, setItems] = useState(habits);
  const clean = items.map(h => ({ ...h, text: h.text.trim() })).filter(h => h.text);
  const add = (text = '') => setItems(it => {
    if (it.length >= MAX_HABITS) return it;
    const empty = text ? it.findIndex(h => !h.text.trim()) : -1;
    return empty >= 0 ? it.map((h, i) => (i === empty ? { ...h, text } : h)) : [...it, { id: nanoid(), text }];
  });
  return (
    <>
      <ModalHead title={title} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body pg-form">
        <div><Input label={t('pg.m.name')} value={name} onChange={e => setName(e.target.value)} /></div>
        <div>
          <span className="n-field-label">{t('pg.m.habits')}</span>
          {items.map((h, i) => (
            <div key={h.id} className="pg-form__row">
              <Input aria-label={t('pg.m.habit', { n: i + 1 })} placeholder={t('pg.m.habit', { n: i + 1 })} value={h.text} onChange={e => setItems(it => it.map(x => (x.id === h.id ? { ...x, text: e.target.value } : x)))} />
              {items.length > 1 && <Btn variant="ghost" icon aria-label={t('pg.m.rm', { n: i + 1 })} onClick={() => setItems(it => it.filter(x => x.id !== h.id))}><Icon name="close" size={16} /></Btn>}
            </div>
          ))}
          {items.length < MAX_HABITS && <button type="button" className="n-link" onClick={() => add()}>{t('pg.m.add')}</button>}
        </div>
        {ideas && <div><span className="n-field-label">{t('pg.m.ideas')}</span><div className="n-chips">{SUGGESTED_HABITS.map(s => { const x = routineText(t, s); return <button key={s} type="button" className="n-chip" onClick={() => add(x)}>{x}</button>; })}</div></div>}
      </div>
      <div className="n-modal__foot">
        {onDelete && <Btn variant="danger" style={{ marginRight: 'auto' }} onClick={onDelete}>{t('pg.m.del')}</Btn>}
        <Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn>
        <Btn disabled={!clean.length} onClick={() => onSave(name.trim() || t('pg.m.def'), clean)}>{t('lbl.save')}</Btn>
      </div>
    </>
  );
}

function EditRoutine({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { push } = useToast();
  const { routine, updateRoutine, clearRoutine } = useRoutineStore();
  const [ask, setAsk] = useState(false);
  if (!routine) return null;
  return (
    <>
      <RoutineForm title={t('pg.edit')} name={routineText(t, routine.name)} habits={routine.habits.map(h => ({ ...h, text: routineText(t, h.text) }))} onClose={onClose} onDelete={() => setAsk(true)}
        onSave={(n, h) => { updateRoutine(n, h); onClose(); push({ kind: 'success', text: t('pg.m.upd') }); }} />
      <ConfirmDialog open={ask} title={t('pg.m.delT')} description={t('pg.m.delD')} confirmText={t('lbl.delete')} destructive onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); onClose(); clearRoutine(); push({ kind: 'success', text: t('pg.m.gone') }); }} />
    </>
  );
}

function GoalForm({ onAdd }: { onAdd: (g: Goal) => void }) {
  const { t } = useTranslation();
  const [type, setType] = useState<GoalType>('pnl');
  const [target, setTarget] = useState('');
  const n = parseFloat(target);
  const label = t('pg.target', { u: t(`pg.u.${type}`) });
  return (
    <form className="pg-goalform" onSubmit={e => { e.preventDefault(); if (n > 0) onAdd({ id: String(Date.now()), type, label: t(`pg.g.${type}`), target: n }); }}>
      <Select aria-label={t('pg.goalType')} value={type} onChange={e => setType(e.target.value as GoalType)}>{GOAL_TYPES.map(g => <option key={g} value={g}>{t(`pg.g.${g}`)}</option>)}</Select>
      <Input type="number" step="any" min="0" aria-label={label} placeholder={label} value={target} onChange={e => setTarget(e.target.value)} />
      <Btn type="submit" disabled={!(n > 0)}>{t('pg.create')}</Btn>
    </form>
  );
}

function GoalRow({ goal, trades, streak, onDelete }: { goal: Goal; trades: Trade[]; streak: number; onDelete: () => void }) {
  const { t } = useTranslation();
  const beCountsAsWin = useSettingsStore(s => s.beCountsAsWin);
  const sym = useSettingsStore(s => s.currencySymbol);
  const current = useMemo(() => {
    const month = trades.filter(x => x.date.startsWith(localDateKey().slice(0, 7)));
    if (goal.type === 'pnl') return getCumulativePnL(month);
    if (goal.type === 'winrate') return getWinRate(trades, beCountsAsWin);
    if (goal.type === 'streak') return streak;
    const byDay: Record<string, number> = {};
    month.forEach(x => { byDay[x.date] = (byDay[x.date] || 0) + 1; });
    return Math.max(0, ...Object.values(byDay));
  }, [goal, trades, streak, beCountsAsWin]);
  const limit = goal.type === 'maxops';
  const over = limit && current > goal.target;
  const pct = Math.max(0, Math.min(100, (current / goal.target) * 100));
  const status = limit ? (over ? 'over' : 'within') : pct >= 100 ? 'done' : pct >= 75 ? 'near' : pct >= 40 ? 'way' : 'far';
  const show = (v: number) => (goal.type === 'pnl' ? fmtMoney(v, sym).replace('+', '') : `${Math.round(v)}${goal.type === 'winrate' ? '%' : ''}`);
  const name = t(`pg.g.${goal.type}`);
  return (
    <div className="pg-goal">
      <div className="n-sp"><span>{name}</span><span className={`n-small ${over ? 'n-neg' : status === 'done' || status === 'within' ? 'n-pos' : 'n-mut-card'}`}>{t(`pg.s.${status}`)}</span></div>
      <div className="pg-prog"><Bar pct={pct} negative={over} /><b>{show(current)} / {show(goal.target)}</b><Btn variant="ghost" size="sm" icon aria-label={t('pg.rmGoal', { v: name })} onClick={onDelete}><Icon name="close" size={14} /></Btn></div>
    </div>
  );
}

function buildInsights(t: TFunction, trades: Trade[], streak: number, sym: string) {
  const out: { icon: 'goal' | 'flame' | 'check'; title: string; desc: string }[] = [];
  const bySetup = new Map<string, Trade[]>();
  for (const x of trades) if (x.setup) bySetup.set(x.setup, [...(bySetup.get(x.setup) ?? []), x]);
  const best = [...bySetup].filter(([, l]) => l.length >= 3).map(([name, l]) => ({ name, n: l.length, wr: (l.filter(x => x.pnl > 0).length / l.length) * 100 })).sort((a, b) => b.wr - a.wr)[0];
  if (best && best.wr >= 60) out.push({ icon: 'goal', title: t('pg.i.setup', { v: best.name }), desc: t('pg.i.setupD', { wr: best.wr.toFixed(0), n: best.n }) });
  const weekAgo = shiftDateKey(localDateKey(), -7);
  const fomo = trades.filter(x => x.errorTags.includes('FOMO') && x.date >= weekAgo);
  if (fomo.length >= 2) out.push({ icon: 'flame', title: t('pg.i.fomo', { n: fomo.length }), desc: t('pg.i.fomoD', { v: fmtMoney(getCumulativePnL(fomo), sym) }) });
  if (streak >= 3) out.push({ icon: 'check', title: t('pg.i.str', { n: streak }), desc: t('pg.i.strD') });
  return out;
}
