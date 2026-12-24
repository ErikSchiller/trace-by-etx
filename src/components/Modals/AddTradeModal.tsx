import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../i18n/i18n';
import { errorLabel, sessionLabel } from '../../i18n/labels';
import { localDateKey, shiftDateKey } from '../../utils/dates';
import {
  useTradeStore, useUserTrades,
  calcGrossPnl,
  type Direction, type Session, type EmotionalState, type InputMode, type Trade,
} from '../../store/tradeStore';
import { useToast } from '../UI/ToastProvider';
import { useSettingsStore, type Currency } from '../../store/settingsStore';
import { usePlan } from '../../hooks/usePlan';
import { useUserAccounts, getActiveAccounts } from '../../store/propFirmStore';
import { useNotebookStore } from '../../store/notebookStore';
import { checkTradeMilestones } from '../../utils/milestones';
import { playSound } from '../../utils/sounds';
import { processImageForUpload } from '../../utils/imageProcessing';
import { ImageLightbox } from '../UI/ImageLightbox';
import { Btn, Check, Input, Modal, ModalHead, Rating, Segmented, Textarea } from '../noche/ui';
import { Icon } from '../noche/icons';
import './trade-modals.css';

const MAX_SCREENSHOTS = 5;

interface Props {
  open: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  tradeId?: string;
}

// Tags offered in the selector, stored in Spanish and translated on screen.
// Older tags (Oversized, Sin setup, Movió SL…) are not offered but stay on the
// trades that already carry them, see `errorOptions`.
const ERROR_TAGS = ['FOMO', 'Revenge trade', 'Salida temprana', 'Entrada tardía', 'Overtrading', 'Otro'];
const SESSIONS: Session[] = ['london', 'new_york', 'asia', 'premarket'];
const CURRENCIES: { code: Currency; symbol: string }[] = [
  { code: 'USD', symbol: '$' }, { code: 'EUR', symbol: '€' }, { code: 'GBP', symbol: '£' },
];
const MODE_KEY = 'trace_addtrade_mode';

function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }

export function AddTradeModal({ open, onClose, mode = 'create', tradeId }: Props) {
  const addTrade = useTradeStore(s => s.addTrade);
  const updateTrade = useTradeStore(s => s.updateTrade);
  const updateGroup = useTradeStore(s => s.updateGroup);
  const allTrades = useUserTrades();
  const editTrade = mode === 'edit' && tradeId ? allTrades.find(t => t.id === tradeId) : undefined;
  const { t } = useTranslation();
  const { push } = useToast();
  const defaultCommission = useSettingsStore(s => s.defaultCommission);
  const defaultMultiplier = useSettingsStore(s => s.defaultMultiplier);
  const currencySymbol = useSettingsStore(s => s.currencySymbol);
  const updateSettings = useSettingsStore(s => s.updateSettings);
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const cardSuggest = useSettingsStore(s => s.cardSuggest);
  const { isFree } = usePlan();
  const allAccounts = useUserAccounts();
  const activeAccounts = useMemo(() => getActiveAccounts(allAccounts), [allAccounts]);
  const upsertTradeNote = useNotebookStore(s => s.upsertTradeNote);
  const deleteNotesByTrade = useNotebookStore(s => s.deleteNotesByTrade);

  const [inputMode, setInputMode] = useState<InputMode>(() => {
    return (localStorage.getItem(MODE_KEY) as InputMode) || 'direct';
  });
  const [asset, setAsset] = useState('');
  const [direction, setDirection] = useState<Direction>('long');
  const [pnlText, setPnlText] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [positionSize, setPositionSize] = useState('1');
  const [multiplier, setMultiplier] = useState(String(defaultMultiplier ?? 1));
  const [commission, setCommission] = useState(String(defaultCommission ?? 0));
  const [date, setDate] = useState(localDateKey());
  const [time, setTime] = useState(nowTime());
  const [session, setSession] = useState<Session>('new_york');
  const [accountIds, setAccountIds] = useState<string[]>([]);
  const [editScope, setEditScope] = useState<'one' | 'group'>('one');
  const [quickNote, setQuickNote] = useState('');
  const groupMembers = useMemo(
    () => (editTrade?.groupId ? allTrades.filter(t => t.groupId === editTrade.groupId) : []),
    [editTrade?.groupId, allTrades],
  );
  const [emotionalState, setEmotionalState] = useState<EmotionalState>(3);
  const [isPlanBased, setIsPlanBased] = useState(true);
  const [errorTags, setErrorTags] = useState<string[]>([]);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [uploadingShots, setUploadingShots] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDragOver, setIsDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ trade: Trade; count: number } | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [groups, setGroups] = useState({ context: false, extras: false });

  const fileRef = useRef<HTMLInputElement>(null);

  // Pre-fill on edit / focus on open
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSaved(null);
    setAccountMenuOpen(false);
    setGroups({ context: false, extras: !!editTrade && (!!editTrade.quickNote || editTrade.screenshots.length > 0) });
    if (editTrade) {
      setInputMode(editTrade.inputMode || 'calculated');
      setAsset(editTrade.asset);
      setDirection(editTrade.direction);
      setPnlText(String(editTrade.pnl));
      setEntryPrice(editTrade.entryPrice ? String(editTrade.entryPrice) : '');
      setExitPrice(editTrade.exitPrice ? String(editTrade.exitPrice) : '');
      setPositionSize(String(editTrade.positionSize || 1));
      setMultiplier(String(editTrade.multiplier || 1));
      setCommission(String(editTrade.commission));
      setDate(editTrade.date);
      setTime(editTrade.time);
      setSession(editTrade.session);
      setAccountIds(editTrade.accountId ? [editTrade.accountId] : []);
      setEditScope('one');
      setQuickNote(editTrade.quickNote ?? '');
      setEmotionalState(editTrade.emotionalState);
      setIsPlanBased(editTrade.isPlanBased);
      setErrorTags(editTrade.errorTags);
      setScreenshots(editTrade.screenshots);
    } else {
      // New trade: re-sync commission/multiplier to the CURRENT settings defaults.
      // (They are only seeded once at mount, so later Settings changes were stale.)
      setCommission(String(defaultCommission ?? 0));
      setMultiplier(String(defaultMultiplier ?? 1));
      // The app may have been open for hours: start from the current moment.
      if (!asset && !pnlText && !entryPrice) { setDate(localDateKey()); setTime(nowTime()); }
      // Auto-select the only active account, if there is exactly one.
      setAccountIds(activeAccounts.length === 1 ? [activeAccounts[0].id] : []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tradeId]);

  // Safety net: never let the Guardar button strand on "Guardando…" if, despite
  // the try/finally in onSubmit, the saving state is somehow left on.
  useEffect(() => {
    if (!saving) return;
    const to = setTimeout(() => {
      setSaving(false);
      push({ kind: 'error', text: t('tm.e.slow') });
    }, 10000);
    return () => clearTimeout(to);
  }, [saving, push, t]);

  const switchMode = (m: InputMode) => {
    setInputMode(m);
    localStorage.setItem(MODE_KEY, m);
  };

  // Calculated-mode live PnL
  const calc = useMemo(() => {
    const ep = parseFloat(entryPrice), xp = parseFloat(exitPrice);
    const ps = parseFloat(positionSize) || 0, cm = parseFloat(commission) || 0;
    const mp = parseFloat(multiplier) || 1;
    if (!isFinite(ep) || !isFinite(xp) || ps <= 0) return { gross: 0, pnl: 0, valid: false };
    const gross = calcGrossPnl({ direction, entryPrice: ep, exitPrice: xp, positionSize: ps, multiplier: mp });
    return { gross, pnl: gross - cm, valid: true };
  }, [entryPrice, exitPrice, positionSize, commission, multiplier, direction]);

  // Direct-mode parsed pnl (0 allowed = break even)
  const directPnl = parseFloat(pnlText.replace(',', '.'));
  const directValid = isFinite(directPnl);
  const isBreakEven = directValid && directPnl === 0;

  const fmtMoney = (n: number) => `${n >= 0 ? '+' : '-'}${currencySymbol}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!asset.trim()) e.asset = t('tm.e.asset');
    if (inputMode === 'direct') {
      if (!directValid) e.pnl = t('tm.e.pnl');
    } else {
      if (!entryPrice || parseFloat(entryPrice) <= 0) e.entryPrice = t('tm.e.price');
      if (!exitPrice || parseFloat(exitPrice) <= 0) e.exitPrice = t('tm.e.price');
      if (!positionSize || parseFloat(positionSize) <= 0) e.positionSize = t('tm.e.size');
    }
    return e;
  };

  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (saving) return; // guard against double-submit while a save is in flight
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      push({ kind: 'error', text: t('tm.e.check') });
      const form = ev.currentTarget as HTMLElement;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setSaving(true);

    try {
    const cm = parseFloat(commission) || 0;
    const assetUp = asset.trim().toUpperCase();
    const keepStops = !!editTrade && (inputMode === 'calculated' || inputMode === editTrade.inputMode);
    const common = {
      date, time,
      asset: assetUp,
      direction,
      commission: cm,
      session, emotionalState, isPlanBased, errorTags, screenshots,
      setup: editTrade?.setup ?? '',
      // The form has no fields for these: editing must not wipe what is stored.
      stopLoss: keepStops ? editTrade.stopLoss : 0, takeProfit: keepStops ? editTrade.takeProfit : 0,
      exitType: editTrade?.exitType ?? 'manual' as const,
      entryReason: editTrade?.entryReason ?? '',
      postTradeNotes: editTrade?.postTradeNotes ?? '',
      inputMode,
      quickNote: quickNote.trim() ? quickNote.trim().slice(0, 500) : undefined,
    };
    const modeFields = inputMode === 'direct'
      ? { pnl: directPnl, entryPrice: 0, exitPrice: 0, positionSize: 1, multiplier: 1 }
      : { entryPrice: parseFloat(entryPrice), exitPrice: parseFloat(exitPrice), positionSize: parseFloat(positionSize), multiplier: parseFloat(multiplier) || 1 };

    // Each account links the trade to its CURRENT phase (eval vs funded).
    const phaseIdFor = (accId?: string) => accId ? allAccounts.find(a => a.id === accId)?.currentPhaseId : undefined;

    // Keep the auto-linked Trade Notes note in sync with the quickNote.
    const syncNote = (tradeId: string) => {
      const note = quickNote.trim();
      if (note) upsertTradeNote(tradeId, `${assetUp} · ${date}`, note.slice(0, 500));
      else deleteNotesByTrade(tradeId);
    };

    if (editTrade) {
      const upd = { ...common, ...modeFields };
      if (editScope === 'group' && editTrade.groupId) {
        updateGroup(editTrade.groupId, upd);
        groupMembers.forEach(m => syncNote(m.id));
      } else {
        updateTrade(editTrade.id, { ...upd, accountId: accountIds[0] || undefined, // An old trade stays in the phase it was taken in unless it moves account.
          accountPhaseId: (accountIds[0] || undefined) === editTrade.accountId ? editTrade.accountPhaseId : phaseIdFor(accountIds[0]) });
        syncNote(editTrade.id);
      }
      push({ kind: 'success', text: editScope === 'group' && editTrade.groupId ? t('tm.updatedGroup', { count: groupMembers.length }) : t('tm.updated') });
      setSaving(false);
      onClose();
      return;
    }

    // Create — one trade per selected account (shared groupId when > 1).
    const selected = accountIds;
    const groupId = selected.length > 1 ? crypto.randomUUID() : undefined;
    const isMultiAccount = selected.length > 1;
    const targets: (string | undefined)[] = selected.length === 0 ? [undefined] : selected;
    const createdTrades = targets.map(acc =>
      addTrade({ ...common, ...modeFields, accountId: acc, accountPhaseId: phaseIdFor(acc), groupId, isMultiAccount, directPnl: inputMode === 'direct' ? directPnl : undefined })
    );
    syncNote(createdTrades[0].id);

    // Sound cue based on the trade result, then one-time milestone celebrations.
    const primaryPnl = createdTrades[0].pnl;
    if (primaryPnl > 0) playSound('positive');
    else if (primaryPnl < 0) playSound('alert');
    checkTradeMilestones();

    // After-save warnings
    setTimeout(() => {
      const todayKey = localDateKey();
      const todayPnl = useTradeStore.getState().trades.filter(t => t.date === todayKey).reduce((s, t) => s + t.pnl, 0);
      if (todayPnl <= -dailyLossLimit) push({ kind: 'error', text: t('tm.e.lossLimit') });
      if (isFree) {
        const mk = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
        if (useTradeStore.getState().trades.filter(t => t.date.startsWith(mk)).length >= 30) {
          push({ kind: 'error', text: t('tm.e.month') });
        }
      }
    }, 0);

    // Close at once so the numbers behind can be seen moving; the saved card
    // (which offers the PnL Card) stays on top without covering the page.
    onClose();
    window.setTimeout(resetForm, 450); // once the form is out of sight
    setSaved({ trade: createdTrades[0], count: createdTrades.length });
    } catch (err) {
      console.error('[AddTradeModal] Error al guardar la operación:', err);
      // localStorage quota is the most common real failure here: screenshots are
      // stored inline as base64, so a few can exhaust the ~5MB budget. Give an
      // actionable message instead of the raw browser error.
      const isQuota = err instanceof DOMException &&
        (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22);
      push({
        kind: 'error',
        text: isQuota
          ? t('tm.e.quota')
          : (err instanceof Error && err.message ? err.message : t('tm.e.save')),
      });
    } finally {
      // Guarantee the Guardar button never strands on "Guardando…" no matter what throws.
      setSaving(false);
    }
  };

  const resetForm = () => {
    setAsset(''); setPnlText(''); setEntryPrice(''); setExitPrice('');
    setPositionSize('1'); setCommission(String(defaultCommission ?? 0));
    setMultiplier(String(defaultMultiplier ?? 1));
    setErrorTags([]); setScreenshots([]); setEmotionalState(3); setIsPlanBased(true);
    setAccountIds([]); setQuickNote('');
  };
  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const images = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!images.length) return;
    const remaining = MAX_SCREENSHOTS - screenshots.length;
    if (remaining <= 0) { push({ kind: 'error', text: t('tm.e.max', { n: MAX_SCREENSHOTS }) }); return; }
    if (images.length > remaining) { push({ kind: 'error', text: t('tm.e.left', { count: remaining, max: MAX_SCREENSHOTS }) }); }

    setUploadingShots(true);
    for (const file of images.slice(0, remaining)) {
      try {
        const processed = await processImageForUpload(file);
        setScreenshots(s => (s.length >= MAX_SCREENSHOTS ? s : [...s, processed]));
      } catch (err) {
        push({ kind: 'error', text: err instanceof Error ? err.message : t('tm.e.img') });
      }
    }
    setUploadingShots(false);
  };

  const dismissSaved = useCallback(() => setSaved(null), []);

  const tone = (n: number) => (n > 0 ? 'win' : n < 0 ? 'loss' : undefined);
  const onPnlBlur = () => { if (directValid) setPnlText((directPnl > 0 ? '+' : '') + String(directPnl)); };
  // Phone decimal keyboards have no minus key.
  const flipSign = () => setPnlText(v => { const x = v.trim(); return x.startsWith('-') ? x.slice(1) : `-${x.replace(/^\+/, '')}`; });

  // The offered tags plus any older tag already on the trade (visible, removable).
  const errorOptions = [...ERROR_TAGS, ...errorTags.filter(x => !ERROR_TAGS.includes(x))];
  const moods = t('lbl.mood', { returnObjects: true }) as unknown as Record<string, string>;
  const accountName = (a: (typeof allAccounts)[number]) => `${a.firm} ${Math.round(a.accountSize / 1000)}K`;
  // Editing keeps showing the trade's account even if it is no longer active.
  const pickable = allAccounts.filter(a => activeAccounts.includes(a) || a.id === editTrade?.accountId);
  const chosen = pickable.filter(a => accountIds.includes(a.id));
  const title = t(editTrade ? 'tm.edit' : 'tm.add');
  // An error goes away as soon as its field is touched.
  const fixed = (k: string) => setErrors(x => { if (!x[k]) return x; const rest = { ...x }; delete rest[k]; return rest; });
  const err = (k: string) => errors[k] && <p className="tm-err" role="alert">{errors[k]}</p>;
  const num = (label: string, value: string, set: (v: string) => void, key?: string) => (
    <div><Input label={label} type="number" step="any" inputMode="decimal" value={value} onChange={e => { set(e.target.value); if (key) fixed(key); }} aria-invalid={key && errors[key] ? true : undefined} />{key && err(key)}</div>
  );
  const contextLine = [sessionLabel(t, session), moods[emotionalState], t(isPlanBased ? 'tm.planYes' : 'tm.planNo'), errorTags.length ? t('tm.nErrors', { count: errorTags.length }) : ''].filter(Boolean).join(' · ');
  const extrasLine = [quickNote.trim() ? t('tm.hasNote') : '', screenshots.length ? t('tm.nShots', { count: screenshots.length }) : ''].filter(Boolean).join(' · ') || t('tm.extrasEmpty');

  return (
    <>
      <Modal open={open} onClose={onClose} label={title} width={560} className="n-modal--tall">
        <ModalHead title={title} onClose={onClose} closeLabel={t('lbl.close')} />
        <form id={`trade-form-${mode}`} className="n-modal__body" onSubmit={onSubmit} noValidate>
          {editTrade?.groupId && groupMembers.length > 1 && (
            <div className="n-inner" style={{ padding: 14, marginBottom: 12 }}>
              <p className="n-small" style={{ margin: '0 0 10px' }}>{t('tm.group', { n: groupMembers.length - 1 })}</p>
              <Segmented<'one' | 'group'> inner aria-label={t('tm.scope')} value={editScope} onChange={setEditScope} options={[{ value: 'one', label: t('tm.scopeOne') }, { value: 'group', label: t('tm.scopeGroup') }]} />
            </div>
          )}

          <div style={{ textAlign: 'center' }}>
            <Segmented<InputMode> inner aria-label={t('tm.mode')} value={inputMode} onChange={switchMode} options={[{ value: 'direct', label: t('tm.direct') }, { value: 'calculated', label: t('tm.calculated') }]} />
          </div>

          <div className="tm-result">
            {inputMode === 'direct' ? (
              <>
                <div className="tm-result__row">
                  <Btn variant="ghost" className="tm-result__sign" aria-label={t('tm.flip')} title={t('tm.flip')} onClick={flipSign}>±</Btn>
                  <input data-autofocus className="tm-result__in" data-tone={directValid ? tone(directPnl) : undefined} value={pnlText} onChange={e => { setPnlText(e.target.value); fixed('pnl'); }} onBlur={onPnlBlur}
                    placeholder="0.00" inputMode="decimal" autoComplete="off" aria-label={t('tm.result')} aria-invalid={errors.pnl ? true : undefined} />
                  <select className="n-select" aria-label={t('tm.currency')} value={CURRENCIES.find(c => c.symbol === currencySymbol)?.code} onChange={e => updateSettings({ currency: e.target.value as Currency })}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
                <p className="n-mut-card n-small tm-result__line">{isBreakEven ? t('tm.be') : `${t('tm.result')}. ${t('tm.resultHint')}`}</p>
                {err('pnl')}
              </>
            ) : (
              <>
                <output className="tm-result__calc" data-tone={calc.valid ? tone(calc.pnl) : undefined} style={{ display: 'block' }}>{calc.valid ? fmtMoney(calc.pnl) : '—'}</output>
                <p className="n-mut-card n-small tm-result__line">{t('tm.estimated')}{calc.valid ? `. ${t('tm.gross', { v: fmtMoney(calc.gross) })}` : ''}</p>
              </>
            )}
          </div>

          <div className="tm-form">
            {inputMode === 'calculated' && (
              <>
                <div className="tm-row tm-row--3">
                  {num(t('tm.entry'), entryPrice, setEntryPrice, 'entryPrice')}
                  {num(t('tm.exit'), exitPrice, setExitPrice, 'exitPrice')}
                  {num(t('tm.size'), positionSize, setPositionSize, 'positionSize')}
                </div>
                <div className="tm-row">{num(t('tm.commission'), commission, setCommission)}{num(t('tm.multiplier'), multiplier, setMultiplier)}</div>
              </>
            )}
            <div className="tm-row">
              <div>
                <Input label={t('tm.asset')} value={asset} onChange={e => { setAsset(e.target.value.toUpperCase()); fixed('asset'); }} placeholder="NQ, ES, EURUSD…" autoComplete="off" autoCapitalize="characters" aria-invalid={errors.asset ? true : undefined} />
                {err('asset')}
              </div>
              <div>
                <span className="n-field-label">{t('tm.direction')}</span>
                <div className="tm-dir" role="group" aria-label={t('tm.direction')}>
                  {(['long', 'short'] as const).map(d => <button key={d} type="button" data-d={d} aria-pressed={direction === d} onClick={() => setDirection(d)}>{t(`lbl.dir.${d}`)}</button>)}
                </div>
              </div>
            </div>
            <div className={`tm-row${inputMode === 'direct' ? ' tm-row--3' : ''}`}>
              <div><Input label={t('tm.date')} type="date" max={localDateKey()} value={date} onChange={e => setDate(e.target.value)} /></div>
              <div><Input label={t('tm.time')} type="time" value={time} onChange={e => setTime(e.target.value)} /></div>
              {inputMode === 'direct' && num(t('tm.commission'), commission, setCommission)}
            </div>

            {pickable.length > 0 && (
              <div>
                <span className="n-field-label">{t('tm.account')}</span>
                <button type="button" className="n-input tm-pick" aria-expanded={accountMenuOpen} onClick={() => setAccountMenuOpen(o => !o)}>
                  <span className="n-ellipsis">{chosen.length === 0 ? t('tm.noAccount') : chosen.length === 1 ? accountName(chosen[0]) : t('tm.nAccounts', { count: chosen.length })}</span>
                  {chosen.length === 1 && <span className="n-tag">{t(`lbl.phaseType.${chosen[0].phase}`, { defaultValue: chosen[0].phase })}</span>}
                  <Icon name="chevron" size={16} className={`n-icon${accountMenuOpen ? ' n-flip' : ''}`} />
                </button>
                {accountMenuOpen && (
                  <div className="tm-accts">
                    {pickable.map(a => {
                      const on = accountIds.includes(a.id);
                      return (
                        <button key={a.id} type="button" className="tm-acct" aria-pressed={on} onClick={() => setAccountIds(ids => (on ? ids.filter(x => x !== a.id) : editTrade ? [a.id] : [...ids, a.id]))}>
                          <Check on={on} /><span className="n-ellipsis">{accountName(a)}</span><span className="n-tag">{t(`lbl.phaseType.${a.phase}`, { defaultValue: a.phase })}</span>
                        </button>
                      );
                    })}
                    <div className="tm-accts__all">
                      {!editTrade && <button type="button" className="n-link" onClick={() => setAccountIds(activeAccounts.map(a => a.id))}>{t('tm.all')}</button>}
                      <button type="button" className="n-link" onClick={() => setAccountIds([])}>{t('tm.none')}</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="tm-groups">
              <Group title={t('tm.context')} line={contextLine} open={groups.context} onToggle={() => setGroups(g => ({ ...g, context: !g.context }))}>
                <div>
                  <span className="n-field-label">{t('tm.session')}</span>
                  <div className="n-chips" role="group" aria-label={t('tm.session')}>{SESSIONS.map(s => <button key={s} type="button" className="n-chip" aria-pressed={session === s} onClick={() => setSession(s)}>{sessionLabel(t, s)}</button>)}</div>
                </div>
                <Rating<EmotionalState> value={emotionalState} onChange={setEmotionalState} label={t('tm.mood')} names={moods} />
                <div>
                  <span className="n-field-label">{t('tm.plan')}</span>
                  <Segmented<'yes' | 'no'> inner aria-label={t('tm.plan')} value={isPlanBased ? 'yes' : 'no'} onChange={v => setIsPlanBased(v === 'yes')} options={[{ value: 'yes', label: t('tm.yes') }, { value: 'no', label: t('tm.no') }]} />
                </div>
                <div>
                  <span className="n-field-label">{t('tm.errors')} ({t('lbl.optional')})</span>
                  <div className="n-chips" role="group" aria-label={t('tm.errors')}>
                    {errorOptions.map(tag => {
                      const on = errorTags.includes(tag);
                      return <button key={tag} type="button" className="n-chip" data-tone="neg" aria-pressed={on} onClick={() => setErrorTags(s => (on ? s.filter(x => x !== tag) : [...s, tag]))}>{errorLabel(t, tag)}</button>;
                    })}
                  </div>
                </div>
              </Group>

              <Group title={t('tm.extras')} line={extrasLine} open={groups.extras} onToggle={() => setGroups(g => ({ ...g, extras: !g.extras }))}>
                <div>
                  <div className="n-sp"><label className="n-field-label" htmlFor={`trade-note-${mode}`}>{t('tm.note')}</label><span className="n-mut-card n-small">{quickNote.length}/500</span></div>
                  <Textarea id={`trade-note-${mode}`} rows={3} value={quickNote} onChange={e => setQuickNote(e.target.value.slice(0, 500))} placeholder={t('tm.notePh')} />
                </div>
                <div>
                  <span className="n-field-label">{t('tm.shots')} ({screenshots.length}/{MAX_SCREENSHOTS})</span>
                  <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => { void handleFiles(e.target.files); e.target.value = ''; }} />
                  <div className="tm-shots" data-over={isDragOver || undefined}
                    onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={e => { e.preventDefault(); setIsDragOver(false); }}
                    onDrop={e => { e.preventDefault(); setIsDragOver(false); void handleFiles(e.dataTransfer.files); }}>
                    {screenshots.map((src, i) => (
                      <div key={i} className="tm-shot">
                        <button type="button" aria-label={t('tm.viewShot', { n: i + 1 })} onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}><img src={src} alt="" /></button>
                        <button type="button" className="tm-shot__x" aria-label={t('tm.removeShot', { n: i + 1 })} onClick={() => setScreenshots(s => s.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button>
                      </div>
                    ))}
                    {screenshots.length < MAX_SCREENSHOTS && <button type="button" className="tm-shot__add" onClick={() => fileRef.current?.click()}><Icon name="plus" />{t('tm.addShot')}</button>}
                    <span className="tm-shots__hint">{t(uploadingShots ? 'tm.processing' : 'tm.dropHint')}</span>
                  </div>
                </div>
              </Group>
            </div>
          </div>
        </form>
        <div className="n-modal__foot">
          <Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn>
          <Btn type="submit" form={`trade-form-${mode}`} disabled={saving}>{saving ? <><span className="tm-spin" />{t('tm.saving')}</> : t(editTrade ? 'tm.saveEdit' : 'tm.save')}</Btn>
        </div>
      </Modal>

      <ImageLightbox images={screenshots} initialIndex={lightboxIndex} isOpen={lightboxOpen} onClose={() => setLightboxOpen(false)} caption={asset || undefined} tradeId={tradeId} />
      {saved && <SavedCard key={saved.trade.id} trade={saved.trade} count={saved.count} recent={allTrades} money={fmtMoney} suggest={cardSuggest} onClose={dismissSaved} />}
    </>
  );
}

function Group({ title, line, open, onToggle, children }: { title: string; line: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="tm-group">
      <button type="button" aria-expanded={open} onClick={onToggle}>{title}<span className="n-ellipsis n-mut-card n-small">{open ? '' : line}</span><Icon name="chevron" size={16} /></button>
      {open && <div className="tm-group__body">{children}</div>}
    </section>
  );
}

const SAVED_MS = 9000;

/** What just got saved, with the PnL Card on offer. Goes away by itself unless
 *  the pointer or the focus is on it. */
function SavedCard({ trade, count, recent, money, suggest, onClose }: { trade: Trade; count: number; recent: Trade[]; money: (n: number) => string; suggest: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const id = window.setTimeout(onClose, SAVED_MS);
    return () => window.clearTimeout(id);
  }, [held, onClose]);
  const cutoff = shiftDateKey(localDateKey(), -30);
  const last30 = recent.filter(x => x.date >= cutoff);
  const isRecord = trade.pnl > 0 && last30.length > 1 && trade.pnl >= Math.max(...last30.map(x => x.pnl));
  const bigR = (trade.realRR || 0) >= 3;
  return createPortal(
    <div className="tm-saved" role="status" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="tm-saved__top">
        <span className="tm-saved__check"><svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true"><path d="M3 9.5l4 4L15 5" /></svg></span>
        <div>
          <p className="n-card-title">{count > 1 ? t('tm.savedN', { count }) : t('tm.saved')}</p>
          <p className="n-small n-mut-card">{trade.asset} <b className={trade.pnl > 0 ? 'n-pos' : trade.pnl < 0 ? 'n-neg' : undefined}>{money(trade.pnl)}</b>{suggest && (isRecord || bigR) ? `. ${t(isRecord ? 'tm.record' : 'tm.bigR')}` : ''}</p>
        </div>
        <Btn variant="ghost" icon aria-label={t('lbl.close')} onClick={onClose}><Icon name="close" /></Btn>
      </div>
      <Btn variant="secondary" block style={{ marginTop: 14 }} onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('trace:open-pnl-card', { detail: { tradeId: trade.id } })); }}>{t('tm.makeCard')}</Btn>
    </div>,
    document.body,
  );
}

export default AddTradeModal;
