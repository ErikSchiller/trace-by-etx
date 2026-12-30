import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Trade } from '../../store/tradeStore';
import { getUserTrades, useUserTrades } from '../../store/tradeStore';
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
import { Bar, Btn, Input, Modal, ModalHead, Segmented } from '../noche/ui';
import './dialogs.css';
import { celebrate } from '../../utils/celebrate';
import { computeStreaks } from '../../utils/streaks';
import { cardToPng } from '../../utils/cardFonts';
import { DIMS, heroValue } from '../PnLCard/shared';
import { CURVE_MIN, curveByDefault, curveMaker, hasCurveSpot } from '../PnLCard/curve';
import { CardVideoPreview } from '../PnLCard/CardVideoPreview';
import { DURATION, buildScene, exportVideo, videoWay, type CardScene, type VideoWay } from '../PnLCard/cardVideo';
import { buildCardData } from '../PnLCard/buildCardData';
import { PnLCard, VARIANTS, defaultOpts, isCurrentVariant, type CardData, type CardOpts } from '../PnLCard';

interface Props { open: boolean; onClose: () => void; trade: Trade | null; initialOpts?: Partial<CardOpts>; }

/** Phones share files from the system sheet; elsewhere a download is what people expect. */
const onPhone = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;
type ShareNav = Navigator & { canShare?: (d: { files: File[] }) => boolean };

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
  const [kind, setKind] = useState<'image' | 'video'>('image');
  /** null: each design decides (the ones built around a chart have it on). */
  const [curvePref, setCurvePref] = useState<boolean | null>(null);
  const [scene, setScene] = useState<CardScene | null>(null);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [run, setRun] = useState(0);
  const [way, setWay] = useState<VideoWay | 'checking'>('checking');
  const [share01, setShare01] = useState<number | null>(null);   // progress of the export, null when idle
  const [ready, setReady] = useState<File | null>(null);          // finished video waiting for a tap
  const job = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) setOpts(defaultOpts({ variant: isCurrentVariant(settings.cardDefaultVariant) ? settings.cardDefaultVariant : 'radar', format: settings.cardDefaultFormat, ...initialOpts }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trade?.id]);

  const streaks = useMemo(
    () => open ? computeStreaks({ routine, completions, trades: getUserTrades(), notes, dailyLossLimit }) : null,
    [open, routine, completions, notes, dailyLossLimit],
  );

  // Only the name: saving a card changes the user, and the card must not be rebuilt for that.
  const handleRaw = settings.cardHandle || user?.name || '';
  const data: CardData | null = useMemo(() => {
    if (!trade) return null;
    let streakLabel: string | undefined;
    if (streaks) {
      if (streaks.routine.current >= 7) streakLabel = t('pg.days', { count: streaks.routine.current });
      else if (streaks.profitable.current >= 5) streakLabel = t('pg.days', { count: streaks.profitable.current });
    }
    return buildCardData(trade, { accounts, currencySymbol: sym, accountSize, handleRaw, streakLabel });
  }, [trade, accounts, handleRaw, streaks, sym, accountSize, t]);

  // Generate the QR (traceetx.com, with ?ref= when the handle is shown).
  const [qrUrl, setQrUrl] = useState<string | undefined>();
  const handleRef = opts.showHandle && data?.handle ? data.handle.replace(/^@/, '') : '';
  useEffect(() => {
    if (!open) return;
    const url = `https://traceetx.com${handleRef ? `?ref=${encodeURIComponent(handleRef)}` : ''}`;
    QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: '#0a0a0cff', light: '#ffffffff' } })
      .then(setQrUrl).catch(() => setQrUrl(undefined));
  }, [open, handleRef]);

  // The real curve: the month's up to this trade, or the last trades'.
  const all = useUserTrades();
  const curve = useMemo(() => (trade ? curveMaker(all)(trade) : null), [all, trade]);
  const curveLabel = curve ? t(curve.kind === 'month' ? 'pc.curveLabel' : 'pc.curveLast', { n: curve.values.length }) : '';
  const withCurve = useCallback((o: CardOpts): CardOpts => (curve && hasCurveSpot(o.variant, o.format) && (curvePref ?? curveByDefault(o.variant)) ? { ...o, curve: curve.values, curveLabel } : o), [curve, curvePref, curveLabel]);
  const curveSpot = hasCurveSpot(opts.variant, opts.format);

  const renderOpts: CardOpts = useMemo(() => withCurve({ ...opts, qrDataUrl: qrUrl }), [opts, qrUrl, withCurve]);
  // The video cannot be made: the window says so and goes on with the image.
  const noVideo = way === null || sceneFailed;
  const video = kind === 'video' && way !== null && open && !!data && !covered && (!opts.showQR || !!qrUrl);
  const { w, h } = DIMS[opts.format];

  // By content: the lists behind it are new on every render, the card is not.
  const cardKey = JSON.stringify([data && { ...data, screenshots: undefined }, renderOpts]);

  // What the card is made of changes: new pictures, and the video starts again.
  useEffect(() => {
    if (!video || !data) return;
    const ctl = new AbortController();
    let made: CardScene | null = null;
    const timer = window.setTimeout(() => {
      if (!cardRef.current) return;
      const text = (share: number) => heroValue({ ...data, pnl: data.pnl * share, pnlPct: data.pnlPct === undefined ? undefined : data.pnlPct * share }, renderOpts);
      buildScene(cardRef.current, w, h, text, ctl.signal).then(
        s => { if (ctl.signal.aborted) s.dispose(); else { made = s; setScene(s); } },
        err => { if (!ctl.signal.aborted) { console.error('[PnLCard video]', err); setSceneFailed(true); } });
    }, 150);
    return () => { window.clearTimeout(timer); ctl.abort(); job.current?.abort(); setScene(null); setSceneFailed(false); setReady(null); made?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video, cardKey, w, h]);
  useEffect(() => {
    if (kind !== 'video') return;
    let on = true;
    videoWay(w, h).then(x => { if (on) setWay(x); });
    return () => { on = false; };
  }, [kind, w, h]);
  const cancel = useCallback(() => job.current?.abort(), []);

  if (!data) return null;

  const set = (patch: Partial<CardOpts>) => setOpts(o => ({ ...o, ...patch }));
  const vertical = opts.format === 'vertical';

  const generate = async (): Promise<Blob | null> => {
    if (!cardRef.current) return null;
    // Dependency-free DOM→PNG (inlines computed styles → foreignObject → canvas).
    // Pass native dimensions because the on-screen card is CSS-scaled.
    return cardToPng(cardRef.current, { width: w, height: h, scale: 2, bg: '#0a0a0c' });
  };
  const dl = (blob: Blob, ext = 'png') => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `trace-pnl-${Date.now()}.${ext}`; link.href = url; link.click();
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

  const recorded = () => useAuthStore.getState().recordGeneratedCard({ tradeId: trade!.id, variant: opts.variant, format: opts.format });
  const makeVideo = async () => {
    if (!scene || !way || way === 'checking') return;
    const ctl = new AbortController();
    job.current = ctl;
    setReady(null); setShare01(0);
    try {
      const blob = await exportVideo(scene, way, setShare01, ctl.signal);
      const file = new File([blob], `trace-pnl-${Date.now()}.mp4`, { type: 'video/mp4' });
      recorded();
      // By now the tap that started this is too old for the share sheet, so it asks for a new one.
      if (onPhone() && (navigator as ShareNav).canShare?.({ files: [file] })) setReady(file);
      else { dl(blob, 'mp4'); push({ kind: 'success', text: t('pc.vOk') }); celebrate('subtle'); }
    } catch (err) {
      if (!ctl.signal.aborted) { console.error('[PnLCard video]', err); push({ kind: 'error', text: t(err instanceof Error && err.message === 'hidden' ? 'pc.vHidden' : 'pc.vErr') }); }
    } finally { if (job.current === ctl) { job.current = null; setShare01(null); } }
  };
  const shareVideo = async (file: File) => {
    try { await navigator.share({ files: [file], title: t('pc.shareT') }); } catch (err) { if ((err as Error).name !== 'AbortError') dl(file, 'mp4'); }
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
          <div className="pcm-card" data-covered={covered || undefined} data-video={(video && !sceneFailed) || undefined}>
            <div aria-hidden={covered || video || undefined}><PnLCard ref={cardRef} data={data} opts={renderOpts} /></div>
            {video && scene && <CardVideoPreview scene={scene} run={run} label={t('pc.vPreview', { v: heroValue(data, opts) })} />}
            {covered && <button type="button" className="n-cover" onClick={() => setSeen(true)}><Icon name="eyeOff" size={28} /><b>{t('privacy.covered')}</b><span>{t('privacy.tap')}</span></button>}
          </div>
          {kind === 'image' || noVideo ? <p className="n-mut-card n-small">{t('pc.preview')}</p> : (
            <div className="pcm-under">
              <button type="button" className="n-link n-small" disabled={!scene} onClick={() => setRun(r => r + 1)}><Icon name="replay" size={16} />{t('pc.vAgain')}</button>
              <span className="n-mut-card n-small">{t('pc.vInfo', { s: DURATION })}</span>
            </div>
          )}
        </div>
        <div className="pcm-ctl">
          <Segmented inner aria-label={t('pc.kind')} value={kind} onChange={setKind} options={[{ value: 'image', label: t('pc.image') }, { value: 'video', label: t('pc.video') }]} />
          {kind === 'video' && noVideo && <p className="pcm-no" role="status">{t(way === null ? 'pc.vNo' : 'pc.vErr')}</p>}
          <Segmented inner aria-label={t('pc.format')} value={opts.format} onChange={v => set({ format: v })} options={[{ value: 'square', label: t('pc.square') }, { value: 'vertical', label: t('pc.vertical') }]} />
          <div role="group" aria-label={t('pc.design')} className="pcm-vars" data-format={vertical ? 'vertical' : 'square'}>
            {VARIANTS.map(v => <button key={v.id} type="button" aria-pressed={opts.variant === v.id} onClick={() => set({ variant: v.id })}><span aria-hidden="true">{covered ? <span className="n-cover"><Icon name="eyeOff" /></span> : <i><PnLCard data={data} opts={withCurve({ ...opts, variant: v.id })} /></i>}</span>{v.name}</button>)}
          </div>
          <div role="group" aria-label={t('pc.show')}>
            {curveSpot && <div className="pcm-tg pcm-tg--hint"><span>{t('pc.curve')}<small className="n-mut-card">{t(curve ? curve.kind === 'month' ? 'pc.curveHint' : 'pc.curveHintLast' : 'pc.curveNo', { n: curve?.kind === 'last' ? curve.values.length : CURVE_MIN })}</small></span><Toggle aria-label={t('pc.curve')} checked={!!renderOpts.curve} disabled={!curve} onChange={setCurvePref} /></div>}
            {toggles.map(([label, on, fn]) => <div key={label} className="pcm-tg"><span>{label}</span><Toggle aria-label={label} checked={on} onChange={fn} /></div>)}
          </div>
          <div><Input label={t('pc.note')} value={opts.note} maxLength={60} placeholder={t('pc.notePh')} onChange={e => set({ note: e.target.value })} /></div>
        </div>
      </div>
      <div className="n-modal__foot">
        {kind === 'image' || noVideo ? (
          <>
            <Btn variant="ghost" disabled={busy} onClick={copy}>{t('pc.copy')}</Btn>
            {canShare && <Btn variant="ghost" disabled={busy} onClick={share}>{t('pc.share')}</Btn>}
            <Btn disabled={busy} onClick={download}>{t(busy ? 'pc.busy' : 'pc.dl')}</Btn>
          </>
        ) : share01 !== null ? (
          <>
            <div className="pcm-prog" role="progressbar" aria-label={t('pc.vBusy')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share01 * 100)}>
              <span className="n-sp n-small"><span>{t('pc.vBusy')}</span><b>{Math.round(share01 * 100)}%</b></span><Bar pct={share01 * 100} />
            </div>
            <Btn variant="ghost" onClick={cancel}>{t('common.cancel')}</Btn>
          </>
        ) : ready ? (
          <>
            <Btn variant="ghost" onClick={() => dl(ready, 'mp4')}>{t('pc.vSave')}</Btn>
            <Btn data-autofocus onClick={() => shareVideo(ready)}>{t('pc.share')}</Btn>
          </>
        ) : <Btn disabled={!scene || way === 'checking'} onClick={makeVideo}>{t('pc.vMake')}</Btn>}
      </div>
    </Modal>
  );
}

export default PnLCardModal;
