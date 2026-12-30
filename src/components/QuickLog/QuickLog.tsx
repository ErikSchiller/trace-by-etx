import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel } from '../../i18n/labels';
import { useAuthStore } from '../../store/authStore';
import { useTradeStore, type Direction, type Trade } from '../../store/tradeStore';
import { getActiveAccounts, useUserAccounts } from '../../store/propFirmStore';
import { useQuickLog } from '../../store/quickLogStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUndoStore } from '../../store/undoStore';
import { useSaveTrades } from '../../hooks/useSaveTrades';
import { fmtExact } from '../../pages/Dashboard/format';
import { localDateKey } from '../../utils/dates';
import { sessionAt } from '../../utils/markets';
import { parseQuick } from '../../utils/quickParse';
import { AddTradeModal } from '../Modals/AddTradeModal';
import { AccountPicker } from '../Modals/AccountPicker';
import { useToast } from '../UI/ToastProvider';
import { Btn, Modal, ModalHead } from '../noche/ui';
import { DirTag } from '../noche/trade';
import { Icon } from '../noche/icons';
import './quick-log.css';

const toneOf = (n: number) => (n > 0 ? 'win' : n < 0 ? 'loss' : undefined);
const clsOf = (n: number) => (n > 0 ? 'n-pos' : n < 0 ? 'n-neg' : undefined);
const useSigned = () => { const sym = useSettingsStore(s => s.currencySymbol); return (n: number) => `${n > 0 ? '+' : n < 0 ? '-' : ''}${fmtExact(n, sym)}`; };

/** Quick log, what it saved, and the edit form that any "Complete" mark opens. */
export function QuickLog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<Trade[] | null>(null);
  const [edit, setEdit] = useState<{ id: string; open: boolean } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setEdit({ id: (e as CustomEvent<{ id: string }>).detail.id, open: true });
    window.addEventListener('trace:edit-trade', on);
    return () => window.removeEventListener('trace:edit-trade', on);
  }, []);
  const dismiss = useCallback(() => setSaved(null), []);
  return (
    <>
      <Modal open={open} onClose={onClose} label={t('ql.title')} width={720} className="ql">
        <ModalHead title={t('ql.title')} onClose={onClose} closeLabel={t('lbl.close')} />
        <Line onSaved={list => { onClose(); setSaved(list); }} />
      </Modal>
      {saved && !open && <Saved key={saved[0].id} trades={saved} onClose={dismiss} />}
      <AddTradeModal open={!!edit?.open} onClose={() => setEdit(e => e && { ...e, open: false })} mode="edit" tradeId={edit?.id} />
    </>
  );
}

/** Mounted with the dialog, so it always starts from what was used last. */
function Line({ onSaved }: { onSaved: (trades: Trade[]) => void }) {
  const { t } = useTranslation();
  const { push } = useToast();
  const userId = useAuthStore(s => s.user?.id ?? 'anonymous');
  const last = useQuickLog(s => s.last[userId]);
  const remember = useQuickLog(s => s.remember);
  const commission = useSettingsStore(s => s.defaultCommission);
  const active = getActiveAccounts(useUserAccounts());
  const save = useSaveTrades();
  const signed = useSigned();

  const [asset, setAsset] = useState(last?.asset ?? '');
  const [side, setSide] = useState<Direction>(last?.direction ?? 'long');
  const [result, setResult] = useState('');
  const [accounts, setAccounts] = useState<string[]>(() => {
    const kept = (last?.accountIds ?? []).filter(id => active.some(a => a.id === id));
    // Same as the full form: with a single account there is nothing to choose.
    return !kept.length && active.length === 1 && last?.accountIds.length !== 0 ? [active[0].id] : kept;
  });
  const [tried, setTried] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(id); }, []);
  const form = useRef<HTMLFormElement>(null);
  useKeyboardRoom(form);

  // Either field takes the whole line; what one does not say comes from the other.
  const a = parseQuick(asset, true), r = parseQuick(result);
  const symbol = r.asset ?? a.asset ?? '';
  const direction = r.direction ?? a.direction ?? side;
  const amount = r.amount ?? a.amount;
  const problem = r.problem ?? a.problem ?? (a.amount !== undefined && result.trim() ? { kind: 'numbers' as const } : undefined);
  const ready = !problem && !!symbol && amount !== undefined;

  /** Puts each thing read in its own field. */
  const settle = (patch: { side?: Direction; amount?: number } = {}) => {
    if (symbol) setAsset(symbol);
    setSide(patch.side ?? direction);
    const n = patch.amount ?? amount;
    if (n !== undefined) setResult(`${n > 0 ? '+' : ''}${n}`);
  };
  const flip = () => {
    if (amount !== undefined) settle({ amount: -amount });
    else setResult(v => { const x = v.trim(); return x.startsWith('-') ? x.slice(1) : `-${x.replace(/^\+/, '')}`; });
    form.current?.querySelector<HTMLInputElement>('.ql-res')?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) {
      setTried(true);
      if (!problem) form.current?.querySelector<HTMLInputElement>(symbol ? '.ql-res' : '.ql-asset')?.focus();
      return;
    }
    const at = new Date();
    try {
      const list = save({
        date: localDateKey(at), time: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`,
        asset: symbol, direction, directPnl: amount, inputMode: 'direct', session: sessionAt(at.getTime()),
        entryPrice: 0, exitPrice: 0, stopLoss: 0, takeProfit: 0, positionSize: 1, multiplier: 1, commission: Number(commission) || 0,
        // Never asked here: placeholders that no statistic reads while the mark is on.
        needsDetails: true, emotionalState: 3, isPlanBased: true, exitType: 'manual', setup: '', errorTags: [],
        entryReason: '', postTradeNotes: '', screenshots: [],
      }, accounts);
      remember(userId, { asset: symbol, direction, accountIds: accounts });
      onSaved(list);
    } catch (err) {
      console.error('[QuickLog]', err);
      push({ kind: 'error', text: t('tm.e.save') });
    }
  };

  const clock = new Date(now), chosen = active.filter(x => accounts.includes(x.id));
  return (
    <form ref={form} className="ql-form" onSubmit={submit} noValidate>
      <div className="ql-line">
        <input className="n-input ql-asset" data-autofocus={last?.asset ? undefined : true} value={asset} onChange={e => setAsset(e.target.value)} aria-label={t('tm.asset')} placeholder={t('tm.asset')} autoComplete="off" autoCapitalize="characters" spellCheck={false} onFocus={e => e.target.select()} onBlur={() => { if (ready && a.amount !== undefined) settle(); }} />
        <div className="tm-dir" role="group" aria-label={t('tm.direction')}>
          {(['long', 'short'] as const).map(d => <button key={d} type="button" data-d={d} aria-pressed={direction === d} onClick={() => settle({ side: d })}>{t(`lbl.dir.${d}`)}</button>)}
        </div>
        <div className="ql-money">
          <Btn variant="ghost" className="ql-sign" aria-label={t('tm.flip')} title={t('tm.flip')} onClick={flip}>±</Btn>
          <input className="n-input ql-res" data-autofocus={last?.asset ? true : undefined} data-tone={amount !== undefined ? toneOf(amount) : undefined} value={result} onChange={e => setResult(e.target.value)} aria-label={t('tm.result')} placeholder={t('ql.result')} inputMode="decimal" autoComplete="off" spellCheck={false} enterKeyHint="done" />
        </div>
        <Btn type="submit" className="ql-go">{t('lbl.save')}</Btn>
      </div>

      <div className="ql-read" role="status">
        {problem?.kind === 'sign' ? (
          <>
            <span>{t('ql.askSign', { v: signed(problem.abs).replace('+', '') })}</span>
            <button type="button" className="n-chip" onClick={() => settle({ amount: problem.abs })}>{t('ql.won')}</button>
            <button type="button" className="n-chip" onClick={() => settle({ amount: -problem.abs })}>{t('ql.lost')}</button>
          </>
        ) : problem ? <span className="n-neg">{problem.kind === 'word' ? t('ql.askWord', { v: problem.word }) : t(problem.kind === 'sides' ? 'ql.askSide' : 'ql.askNumber')}</span>
          : ready ? (
            <>
              <span className="n-mut-card">{t('ql.will')}</span>
              <b>{symbol}</b><DirTag direction={direction} /><b className={clsOf(amount)}>{signed(amount)}</b>
              <span className="n-mut-card">{sessionLabel(t, sessionAt(now))}, {String(clock.getHours()).padStart(2, '0')}:{String(clock.getMinutes()).padStart(2, '0')}{chosen.length > 1 ? ` · ${t('tm.nAccounts', { count: chosen.length })}` : ''}</span>
            </>
          ) : <span className={tried ? 'n-neg' : 'n-mut-card'}>{t(!tried ? 'ql.hint' : symbol ? 'ql.noResult' : 'ql.noAsset')}</span>}
      </div>

      <AccountPicker accounts={active} value={accounts} onChange={setAccounts} />
      <p className="n-mut-card n-small ql-later">{t('ql.later')}</p>
    </form>
  );
}

/** Phones draw the keyboard over the page: this lifts the sheet above it. */
function useKeyboardRoom(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vv = window.visualViewport, sheet = ref.current?.closest<HTMLElement>('.n-modal-backdrop');
    if (!vv || !sheet) return;
    const fit = () => sheet.style.setProperty('--kb', `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
    fit();
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, [ref]);
}

const SAVED_MS = 8000;
function Saved({ trades, onClose }: { trades: Trade[]; onClose: () => void }) {
  const { t } = useTranslation();
  const { push } = useToast();
  const signed = useSigned();
  const [held, setHeld] = useState(false);
  const first = trades[0];
  // Deleted or completed from elsewhere: there is nothing left to offer.
  const pending = useTradeStore(s => s.trades.some(x => x.id === first.id && x.needsDetails));
  useEffect(() => { if (!pending) onClose(); }, [pending, onClose]);
  useEffect(() => {
    if (held) return;
    const id = window.setTimeout(onClose, SAVED_MS);
    return () => window.clearTimeout(id);
  }, [held, onClose]);
  const undo = () => {
    const { deleteTrade, deleteGroup } = useTradeStore.getState();
    const before = useUndoStore.getState().actions.length;
    if (first.groupId) deleteGroup(first.groupId); else deleteTrade(first.id);
    // Undoing needs no "deleted" notice with an undo of its own.
    const { actions, remove } = useUndoStore.getState();
    if (actions.length > before) remove(actions[actions.length - 1].id);
    push({ kind: 'success', text: t('ql.undone') });
  };
  return createPortal(
    <div className="tm-saved ql-saved" role="status" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <Icon name="check" />
      <p><b>{first.asset}</b> <b className={clsOf(first.pnl)}>{signed(first.pnl)}</b><span className="n-mut-card n-small">{trades.length > 1 ? t('ql.savedN', { count: trades.length }) : t('ql.saved')}</span></p>
      <button type="button" className="n-link" onClick={undo}>{t('shell.undo')}</button>
      <Btn variant="secondary" size="sm" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('trace:edit-trade', { detail: { id: first.id } })); }}>{t('ql.complete')}</Btn>
    </div>, document.body);
}
