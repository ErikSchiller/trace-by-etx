import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel, shortDate, weekdayName } from '../../i18n/labels';
import { usePageTitle } from '../../hooks/usePageTitle';
import { strategyPath, useStrategies, type StrategyItem } from '../../hooks/useStrategies';
import { useDailyFlowStore, type Grade } from '../../store/dailyFlowStore';
import { useDateRangeStore } from '../../store/dateRangeStore';
import { useFilterStore } from '../../store/filterStore';
import { useSettingsStore } from '../../store/settingsStore';
import { setupKey, useStrategyStore } from '../../store/strategyStore';
import { getCumulativePnL, getProfitFactor, getWinRate, type Trade } from '../../store/tradeStore';
import { RENAMED, countRename, renameSetup } from '../../utils/renameSetup';
import { EquityCurvePanel } from '../../components/Dashboard/EquityCurvePanel';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { Bar, Btn, Card, EmptyState, Input, Modal, ModalHead } from '../../components/noche/ui';
import { Reveal } from '../../components/noche/motion';
import { TradeLine } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { fmtMoney } from '../Dashboard/format';
import { Context, Rules } from './Page';
import { Examples } from './Examples';
import { MIN_GROUP, MIN_TOTAL, averageR } from './shared';
import './strategies.css';

const LATEST = 8;

export default function StrategyDetail() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const list = useStrategies();
  const item = list.find(s => s.key === setupKey(id)) ?? list.find(s => s.page?.id === id);
  usePageTitle(item?.name ?? t('nav.strategies'));
  // A rename, or undoing it, keeps this page open under the other name.
  useEffect(() => {
    const on = (e: Event) => { const { from, to } = (e as CustomEvent<{ from: string; to: string }>).detail; if (setupKey(id) === from) navigate(strategyPath(to), { replace: true }); };
    window.addEventListener(RENAMED, on);
    return () => window.removeEventListener(RENAMED, on);
  }, [id, navigate]);
  return (
    <div className="st">
      <button type="button" className="n-link st-back n-scrim" onClick={() => navigate('/strategies')}><Icon name="chevron" size={16} className="n-icon n-rot-l" />{t('nav.strategies')}</button>
      {item ? <Strategy key={item.key} item={item} keys={list.map(s => s.key)} /> : <Card index={0}><EmptyState icon={<Icon name="goal" size={24} />} title={t('st.missing')} text={t('st.missingText')} /></Card>}
    </div>
  );
}

function Strategy({ item, keys }: { item: StrategyItem; keys: string[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const sym = useSettingsStore(s => s.currencySymbol);
  const { name, page, trades } = item;
  const [open, setOpen] = useState<string | null>(null);
  const [ask, setAsk] = useState<'rename' | 'delete' | null>(null);
  const latest = trades.slice(0, LATEST);
  const seeAll = () => {
    // Really all of them: what the top bar had on would hide some.
    const { clearFilters, setFilters } = useFilterStore.getState();
    clearFilters(); setFilters({ setups: [...new Set(trades.map(x => x.setup))] }); // the filter compares the exact text
    useDateRangeStore.getState().setPreset('all');
    navigate('/trades');
  };
  return (
    <>
      <Reveal index={0} className="st-head">
        <div>
          <h1 className="n-title n-scrim">{name}</h1>
          <p className="n-mut n-scrim">{trades.length ? t('st.sub', { count: trades.length }) : t('st.unused')}{item.spellings.length > 1 && ` ${t('st.also', { v: item.spellings.slice(1).join(', ') })}`}</p>
        </div>
        <div className="st-acts">
          <Btn variant="glass" onClick={() => setAsk('rename')}>{t('st.rename')}</Btn>
          {page && <Btn variant="glass" icon aria-label={t('st.del')} title={t('st.del')} onClick={() => setAsk('delete')}><Icon name="trash" size={16} /></Btn>}
        </div>
      </Reveal>
      <div className="n-grid st-grid">
        <Rules item={item} />
        <Context item={item} />
        {!trades.length ? (
          <Card span={12} index={3}><EmptyState icon={<Icon name="trend" size={24} />} title={t('st.noTrades')} text={t('st.noTradesText', { v: name })} action={<Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('addTrade')}</Btn>} /></Card>
        ) : (
          <>
            <Numbers trades={trades} />
            <EquityCurvePanel trades={trades} currencySymbol={sym} index={5} span={12} />
            <When trades={trades} />
            <Plan trades={trades} />
          </>
        )}
        {(trades.length > 0 || !!page?.examples.length) && <Examples item={item} onOpen={setOpen} />}
        {trades.length > 0 && (
          <Card span={12} index={9} as="section" aria-label={t('st.trades')}>
            <div className="n-sp"><h2 className="n-card-title">{t('st.trades')}</h2><button type="button" className="n-link" onClick={seeAll}>{t('st.seeAll', { count: trades.length })}</button></div>
            <div className="st-trades">{latest.map(x => <TradeLine key={x.id} trade={x} symbol={sym} when={shortDate(x.date)} onOpen={() => setOpen(x.id)} />)}</div>
          </Card>
        )}
      </div>
      <TradeDetailModal trade={trades.find(x => x.id === open) ?? null} onClose={() => setOpen(null)} />
      <Modal open={ask === 'rename'} onClose={() => setAsk(null)} label={t('st.rename')} width={440}><Rename item={item} keys={keys} onClose={() => setAsk(null)} /></Modal>
      <ConfirmDialog open={ask === 'delete'} title={t('st.delT')} description={trades.length ? t('st.delD', { count: trades.length }) : t('st.delD0')} confirmText={t('lbl.delete')} destructive onCancel={() => setAsk(null)}
        onConfirm={() => { useStrategyStore.getState().remove(page!.id); setAsk(null); navigate('/strategies'); }} />
    </>
  );
}

function Rename({ item, keys, onClose }: { item: StrategyItem; keys: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(item.name);
  const [n] = useState(() => countRename(item.key));
  const to = setupKey(name), taken = to !== item.key && keys.includes(to);
  const ok = !!name.trim() && !taken && (name.trim() !== item.name || item.spellings.length > 1);
  const parts = (['trades', 'filters', 'tables', 'widgets'] as const).filter(k => n[k]).map(k => t(`st.ren.${k}`, { count: n[k] }));
  const submit = (e: FormEvent) => { e.preventDefault(); if (!ok) return; onClose(); renameSetup(item.key, name); };
  return (
    <form onSubmit={submit}>
      <ModalHead title={t('st.rename')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="st-new"><Input data-autofocus label={t('st.name')} value={name} maxLength={60} onChange={e => setName(e.target.value)} aria-invalid={taken || undefined} autoComplete="off" /></div>
      <p className={`n-small ${taken ? 'n-neg' : 'n-mut-card'}`} role="status">{taken ? t('st.taken') : parts.length ? t('st.ren.will', { v: parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${t('st.and')} ${parts[parts.length - 1]}` : parts[0] }) : t('st.ren.none')}</p>
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn type="submit" disabled={!ok}>{t('st.rename')}</Btn></div>
    </form>
  );
}

function Numbers({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const beAsWin = useSettingsStore(s => s.beCountsAsWin);
  const pnl = getCumulativePnL(trades), pf = getProfitFactor(trades), r = averageR(trades);
  const cells: [string, string, string?, string?][] = [
    [t('rep.pnl'), fmtMoney(pnl, sym), pnl >= 0 ? 'n-pos' : 'n-neg'],
    [t('rep.wr'), `${Math.round(getWinRate(trades, beAsWin))}%`],
    [t('rep.pf'), isFinite(pf) ? pf.toFixed(2) : '∞'],
    [t('rep.avgR'), r.n ? `${r.r > 0 ? '+' : ''}${r.r.toFixed(2)}R` : '—', undefined, r.n === trades.length ? undefined : r.n ? t('st.rSome', { n: r.n, total: trades.length }) : t('st.rNone')],
    [t('rep.n'), String(trades.length)],
  ];
  return <Card span={12} index={4} as="section" aria-label={t('st.numbers')} className="st-nums">{cells.map(([k, v, cls, sub]) => <div key={k}><b className={`n-big ${cls ?? ''}`}>{v}</b><span className="n-small n-mut-card">{k}</span>{sub && <span className="n-small n-mut-card">{sub}</span>}</div>)}</Card>;
}

/* ── Comparisons ── */
interface Group { id: string; label: string; list: Trade[] }
const mean = (l: Trade[]) => getCumulativePnL(l) / l.length;
const enough = (g: Group) => g.list.length >= MIN_GROUP;

/** Average result of each group. A group with few trades is listed, not judged. */
function Groups({ title, data }: { title: string; data: Group[] }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const beAsWin = useSettingsStore(s => s.beCountsAsWin);
  const max = Math.max(...data.filter(enough).map(g => Math.abs(mean(g.list))), 1);
  return (
    <div className="st-group">
      <h3>{title}</h3>
      {data.map((g, i) => {
        const ok = enough(g), m = mean(g.list);
        return (
          <div key={g.id} className="st-row" data-few={!ok || undefined}>
            <span className="n-sp"><b>{g.label}</b>{ok ? <b className={m >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(m, sym)}</b> : <span className="n-small n-mut-card">{t('st.few')}</span>}</span>
            {ok && <Bar pct={(Math.abs(m) / max) * 100} negative={m < 0} index={i} />}
            <span className="n-small n-mut-card">{t('rep.nOps', { count: g.list.length })}{ok && `, ${t('st.wr', { n: Math.round(getWinRate(g.list, beAsWin)) })}`}</span>
          </div>
        );
      })}
    </div>
  );
}
function split(trades: Trade[], key: (x: Trade) => string, label: (id: string) => string, order: (a: string, b: string) => number): Group[] {
  const m = new Map<string, Trade[]>();
  for (const x of trades) { const k = key(x); const l = m.get(k); if (l) l.push(x); else m.set(k, [x]); }
  return [...m].sort((a, b) => order(a[0], b[0])).map(([id, list]) => ({ id, label: label(id), list }));
}
const SESSION_ORDER = ['asia', 'london', 'premarket', 'new_york'];
const Few = ({ n }: { n: number }) => { const { t } = useTranslation(); return <p className="n-mut-card st-few"><b>{t('st.few')}</b> {t('st.fewText', { n: MIN_TOTAL, count: MIN_TOTAL - n })}</p>; };

function When({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const groups = useMemo(() => {
    const mondayFirst = (d: string) => (+d + 6) % 7;
    return {
      session: split(trades, x => x.session, s => sessionLabel(t, s), (a, b) => SESSION_ORDER.indexOf(a) - SESSION_ORDER.indexOf(b)),
      day: split(trades, x => String(new Date(`${x.date}T00:00:00`).getDay()), d => weekdayName(+d), (a, b) => mondayFirst(a) - mondayFirst(b)),
      hour: split(trades, x => String(parseInt(x.time, 10) || 0), h => `${h.padStart(2, '0')}:00`, (a, b) => +a - +b),
    };
  }, [trades, t]);
  const few = trades.length < MIN_TOTAL;
  // A best one needs something to be compared with, and to be winning.
  const best = few ? [] : Object.values(groups).flatMap(g => { const l = g.filter(enough).sort((a, b) => mean(b.list) - mean(a.list)); return l.length > 1 && mean(l[0].list) > 0 ? [l[0]] : []; });
  return (
    <Card span={12} index={6} as="section" aria-label={t('st.when')}>
      <h2 className="n-card-title">{t('st.when')}</h2>
      <p className="n-mut-card n-small st-sub">{t('st.whenSub')}</p>
      {few ? <Few n={trades.length} /> : (
        <>
          {best.length > 0 && <p className="n-inner st-best">{t('st.best')} {best.map((g, i) => <Fragment key={g.id}>{i > 0 && ' '}<span><b>{g.label}</b> ({fmtMoney(mean(g.list), sym)}){i < best.length - 1 && ' ·'}</span></Fragment>)}</p>}
          <div className="st-three"><Groups title={t('st.session')} data={groups.session} /><Groups title={t('st.weekday')} data={groups.day} /><Groups title={t('st.hour')} data={groups.hour} /></div>
        </>
      )}
    </Card>
  );
}

function Plan({ trades }: { trades: Trade[] }) {
  const { t } = useTranslation();
  const days = useDailyFlowStore(s => s.days);
  const graded = useMemo(() => {
    const g = new Map<string, Grade>();
    for (const d of Object.values(days)) for (const e of d.tradeRecap?.entries ?? []) g.set(e.tradeId, e.grade);
    return g;
  }, [days]);
  const plan = split(trades, x => (x.isPlanBased ? 'yes' : 'no'), k => t(`st.plan.${k}`), (a, b) => b.localeCompare(a));
  const marked = trades.filter(x => graded.has(x.id));
  const grades = split(marked, x => graded.get(x.id)!, g => t('st.grade', { v: g }), (a, b) => a.localeCompare(b));
  return (
    <Card span={12} index={7} as="section" aria-label={t('st.planT')}>
      <h2 className="n-card-title">{t('st.planT')}</h2>
      <p className="n-mut-card n-small st-sub">{t('st.whenSub')}</p>
      {trades.length < MIN_TOTAL ? <Few n={trades.length} /> : (
        <div className="st-two">
          <Groups title={t('st.byPlan')} data={plan} />
          {grades.length ? <Groups title={t('st.byGrade', { n: marked.length, total: trades.length })} data={grades} /> : <div className="st-group"><h3>{t('st.byGrade0')}</h3><p className="n-mut-card st-few">{t('st.noGrades')}</p></div>}
        </div>
      )}
    </Card>
  );
}
