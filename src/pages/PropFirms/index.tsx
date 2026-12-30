import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth } from '../../i18n/labels';
import {
  useUserAccounts,
  getActiveAccounts, getPastAccounts, getTotalInvested, getTotalPayouts, getNetPnL,
  getPassRate, getAvgDaysToFund, getAccountsByFirm, getPendingActivation,
  accountTotalCost, accountTotalPayouts, accountNetResult, accountPendingCost,
  computeAccountStatus, effectivePhaseId, currentPhase, type PayoutStatus, type PropFirmAccount,
} from '../../store/propFirmStore';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { ProLock } from '../../components/UI/ProLock';
import { Bar, Btn, Card, EmptyState, Ring } from '../../components/noche/ui';
import { CountUp, Reveal } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { AddAccountModal, DeleteAccountDialog, MarkFundedModal, PayoutModal, PayoutRulesModal, ResetModal, StatusConfirm, type StatusAsk } from './AccountModals';
import { AffiliateCodeCard } from './AffiliateCode';
import { PayoutLine } from './payout';
import { usePayouts } from './payoutText';
import { Stepper, accountName, plain, signed, sizeK } from './shared';
import './prop.css';

export default function PropFirms() {
  const { t } = useTranslation();
  const accounts = useUserAccounts();
  const trades = useUserTrades();
  const [addOpen, setAddOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<PropFirmAccount | null>(null);

  const active = getActiveAccounts(accounts);
  const past = getPastAccounts(accounts);
  const pending = getPendingActivation(accounts);
  const invested = getTotalInvested(accounts), payouts = getTotalPayouts(accounts), net = getNetPnL(accounts);
  const pass = getPassRate(accounts), days = getAvgDaysToFund(accounts), byFirm = getAccountsByFirm(accounts);
  const byAccount = useMemo(() => {
    const m = new Map<string, Trade[]>();
    for (const tr of trades) if (tr.accountId) m.set(tr.accountId, [...(m.get(tr.accountId) ?? []), tr]);
    return m;
  }, [trades]);
  const payoutOf = usePayouts();
  const readyCount = active.filter(a => payoutOf.get(a.id)?.state === 'ready').length;
  const firms = [...new Set(accounts.map(a => a.firm))];
  const nDays = (n: number) => t('pf.days', { count: n });

  return (
    <ProLock feature={t('pf.lockTitle')} description={t('pf.lockText')}>
      {accounts.length === 0 ? (
        <Card index={1}><EmptyState icon={<Icon name="prop" size={24} />} title={t('pf.emptyTitle')} text={t('pf.emptyText')} action={<Btn onClick={() => setAddOpen(true)}>{t('pf.add')}</Btn>} /></Card>
      ) : (
        <div className="pf-page">
          <Reveal index={1} className="pf-totals">
            <Total label={t('pf.invested')} sub={`${t('pf.nAccounts', { count: accounts.length })}, ${t('pf.nFirms', { count: firms.length })}`}
              extra={pending.count > 0 ? t('pf.pending', { v: plain(pending.total), n: t('pf.nAccounts', { count: pending.count }) }) : undefined}><CountUp value={invested} format={plain} index={1} /></Total>
            <Total label={t('pf.payouts')}><CountUp value={payouts} format={plain} index={2} /></Total>
            <Total label={t('pf.net')}><CountUp value={net} format={signed} index={3} /></Total>
            <Total label={t('pf.roi')}>{invested ? <CountUp value={(net / invested) * 100} format={n => `${Math.round(n)}%`} index={4} /> : '—'}</Total>
          </Reveal>

          {readyCount > 0 && <Reveal index={2} className="n-card pf-top" role="status"><Icon name="money" /><p><b>{t('pf.po.top', { count: readyCount })}</b><span className="n-mut n-small">{t('pf.po.note')}</span></p></Reveal>}

          <section aria-label={t('pf.active')}>
            <Reveal index={2} className="n-sp pf-sect"><h2 className="n-card-title n-scrim">{t('pf.active')}<span className="pf-count">{active.length}</span></h2><Btn onClick={() => setAddOpen(true)}><Icon name="plus" />{t('pf.add')}</Btn></Reveal>
            <div className="n-grid pf-cards">
              {active.map((a, i) => <AccountCard key={a.id} account={a} trades={byAccount.get(a.id) ?? []} payout={payoutOf.get(a.id)} index={i + 3} wide={active.length <= 2 || active.length === 4} flat={active.length > 6} onEdit={() => setEditAccount(a)} />)}
            </div>
          </section>

          {firms.map(f => <AffiliateCodeCard key={f} firm={f} />)}

          <div className="n-grid">
            <Card span={8} index={7} as="section" aria-label={t('pf.byFirm')}>
              <h2 className="n-card-title">{t('pf.byFirm')}</h2>
              <div className="n-scroll">
                <table className="n-table">
                  <thead><tr>{(['firm', 'accounts', 'invested', 'payouts', 'net', 'roi'] as const).map(c => <th key={c} scope="col">{t(`pf.col.${c}`)}</th>)}</tr></thead>
                  <tbody>
                    {byFirm.map(f => (
                      <tr key={f.firm}>
                        <th scope="row">{f.firm}</th><td>{f.count}</td><td>{plain(f.invested)}</td><td>{plain(f.payouts)}</td>
                        <td className={f.net >= 0 ? 'n-pos' : 'n-neg'}><b>{signed(f.net)}</b></td><td className={f.roi >= 0 ? 'n-pos' : 'n-neg'}>{Math.round(f.roi)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card span={4} index={8} as="section" aria-label={t('pf.evals')}>
              <h2 className="n-card-title">{t('pf.evals')}</h2>
              <div className="pf-stat"><Ring value={pass.rate} size={56} /><div><b className="n-big">{pass.total ? `${Math.round(pass.rate)}%` : '—'}</b><span className="n-mut n-small">{t('pf.pass')}. {t('pf.passSub', { n: pass.passed, total: pass.total })}</span></div></div>
              <div className="pf-stat"><span className="pf-stat__icon"><Icon name="calendar" size={24} /></span><div><b className="n-big">{accounts.some(a => a.fundedDate) ? nDays(days.mean) : '—'}</b><span className="n-mut n-small">{t('pf.time')}{accounts.some(a => a.fundedDate) ? `. ${t('pf.median', { v: nDays(days.median) })}` : ''}</span></div></div>
            </Card>
          </div>

          {past.length > 0 && (
            <Card index={9} as="section" aria-label={t('pf.past')}>
              <h2 className="n-card-title">{t('pf.past')}</h2>
              <div className="pf-gap">{past.map(a => <PastRow key={a.id} account={a} trades={(byAccount.get(a.id) ?? []).length} onEdit={() => setEditAccount(a)} />)}</div>
            </Card>
          )}
        </div>
      )}
      <AddAccountModal open={addOpen || !!editAccount} editAccount={editAccount} onClose={() => { setAddOpen(false); setEditAccount(null); }} />
    </ProLock>
  );
}

function Total({ label, sub, extra, children }: { label: string; sub?: string; extra?: string; children: ReactNode }) {
  return <div className="n-scrim"><b className="n-big">{children}</b><span>{label}</span>{sub && <span className="n-mut n-small">{sub}</span>}{extra && <span className="n-mut n-small">{extra}</span>}</div>;
}

type Act = 'edit' | 'rules' | 'payout' | 'reset' | 'funded' | 'delete' | StatusAsk;

/** "…" menu of an account. Closes on Escape, outside click or after choosing. */
function Menu({ name, items, open, setOpen, onPick }: { name: string; items: Act[]; open: boolean; setOpen: (o: boolean) => void; onPick: (a: Act) => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open, setOpen]);
  return (
    <div ref={ref} className="pf-menu">
      <Btn variant="ghost" icon aria-label={t('pf.options', { name })} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="more" /></Btn>
      {open && (
        <div className="n-pop" role="menu">
          {items.map(a => <button key={a} type="button" role="menuitem" className={`n-pop__item${a === 'delete' || a === 'blown' ? ' n-pop__item--danger' : ''}`} onClick={() => { setOpen(false); onPick(a); }}>{t(`pf.menu.${a === 'p2' ? 'toP2' : a}`)}</button>)}
        </div>
      )}
    </div>
  );
}

function AccountCard({ account: a, trades, payout, index, flat, wide, onEdit }: { account: PropFirmAccount; trades: Trade[]; payout?: PayoutStatus; index: number; flat: boolean; wide: boolean; onEdit: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [act, setAct] = useState<Act | null>(null);
  const close = () => setAct(null);

  // Only the current phase counts: it starts fresh after funding or a reset.
  const inPhase = trades.filter(x => effectivePhaseId(x, a) === a.currentPhaseId);
  const st = computeAccountStatus(a, inPhase);
  const cur = currentPhase(a);
  const isEval = a.phase === 'eval_p1' || a.phase === 'eval_p2';
  const low = st.ddBufferPct < 0.3;
  const pending = accountPendingCost(a), paidOut = accountTotalPayouts(a);
  const items: Act[] = ['edit', 'rules', 'payout', 'reset', ...(a.phase === 'eval_p1' ? ['p2' as const] : []), ...(isEval || a.phase === 'passed_pending' ? ['funded' as const] : []), 'expired', 'blown', 'delete'];
  const line = a.phase === 'passed_pending' ? t('pf.waiting') : a.phase === 'funded' ? t('pf.sinceFunded', { date: dayMonth(a.fundedDate ?? cur?.startDate ?? a.purchaseDate) }) : st.targetReached ? t('pf.reached') : t('pf.ofTarget', { v: plain(a.profitTarget) });

  return (
    <Card span={wide ? 6 : 4} index={index} flat={flat} as="article" aria-label={accountName(a)} className={menu ? 'pf-card is-open' : 'pf-card'}>
      <div className="n-sp">
        <h3 className="pf-card__name">{a.firm}<span className="n-tag">{sizeK(a.accountSize)}</span></h3>
        <Menu name={accountName(a)} items={items} open={menu} setOpen={setMenu} onPick={x => (x === 'edit' ? onEdit() : setAct(x))} />
      </div>
      <Stepper account={a} />
      <b className={`n-big pf-card__pnl ${st.pnl >= 0 ? 'n-pos' : 'n-neg'}`}><CountUp value={st.pnl} format={signed} index={index} /></b>
      <p className="n-mut n-small pf-card__line">{line}</p>
      {payout && <PayoutLine status={payout} onRules={() => setAct('rules')} />}

      <div className="n-sp n-small"><span className="n-mut">{t('pf.target')}</span><b>{Math.max(0, Math.round(st.progressPct * 100))}%</b></div>
      <Bar pct={st.progressPct * 100} index={index} />
      <div className="n-sp n-small pf-card__dd"><span className="n-mut">{t('pf.room')}</span><b className={low ? 'n-neg' : undefined}>{plain(Math.max(0, st.ddBuffer))}</b></div>
      <Bar pct={st.ddBufferPct * 100} negative={low} index={index} />

      <dl className="pf-facts">
        {paidOut > 0 && <div><dt>{t('pf.collected')}</dt><dd className="n-pos">{plain(paidOut)}</dd></div>}
        {cur && <div><dt>{t('pf.since')}</dt><dd>{dayMonth(cur.startDate)}</dd></div>}
        <div><dt>{t('pf.trades')}</dt><dd>{inPhase.length}</dd></div>
        <div><dt>{t('pf.consistency')}</dt><dd>{a.consistencyRule ? t('pf.max', { n: a.consistencyRule }) : '—'}</dd></div>
        <div><dt>{t('pf.cost')}</dt><dd>{plain(accountTotalCost(a))}{pending > 0 && <small>{t('pf.afterEval', { v: plain(pending) })}</small>}</dd></div>
      </dl>
      <Btn variant="ghost" block onClick={() => navigate(`/prop-firms/${a.id}`)} aria-label={`${t('pf.details')}: ${accountName(a)}`}>{t('pf.details')}</Btn>

      <PayoutRulesModal account={a} open={act === 'rules'} onClose={close} />
      <PayoutModal accountId={a.id} open={act === 'payout'} onClose={close} />
      <ResetModal accountId={a.id} open={act === 'reset'} onClose={close} />
      <MarkFundedModal account={a} open={act === 'funded'} onClose={close} />
      <DeleteAccountDialog account={a} tradeCount={trades.length} open={act === 'delete'} onClose={close} />
      <StatusConfirm account={a} ask={act === 'p2' || act === 'blown' || act === 'expired' ? act : null} onClose={close} />
    </Card>
  );
}

function PastRow({ account: a, trades, onEdit }: { account: PropFirmAccount; trades: number; onEdit: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [del, setDel] = useState(false);
  const net = accountNetResult(a);
  return (
    <div className="n-row pf-past">
      <button type="button" className="pf-past__main" onClick={() => navigate(`/prop-firms/${a.id}`)}>
        <b>{accountName(a)}</b><span className="n-tag" data-tone={a.phase === 'blown' ? 'loss' : undefined}>{t(`dash.prop.phase.${a.phase}`)}</span>
        <span className="n-mut n-small">{t('pf.det.netSub', { c: plain(accountTotalCost(a)), p: plain(accountTotalPayouts(a)) })}</span>
        <b className={`pf-past__net ${net >= 0 ? 'n-pos' : 'n-neg'}`}>{signed(net)}</b>
      </button>
      <Menu name={accountName(a)} items={['edit', 'delete']} open={menu} setOpen={setMenu} onPick={x => (x === 'edit' ? onEdit() : setDel(true))} />
      <DeleteAccountDialog account={a} tradeCount={trades} open={del} onClose={() => setDel(false)} />
    </div>
  );
}
