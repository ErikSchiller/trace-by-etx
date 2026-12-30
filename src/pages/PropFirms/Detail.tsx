import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { shortDate } from '../../i18n/labels';
import { localDateKey, parseDateKey } from '../../utils/dates';
import {
  useUserAccounts, accountTotalCost, accountTotalPayouts, accountNetResult, accountPendingCost,
  computeAccountStatus, effectivePhaseId, phasePayouts, type AccountPhase, type PropFirmAccount,
} from '../../store/propFirmStore';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { ProLock } from '../../components/UI/ProLock';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { Bar, Btn, Card, EmptyState, Segmented } from '../../components/noche/ui';
import { CountUp, Reveal, useEntryAnimation } from '../../components/noche/motion';
import { TradeLine } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { usePageTitle } from '../../hooks/usePageTitle';
import { DeleteAccountDialog, MarkFundedModal, PayoutModal, PayoutRulesModal, ResetModal, StatusConfirm, type StatusAsk } from './AccountModals';
import { PayoutCard } from './payout';
import { usePayouts } from './payoutText';
import { Stepper, accountName, plain, signed } from './shared';
import './prop.css';

type Tab = 'trades' | 'phases' | 'payouts' | 'costs' | 'timeline';
const TABS: Tab[] = ['trades', 'phases', 'payouts', 'costs', 'timeline'];
const newest = (a: Trade, b: Trade) => (b.date + b.time).localeCompare(a.date + a.time);
const when = (x: Trade) => `${shortDate(x.date)}`;

export default function PropFirmDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const account = useUserAccounts().find(a => a.id === id);
  usePageTitle(account ? accountName(account) : t('nav.propFirms'));
  return (
    <ProLock feature={t('pf.lockTitle')} description={t('pf.lockText')}>
      <button type="button" className="n-link pf-back n-scrim" onClick={() => navigate('/prop-firms')}><Icon name="chevron" size={16} className="n-icon n-rot-l" />{t('pf.det.back')}</button>
      {account ? <Account account={account} /> : <Card index={0}><EmptyState icon={<Icon name="prop" size={24} />} title={t('pf.det.missing')} /></Card>}
    </ProLock>
  );
}

function Account({ account: a }: { account: PropFirmAccount }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const all = useUserTrades();
  const [tab, setTab] = useState<Tab>('trades');
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const [act, setAct] = useState<'payout' | 'rules' | 'reset' | 'funded' | 'delete' | StatusAsk | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setAct(null);

  const mine = useMemo(() => all.filter(x => x.accountId === a.id).sort(newest), [all, a.id]);
  const inPhase = useMemo(() => mine.filter(x => effectivePhaseId(x, a) === a.currentPhaseId), [mine, a]);
  const trades = scope === 'current' ? inPhase : mine;
  const equity = trades.reduce((s, x) => s + x.pnl, 0);
  const st = computeAccountStatus(a, inPhase);
  const payout = usePayouts().get(a.id);
  const low = st.ddBufferPct < 0.3;
  const cost = accountTotalCost(a), payouts = accountTotalPayouts(a), net = accountNetResult(a), pending = accountPendingCost(a);
  const closed = a.phase === 'blown' || a.phase === 'expired';
  const isEval = a.phase === 'eval_p1' || a.phase === 'eval_p2';

  const timeline: { date: string; text: string; bad?: boolean }[] = [
    { date: a.purchaseDate, text: t('pf.det.bought') },
    ...a.resets.map(r => ({ date: r.date, text: t('pf.det.resetAt', { v: plain(r.cost) }) })),
    ...(a.fundedDate ? [{ date: a.fundedDate, text: t('pf.det.fundedAt') }] : []),
    ...a.payouts.map(p => ({ date: p.date, text: t('pf.det.payout', { v: plain(p.netAmount) }) })),
    ...(a.closedDate ? [{ date: a.closedDate, text: t('pf.det.closed'), bad: true }] : []),
  ].sort((x, y) => x.date.localeCompare(y.date));

  return (
    <div className="pf-page pf-det">
      <Reveal index={0} className="pf-det__head">
        <div>
          <h1 className="n-title n-scrim">{accountName(a)}{(closed || a.phase === 'passed_pending') && <span className="n-tag" data-tone={closed ? 'loss' : 'win'}>{t(`dash.prop.phase.${a.phase}`)}</span>}</h1>
          <Stepper account={a} />
        </div>
        <div className="pf-det__acts">
          <Btn onClick={() => setAct('payout')}>{t('pf.menu.payout')}</Btn>
          {!payout && !closed && <Btn variant="glass" onClick={() => setAct('rules')}>{t('pf.menu.rules')}</Btn>}
          <Btn variant="glass" onClick={() => setAct('reset')}>{t('pf.menu.reset')}</Btn>
          {isEval && <Btn variant="glass" onClick={() => setAct('passed')}>{t('pf.menu.passed')}</Btn>}
          {(isEval || a.phase === 'passed_pending') && <Btn variant="glass" onClick={() => setAct('funded')}>{t('pf.menu.funded')}</Btn>}
          {!closed && <Btn variant="glass" className="n-neg" onClick={() => setAct('blown')}>{t('pf.menu.blown')}</Btn>}
          <Btn variant="glass" className="n-neg" onClick={() => setAct('delete')}>{t('pf.menu.delete')}</Btn>
        </div>
      </Reveal>

      {a.phases.length > 1 && (
        <Segmented<'current' | 'all'> className="pf-det__scope" aria-label={t('pf.det.scope')} value={scope} onChange={setScope} options={[{ value: 'current', label: t('pf.det.current') }, { value: 'all', label: t('pf.det.all') }]} />
      )}

      <div className="n-grid">
        <Kpi index={1} label={t('pf.det.equity')} tone={equity}><CountUp value={equity} format={signed} index={1} /></Kpi>
        <Kpi index={2} label={t('pf.det.target')} sub={t('pf.det.of', { p: Math.max(0, Math.round(st.progressPct * 100)) })} bar={<Bar pct={st.progressPct * 100} index={2} />}><CountUp value={a.profitTarget} format={plain} index={2} /></Kpi>
        <Kpi index={3} label={t('pf.det.room')} sub={phasePayouts(a).length ? <>{t('pf.det.left', { v: plain(a.maxDrawdown) })}. {t(a.ddAfterPayout ? 'pf.dda.noteSet' : 'pf.dda.note')}{!a.ddAfterPayout && !closed && <> <button type="button" className="n-link n-small" style={{ minHeight: 0 }} onClick={() => setAct('rules')}>{t('pf.dda.set')}</button></>}</> : t('pf.det.left', { v: plain(a.maxDrawdown) })} tone={low ? -1 : undefined} bar={<Bar pct={st.ddBufferPct * 100} negative={low} index={3} />}><CountUp value={Math.max(0, st.ddBuffer)} format={plain} index={3} /></Kpi>
        <Kpi index={4} label={t('pf.det.net')} sub={t('pf.det.netSub', { c: plain(cost), p: plain(payouts) })} tone={net}><CountUp value={net} format={signed} index={4} /></Kpi>
      </div>

      {payout && <PayoutCard status={payout} index={5} onRules={() => setAct('rules')} onPayout={() => setAct('payout')} />}

      <Card index={5} as="section" aria-label={t('pf.det.curve')}>
        <h2 className="n-card-title">{t('pf.det.curve')}</h2>
        {trades.length ? <Curve key={scope} trades={trades} target={a.profitTarget} maxDD={a.maxDrawdown} /> : <p className="n-mut pf-none">{t('pf.det.noTrades')}</p>}
      </Card>

      <Card index={6} as="section" aria-label={t('pf.det.tabsAria')}>
        <Segmented<Tab> inner aria-label={t('pf.det.tabsAria')} value={tab} onChange={setTab} options={TABS.map(v => ({ value: v, label: t(`pf.det.tabs.${v}`) }))} />
        <div className="pf-gap">
          {tab === 'trades' && (trades.length ? trades.map(x => <TradeLine key={x.id} trade={x} symbol="$" when={when(x)} onOpen={() => setOpen(x.id)} />) : <p className="n-mut pf-none">{t('pf.det.noTrades')}</p>)}
          {tab === 'phases' && a.phases.map((p, i) => <PhaseBlock key={p.id} phase={p} n={i + 1} current={p.id === a.currentPhaseId} trades={mine.filter(x => effectivePhaseId(x, a) === p.id)} onOpen={setOpen} />)}
          {tab === 'payouts' && (a.payouts.length ? a.payouts.map(p => (
            <Line key={p.id} date={p.date} text={t(`pf.pay.m.${p.method}`, { defaultValue: p.method })} sub={[t('pf.det.grossSplit', { g: plain(p.grossAmount), s: p.profitSplit }), p.notes].filter(Boolean).join('. ')} value={signed(p.netAmount)} tone="n-pos" />
          )) : <p className="n-mut pf-none">{t('pf.det.noPayouts')}</p>)}
          {tab === 'costs' && (
            <>
              <Line date={a.purchaseDate} text={t('pf.det.evalFee')} value={plain(a.evalFee)} />
              {a.resets.map((r, i) => <Line key={i} date={r.date} text={t('pf.det.reset')} value={plain(r.cost)} />)}
              {a.activationFee > 0 && (a.activationFeePaid
                ? <Line date={a.activationPaidDate} text={t('pf.det.activation')} value={plain(a.activationFee)} />
                : <Line text={t('pf.det.activation')} sub={t('pf.det.pending')} value={`+${plain(pending)}`} tone="n-mut" />)}
              <Line text={t('pf.det.totalPaid')} value={plain(cost)} tone="n-neg" strong />
            </>
          )}
          {tab === 'timeline' && <ol className="pf-time">{timeline.map((e, i) => <li key={i} data-bad={e.bad || undefined}><span>{e.text}</span><span className="n-mut n-small">{shortDate(e.date)}</span></li>)}</ol>}
        </div>
      </Card>

      <PayoutRulesModal account={a} open={act === 'rules'} onClose={close} />
      <PayoutModal accountId={a.id} open={act === 'payout'} onClose={close} />
      <ResetModal accountId={a.id} open={act === 'reset'} onClose={close} />
      <MarkFundedModal account={a} open={act === 'funded'} onClose={close} />
      <StatusConfirm account={a} ask={act === 'blown' || act === 'passed' ? act : null} onClose={close} />
      <DeleteAccountDialog account={a} tradeCount={mine.length} open={act === 'delete'} onClose={close} onDeleted={() => navigate('/prop-firms')} />
      <TradeDetailModal trade={mine.find(x => x.id === open) ?? null} onClose={() => setOpen(null)} />
    </div>
  );
}

function Kpi({ label, sub, tone, bar, index, children }: { label: string; sub?: ReactNode; tone?: number; bar?: ReactNode; index: number; children: ReactNode }) {
  return (
    <Card span={3} index={index} className="pf-kpi">
      <span className="n-mut n-small">{label}</span>
      <b className={`n-big${tone === undefined ? '' : tone >= 0 ? ' n-pos' : ' n-neg'}`}>{children}</b>
      {sub && <span className="n-mut n-small">{sub}</span>}
      {bar}
    </Card>
  );
}

function Line({ date, text, sub, value, tone, strong }: { date?: string; text: string; sub?: string; value: string; tone?: string; strong?: boolean }) {
  return (
    <div className="n-row pf-line">
      <span>{strong ? <b>{text}</b> : text}{(date || sub) && <span className="n-mut n-small">{[date && shortDate(date), sub].filter(Boolean).join('. ')}</span>}</span>
      <b className={tone}>{value}</b>
    </div>
  );
}

function PhaseBlock({ phase: p, n, current, trades, onOpen }: { phase: AccountPhase; n: number; current: boolean; trades: Trade[]; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(current);
  const pnl = trades.reduce((s, x) => s + x.pnl, 0);
  const days = Math.max(0, Math.round((parseDateKey(p.endDate ?? localDateKey()).getTime() - parseDateKey(p.startDate).getTime()) / 86400000));
  const meta = [`${t('pf.det.start')}: ${shortDate(p.startDate)}`, p.endDate && `${t('pf.det.end')}: ${shortDate(p.endDate)}`, t('pf.days', { count: days }), t('jour.nTrades', { count: trades.length }), `${t('pf.det.balance')}: ${plain(p.startBalance)}`].filter(Boolean);
  return (
    <section className="pf-phase">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span><b>{t('pf.det.phaseN', { n, type: t(`dash.prop.phase.${p.type}`) })}</b><span className="n-tag" data-tone={p.status === 'blown' ? 'loss' : p.status === 'expired' ? undefined : 'win'}>{t(`pf.det.status.${p.status}`)}</span></span>
        <b className={pnl >= 0 ? 'n-pos' : 'n-neg'}>{signed(pnl)}</b><Icon name="chevron" size={16} className={`n-icon${open ? ' n-flip' : ''}`} />
        <span className="n-mut n-small pf-phase__meta">{meta.map(m => <span key={String(m)}>{m}</span>)}</span>
      </button>
      {open && (trades.length ? <div className="pf-phase__list">{trades.map(x => <TradeLine key={x.id} trade={x} symbol="$" when={when(x)} onOpen={() => onOpen(x.id)} />)}</div> : <p className="n-mut n-small">{t('pf.det.noPhaseTrades')}</p>)}
    </section>
  );
}

/** Cumulative PnL with the target and drawdown levels drawn as dashed lines. */
function Curve({ trades, target, maxDD }: { trades: Trade[]; target: number; maxDD: number }) {
  const { t } = useTranslation();
  const animate = useEntryAnimation();
  const pts = useMemo(() => { const out = [0]; for (const x of [...trades].sort(newest).reverse()) out.push(out[out.length - 1] + x.pnl); return out; }, [trades]);
  const lo = Math.min(-maxDD, ...pts), hi = Math.max(target, ...pts), range = hi - lo || 1;
  const y = (v: number) => 100 - ((v - lo) / range) * 100;
  const line = pts.map((v, i) => `${((i / (pts.length - 1)) * 100).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <div className="pf-curve" role="img" aria-label={t('pf.det.curveAria', { t: plain(target), d: plain(-maxDD) })} data-anim={animate || undefined} data-neg={last < 0 || undefined}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points={`0,${y(0)} ${line} 100,${y(0)}`} />
        <line className="is-zero" x1="0" x2="100" y1={y(0)} y2={y(0)} />
        <line className="is-target" x1="0" x2="100" y1={y(target)} y2={y(target)} />
        <line className="is-dd" x1="0" x2="100" y1={y(-maxDD)} y2={y(-maxDD)} />
        <polyline points={line} pathLength={1} />
      </svg>
      <span style={{ top: `${y(target)}%` }}>{t('pf.det.target')} {plain(target)}</span>
      <span className="is-dd" style={{ top: `${y(-maxDD)}%` }}>{t('pf.det.floor')} {plain(-maxDD)}</span>
    </div>
  );
}
