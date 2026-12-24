import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { localDateKey } from '../../utils/dates';
import { usePropFirmStore, accountTotalCost, accountTotalPayouts, type DrawdownType, type Phase, type PropFirmAccount } from '../../store/propFirmStore';
import { PROP_FIRM_PRESETS, FIRMS, presetsForFirm } from '../../config/propFirmPresets';
import { useToast } from '../../components/UI/ToastProvider';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { Btn, Input, Modal, ModalHead, Segmented, Select, Textarea } from '../../components/noche/ui';
import { celebrateEvalPassed } from '../../utils/milestones';
import { AffiliatePill } from './AffiliateCode';
import { accountName, plain } from './shared';

const num = (s: string) => parseFloat(s) || 0;

function Num({ label, value, set, hint, ...rest }: { label: string; value: string; set: (v: string) => void; hint?: string; 'data-autofocus'?: boolean }) {
  return (
    <div>
      <Input label={label} type="number" step="any" inputMode="decimal" value={value} onChange={e => set(e.target.value)} {...rest} />
      {hint && <p className="n-mut-card n-small pf-hint">{hint}</p>}
    </div>
  );
}

/** The form lives inside the modal, so each opening starts from fresh values. */
function FormModal({ open, onClose, title, width = 480, submit, children, onSubmit }: { open: boolean; onClose: () => void; title: string; width?: number; submit: string; children: ReactNode; onSubmit: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <Modal open={open} onClose={onClose} label={title} width={width} className="n-modal--tall">
      <ModalHead title={title} onClose={onClose} closeLabel={t('lbl.close')} />
      <form id={id} className="n-modal__body pf-form" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); e.stopPropagation(); onSubmit(); }}>{children}</form>
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn type="submit" form={id}>{submit}</Btn></div>
    </Modal>
  );
}

/** Remounts its content every time it opens, and keeps it while it closes. */
function useOpenings(open: boolean) {
  const [s, set] = useState({ open, n: 0 });
  if (s.open !== open) set({ open, n: s.n + (open ? 1 : 0) });
  return s.n;
}

interface P { open: boolean; onClose: () => void }

/* ── Add / edit ── */
export function AddAccountModal(p: P & { editAccount?: PropFirmAccount | null }) {
  const n = useOpenings(p.open);
  const [acc, setAcc] = useState(p.editAccount);
  if (p.open && acc !== p.editAccount) setAcc(p.editAccount);
  return <AddForm key={n} open={p.open} onClose={p.onClose} account={acc ?? null} />;
}

function AddForm({ open, onClose, account }: P & { account: PropFirmAccount | null }) {
  const { t } = useTranslation();
  const addAccount = usePropFirmStore(s => s.addAccount);
  const updateAccount = usePropFirmStore(s => s.updateAccount);
  const { push } = useToast();
  const known = !account || FIRMS.includes(account.firm);
  const [firm, setFirm] = useState(account ? (known ? account.firm : 'Otro') : 'TopStep');
  const [customFirm, setCustomFirm] = useState(known ? '' : account!.firm);
  const [presetKey, setPresetKey] = useState('');
  // Editing keeps the exact phase (Phase 2, blown…) unless another one is picked.
  const [phase, setPhase] = useState<Phase>(account?.phase ?? 'eval_p1');
  const [purchaseDate, setPurchaseDate] = useState(account?.purchaseDate ?? localDateKey());
  const [size, setSize] = useState(String(account?.accountSize ?? 50000));
  const [evalFee, setEvalFee] = useState(String(account?.evalFee ?? 0));
  const [activationFee, setActivationFee] = useState(String(account?.activationFee ?? 0));
  const [target, setTarget] = useState(String(account?.profitTarget ?? 3000));
  const [dd, setDd] = useState(String(account?.maxDrawdown ?? 2000));
  const [ddType, setDdType] = useState<DrawdownType>(account?.drawdownType ?? 'trailing');
  const presets = firm === 'Otro' ? [] : presetsForFirm(firm);
  const isEval = phase === 'eval_p1' || phase === 'eval_p2';

  const applyPreset = (key: string) => {
    setPresetKey(key);
    const q = PROP_FIRM_PRESETS[key];
    if (!q) return;
    setSize(String(q.accountSize)); setEvalFee(String(q.evalFee)); setActivationFee(String(q.activationFee));
    setTarget(String(q.profitTarget)); setDd(String(q.maxDrawdown)); setDdType(q.drawdownType);
  };
  const save = () => {
    const data = {
      firm: firm === 'Otro' ? (customFirm.trim() || 'Personalizado') : firm, accountSize: num(size), phase, purchaseDate: purchaseDate || localDateKey(),
      profitTarget: num(target), maxDrawdown: num(dd), drawdownType: ddType, evalFee: num(evalFee), activationFee: num(activationFee),
    };
    if (account) updateAccount(account.id, data); else addAccount({ ...data, minDays: 0 });
    push({ kind: 'success', text: t(account ? 'pf.done.saved' : 'pf.done.created') });
    onClose();
  };

  return (
    <FormModal open={open} onClose={onClose} title={t(account ? 'pf.form.edit' : 'pf.form.add')} width={560} submit={t(account ? 'tm.saveEdit' : 'pf.form.create')} onSubmit={save}>
      <div>
        <span className="n-field-label">{t('pf.form.firm')}</span>
        <div className="n-chips" role="group" aria-label={t('pf.form.firm')}>
          {FIRMS.map(f => <button key={f} type="button" className="n-chip" aria-pressed={firm === f} onClick={() => { setFirm(f); setPresetKey(''); }}>{f === 'Otro' ? t('pf.form.other') : f}</button>)}
        </div>
        {firm === 'Otro' && <Input className="pf-gap" aria-label={t('pf.form.firmName')} value={customFirm} onChange={e => setCustomFirm(e.target.value)} placeholder={t('pf.form.firmName')} />}
        <AffiliatePill firm={firm === 'Otro' ? customFirm : firm} />
      </div>
      {presets.length > 0 && (
        <div>
          <Select label={t('pf.form.preset')} value={presetKey} onChange={e => applyPreset(e.target.value)}>
            <option value="">{t('pf.form.choose')}</option>
            {Object.entries(PROP_FIRM_PRESETS).filter(([, q]) => q.firm === firm).map(([key, q]) => <option key={key} value={key}>{q.name}</option>)}
          </Select>
        </div>
      )}
      <div>
        <span className="n-field-label">{t('pf.form.phase')}</span>
        <Segmented<string> inner aria-label={t('pf.form.phase')} value={isEval ? 'eval' : phase} onChange={v => setPhase(v === 'funded' ? 'funded' : account?.phase === 'eval_p2' ? 'eval_p2' : 'eval_p1')}
          options={[{ value: 'eval', label: t('pf.form.eval') }, { value: 'funded', label: t('pf.form.funded') }]} />
      </div>
      <div className="pf-two">
        <div><Input label={t('pf.form.bought')} type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} /></div>
        <Num label={t('pf.form.size')} value={size} set={setSize} />
        <Num label={t('pf.form.evalFee')} value={evalFee} set={setEvalFee} />
        <Num label={t('pf.form.activation')} value={activationFee} set={setActivationFee} hint={t('pf.form.activationHint')} />
        <Num label={t('pf.form.target')} value={target} set={setTarget} />
        <Num label={t('pf.form.dd')} value={dd} set={setDd} />
      </div>
      <div>
        <span className="n-field-label">{t('pf.form.ddType')}</span>
        <Segmented<DrawdownType> inner aria-label={t('pf.form.ddType')} value={ddType} onChange={setDdType} options={[{ value: 'trailing', label: t('pf.form.trailing') }, { value: 'static', label: t('pf.form.static') }]} />
      </div>
    </FormModal>
  );
}

/* ── Funded ── */
export function MarkFundedModal(p: P & { account: PropFirmAccount }) { return <FundedForm key={useOpenings(p.open)} {...p} />; }

function FundedForm({ account, open, onClose }: P & { account: PropFirmAccount }) {
  const { t } = useTranslation();
  const passToPhase = usePropFirmStore(s => s.passToPhase);
  const { push } = useToast();
  const hasFee = account.activationFee > 0;
  const [date, setDate] = useState(localDateKey());
  const [paid, setPaid] = useState(hasFee);
  const [payDate, setPayDate] = useState(localDateKey());
  const [amount, setAmount] = useState(String(account.activationFee));

  const confirm = () => {
    passToPhase(account.id, 'funded', date || localDateKey(), {
      activationFeePaid: hasFee ? paid : false,
      activationPaidDate: hasFee && paid ? payDate : undefined,
      activationFee: hasFee ? (paid ? num(amount) : 0) : account.activationFee,
    });
    push({ kind: 'success', text: t('pf.done.funded', { v: plain(account.accountSize) }) });
    celebrateEvalPassed();
    onClose();
  };
  return (
    <FormModal open={open} onClose={onClose} title={t('pf.fund.title')} submit={t('pf.fund.confirm')} onSubmit={confirm}>
      <p className="pf-p">{t('pf.fund.text', { v: plain(account.accountSize) })}</p>
      <p className="pf-p n-mut-card">{t('pf.fund.keep')}</p>
      <div><Input label={t('pf.fund.date')} type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
      {hasFee && (
        <div>
          <span className="n-field-label">{t('pf.fund.cost')}</span>
          <Segmented<'yes' | 'no'> inner aria-label={t('pf.fund.cost')} value={paid ? 'yes' : 'no'} onChange={v => setPaid(v === 'yes')} options={[{ value: 'yes', label: t('pf.fund.paid') }, { value: 'no', label: t('pf.fund.none') }]} />
        </div>
      )}
      {hasFee && paid && (
        <div className="pf-two">
          <div><Input label={t('pf.fund.payDate')} type="date" value={payDate} onChange={e => setPayDate(e.target.value)} /></div>
          <Num label={t('pf.fund.amount')} value={amount} set={setAmount} />
        </div>
      )}
    </FormModal>
  );
}

/* ── Payout ── */
const METHODS = ['Wise', 'Stripe', 'Banco', 'Crypto', 'Otro'];
export function PayoutModal(p: P & { accountId: string }) { return <PayoutForm key={useOpenings(p.open)} {...p} />; }

function PayoutForm({ open, accountId, onClose }: P & { accountId: string }) {
  const { t } = useTranslation();
  const addPayout = usePropFirmStore(s => s.addPayout);
  const { push } = useToast();
  const [date, setDate] = useState(localDateKey());
  const [gross, setGross] = useState('');
  const [split, setSplit] = useState('90');
  const [method, setMethod] = useState('Wise');
  const [notes, setNotes] = useState('');
  const net = num(gross) * num(split) / 100;
  const save = () => {
    if (num(gross) <= 0) { push({ kind: 'error', text: t('pf.pay.needGross') }); return; }
    addPayout(accountId, { date: date || localDateKey(), grossAmount: num(gross), profitSplit: num(split), netAmount: net, method, notes });
    push({ kind: 'success', text: t('pf.done.payout') });
    onClose();
  };
  return (
    <FormModal open={open} onClose={onClose} title={t('pf.pay.title')} submit={t('pf.pay.save')} onSubmit={save}>
      <div className="pf-net"><output className={`n-big${net > 0 ? ' n-pos' : ''}`}>${net.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</output><span className="n-mut-card n-small">{t('pf.pay.net')}</span></div>
      <div className="pf-two">
        <Num label={t('pf.pay.gross')} value={gross} set={setGross} data-autofocus />
        <Num label={t('pf.pay.split')} value={split} set={setSplit} />
        <div><Input label={t('pf.pay.date')} type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
        <div><Select label={t('pf.pay.method')} value={method} onChange={e => setMethod(e.target.value)}>{METHODS.map(m => <option key={m} value={m}>{t(`pf.pay.m.${m}`)}</option>)}</Select></div>
      </div>
      <label><span className="n-field-label">{t('pf.pay.notes')} ({t('lbl.optional')})</span><Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></label>
    </FormModal>
  );
}

/* ── Reset ── */
export function ResetModal(p: P & { accountId: string }) { return <ResetForm key={useOpenings(p.open)} {...p} />; }

function ResetForm({ open, accountId, onClose }: P & { accountId: string }) {
  const { t } = useTranslation();
  const resetCurrentPhase = usePropFirmStore(s => s.resetCurrentPhase);
  const { push } = useToast();
  const [date, setDate] = useState(localDateKey());
  const [cost, setCost] = useState('');
  const save = () => { resetCurrentPhase(accountId, date || localDateKey(), num(cost)); push({ kind: 'success', text: t('pf.done.reset') }); onClose(); };
  return (
    <FormModal open={open} onClose={onClose} title={t('pf.rst.title')} submit={t('pf.rst.save')} onSubmit={save}>
      <p className="pf-p n-mut-card">{t('pf.rst.text')}</p>
      <div className="pf-two">
        <Num label={t('pf.rst.cost')} value={cost} set={setCost} data-autofocus />
        <div><Input label={t('pf.rst.date')} type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
      </div>
    </FormModal>
  );
}

/* ── Status changes that need a yes ── */
export type StatusAsk = 'p2' | 'blown' | 'expired' | 'passed';
export function StatusConfirm({ account, ask, onClose }: { account: PropFirmAccount; ask: StatusAsk | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { push } = useToast();
  const { passToPhase, closeAccount, setPhase } = usePropFirmStore.getState();
  const [last, setLast] = useState<StatusAsk>('blown');
  if (ask && ask !== last) setLast(ask);
  const run = () => {
    if (last === 'p2') passToPhase(account.id, 'eval_p2', localDateKey());
    else if (last === 'passed') setPhase(account.id, 'passed_pending');
    else closeAccount(account.id, last, localDateKey());
    push({ kind: 'success', text: t(`pf.done.${last}`) });
    onClose();
  };
  return <ConfirmDialog open={!!ask} title={t(`pf.ask.${last}`)} description={t(`pf.ask.${last}Text`)} confirmText={t(last === 'p2' ? 'pf.menu.toP2' : `pf.menu.${last}`)} destructive={last === 'blown'} onConfirm={run} onCancel={onClose} />;
}

/* ── Delete ── */
export function DeleteAccountDialog(p: P & { account: PropFirmAccount; tradeCount: number; onDeleted?: () => void }) { return <DeleteForm key={useOpenings(p.open)} {...p} />; }

function DeleteForm({ account, tradeCount, open, onClose, onDeleted }: P & { account: PropFirmAccount; tradeCount: number; onDeleted?: () => void }) {
  const { t } = useTranslation();
  const deleteAccount = usePropFirmStore(s => s.deleteAccount);
  const { push } = useToast();
  const [typed, setTyped] = useState('');
  const payouts = accountTotalPayouts(account);
  const name = accountName(account);
  const needsTyped = payouts > 0 || accountTotalCost(account) > 0;
  const msgs = [
    tradeCount > 0 && t('pf.del.trades', { count: tradeCount }),
    account.payouts.length > 0 && t('pf.del.payouts', { n: account.payouts.length, v: plain(payouts) }),
  ].filter(Boolean);
  const run = () => { onClose(); deleteAccount(account.id); push({ kind: 'success', text: t('pf.done.deleted') }); onDeleted?.(); };
  return (
    <Modal open={open} onClose={onClose} label={t('pf.del.title')} width={440}>
      <h2 className="n-card-title">{t('pf.del.title')}</h2>
      <div className="pf-form pf-gap">
        {(msgs.length ? msgs : [t('pf.del.plain')]).map(m => <p key={String(m)} className="pf-p n-mut-card">{m}</p>)}
        {needsTyped && <div><Input data-autofocus label={t('pf.del.type', { name })} value={typed} onChange={e => setTyped(e.target.value)} placeholder={name} autoComplete="off" /></div>}
      </div>
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn variant="danger" disabled={needsTyped && typed.trim() !== name} onClick={run}>{t('pf.menu.delete')}</Btn></div>
    </Modal>
  );
}
