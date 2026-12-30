import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Trade } from '../../store/tradeStore';
import { getUserTrades } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useRoutineStore } from '../../store/routineStore';
import { useUserNotes } from '../../store/notebookStore';
import { useTranslation } from '../../i18n/i18n';
import { useToast } from '../UI/ToastProvider';
import { Toggle } from '../UI/Toggle';
import { Icon } from '../noche/icons';
import { usePrivacy } from '../../store/privacyStore';
import { Btn, Input, Modal, ModalHead, Segmented } from '../noche/ui';
import './dialogs.css';
import { celebrate } from '../../utils/celebrate';
import { computeStreaks } from '../../utils/streaks';
import { nodeToPngBlob } from '../../utils/domImage';
import { DIMS } from '../PnLCard/shared';
import { buildCardData } from '../PnLCard/buildCardData';
import { PnLCard, VARIANTS, defaultOpts, isCurrentVariant, type CardData, type CardOpts } from '../PnLCard';

interface Props { open: boolean; onClose: () => void; trade: Trade | null; initialOpts?: Partial<CardOpts>; }

export function PnLCardModal({ open, onClose, trade, initialOpts }: Props) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const accountSize = useSettingsStore(s => s.accountSize);
  const settings = useSettingsStore();
  const user = useAuthStore(s => s.user);
  const accounts = useUserAccounts();
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const notes = useUserNotes();
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);
  const { push } = useToast();

  const [opts, setOpts] = useState<CardOpts>(() => defaultOpts({ variant: isCurrentVariant(settings.cardDefaultVariant) ? settings.cardDefaultVariant : 'radar', format: settings.cardDefaultFormat, ...initialOpts }));
  const hidden = usePrivacy(s => s.hidden);
  const [seen, setSeen] = useState(false);
  /** With the money hidden, the card is shown only after a tap. The image itself is never masked. */
  if (seen && !(open && hidden)) setSeen(false);
  const covered = hidden && !seen;
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setOpts(defaultOpts({ variant: isCurrentVariant(settings.cardDefaultVariant) ? settings.cardDefaultVariant : 'radar', format: settings.cardDefaultFormat, ...initialOpts }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trade?.id]);

  const streaks = useMemo(
    () => open ? computeStreaks({ routine, completions, trades: getUserTrades(), notes, dailyLossLimit }) : null,
    [open, routine, completions, notes, dailyLossLimit],
  );

  const data: CardData | null = useMemo(() => {
    if (!trade) return null;
    let streakLabel: string | undefined;
    if (streaks) {
      if (streaks.routine.current >= 7) streakLabel = t('pg.days', { count: streaks.routine.current });
      else if (streaks.profitable.current >= 5) streakLabel = t('pg.days', { count: streaks.profitable.current });
    }
    return buildCardData(trade, { accounts, currencySymbol: sym, accountSize, handleRaw: settings.cardHandle || user?.name || '', streakLabel });
  }, [trade, accounts, settings, user, streaks, sym, accountSize, t]);

  // Generate the QR (traceetx.com, with ?ref= when the handle is shown).
  const [qrUrl, setQrUrl] = useState<string | undefined>();
  const handleRef = opts.showHandle && data?.handle ? data.handle.replace(/^@/, '') : '';
  useEffect(() => {
    if (!open) return;
    const url = `https://traceetx.com${handleRef ? `?ref=${encodeURIComponent(handleRef)}` : ''}`;
    QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: '#0a0a0cff', light: '#ffffffff' } })
      .then(setQrUrl).catch(() => setQrUrl(undefined));
  }, [open, handleRef]);

  if (!data) return null;

  const set = (patch: Partial<CardOpts>) => setOpts(o => ({ ...o, ...patch }));
  const renderOpts: CardOpts = { ...opts, qrDataUrl: qrUrl };
  const vertical = opts.format === 'vertical';

  const generate = async (): Promise<Blob | null> => {
    if (!cardRef.current) return null;
    const { w, h } = DIMS[opts.format];
    // Dependency-free DOM→PNG (inlines computed styles → foreignObject → canvas).
    // Pass native dimensions because the on-screen card is CSS-scaled.
    return nodeToPngBlob(cardRef.current, { width: w, height: h, scale: 2, bg: '#0a0a0c' });
  };
  const dl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `trace-pnl-${Date.now()}.png`; link.href = url; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const download = async () => {
    setBusy(true);
    try {
      const blob = await generate(); if (!blob) return;
      dl(blob);
      useAuthStore.getState().recordGeneratedCard({ tradeId: trade!.id, variant: opts.variant, format: opts.format });
      push({ kind: 'success', text: t('pc.ok') });
      celebrate('subtle');
    } catch { push({ kind: 'error', text: t('pc.err') }); }
    finally { setBusy(false); }
  };
  const copy = async () => {
    setBusy(true);
    try {
      const blob = await generate(); if (!blob) return;
      const CI = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
      if (navigator.clipboard && CI) { await navigator.clipboard.write([new CI({ 'image/png': blob })]); push({ kind: 'success', text: t('pc.copied') }); }
      else { dl(blob); push({ kind: 'success', text: t('pc.saved') }); }
    } catch { push({ kind: 'error', text: t('pc.err') }); }
    finally { setBusy(false); }
  };
  const share = async () => {
    setBusy(true);
    try {
      const blob = await generate(); if (!blob) return;
      const file = new File([blob], 'trace-pnl.png', { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean; share?: (d: { files: File[]; title?: string }) => Promise<void> };
      if (nav.share && nav.canShare && nav.canShare({ files: [file] })) { await nav.share({ files: [file], title: t('pc.shareT') }); }
      else { dl(blob); push({ kind: 'success', text: t('pc.saved') }); }
    } catch { push({ kind: 'error', text: t('pc.err') }); }
    finally { setBusy(false); }
  };

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  const toggles: [string, boolean, (v: boolean) => void][] = [
    [t('pc.pct'), opts.pnlMode === 'pct', v => set({ pnlMode: v ? 'pct' : 'abs' })],
    [t('pc.setup'), opts.showSetup, v => set({ showSetup: v })],
    [t('pc.rr'), opts.showRR, v => set({ showRR: v })],
    [t('pc.session'), opts.showSession, v => set({ showSession: v })],
    [t('pc.score'), opts.showScore, v => set({ showScore: v })],
    [t('pc.streak'), opts.showStreak, v => set({ showStreak: v })],
    [t('pc.account'), opts.showAccount, v => set({ showAccount: v })],
    [t('pc.date'), opts.showDate, v => set({ showDate: v })],
    [t('pc.qr'), opts.showQR, v => set({ showQR: v })],
    ...(data.handle ? [[t('pc.handle', { h: data.handle }), opts.showHandle, (v: boolean) => set({ showHandle: v })] as [string, boolean, (v: boolean) => void]] : []),
  ];

  return (
    <Modal open={open} onClose={onClose} label={t('pc.title')} width={980} className="n-modal--tall pcm">
      <ModalHead title={t('pc.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body pcm-body">
        <div className="pcm-prev" data-format={opts.format}>
          <div className="pcm-card" data-covered={covered || undefined}>
            <div aria-hidden={covered || undefined}><PnLCard ref={cardRef} data={data} opts={renderOpts} /></div>
            {covered && <button type="button" className="n-cover" onClick={() => setSeen(true)}><Icon name="eyeOff" size={28} /><b>{t('privacy.covered')}</b><span>{t('privacy.tap')}</span></button>}
          </div>
          <p className="n-mut-card n-small">{t('pc.preview')}</p>
        </div>
        <div className="pcm-ctl">
          <Segmented inner aria-label={t('pc.format')} value={opts.format} onChange={v => set({ format: v })} options={[{ value: 'square', label: t('pc.square') }, { value: 'vertical', label: t('pc.vertical') }]} />
          <div role="group" aria-label={t('pc.design')} className="pcm-vars" data-format={vertical ? 'vertical' : 'square'}>
            {VARIANTS.map(v => <button key={v.id} type="button" aria-pressed={opts.variant === v.id} onClick={() => set({ variant: v.id })}><span aria-hidden="true">{covered ? <span className="n-cover"><Icon name="eyeOff" /></span> : <i><PnLCard data={data} opts={{ ...opts, variant: v.id }} /></i>}</span>{v.name}</button>)}
          </div>
          <div role="group" aria-label={t('pc.show')}>
            {toggles.map(([label, on, fn]) => <div key={label} className="pcm-tg"><span>{label}</span><Toggle aria-label={label} checked={on} onChange={fn} /></div>)}
          </div>
          <div><Input label={t('pc.note')} value={opts.note} maxLength={60} placeholder={t('pc.notePh')} onChange={e => set({ note: e.target.value })} /></div>
        </div>
      </div>
      <div className="n-modal__foot">
        <Btn variant="ghost" disabled={busy} onClick={copy}>{t('pc.copy')}</Btn>
        {canShare && <Btn variant="ghost" disabled={busy} onClick={share}>{t('pc.share')}</Btn>}
        <Btn disabled={busy} onClick={download}>{t(busy ? 'pc.busy' : 'pc.dl')}</Btn>
      </div>
    </Modal>
  );
}

export default PnLCardModal;
