import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, errorLabel, sessionLabel, weekdayDay, weekdayName } from '../../i18n/labels';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { useUserNotes } from '../../store/notebookStore';
import { useRoutineStore } from '../../store/routineStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToast } from '../UI/ToastProvider';
import { TradeDetailModal } from '../Modals/TradeDetailModal';
import { computeWeeklyRecap, type RecapData, type RecapInsight } from '../../utils/recap';
import { copyRecapImage, shareRecapImage, downloadRecapPdf } from '../../utils/recapImage';
import { parseDateKey } from '../../utils/dates';
import { playSound } from '../../utils/sounds';
import { fmtMoney } from '../../pages/Dashboard/format';
import { Btn, Modal, ModalHead } from '../noche/ui';
import { DirTag } from '../noche/trade';
import '../Modals/dialogs.css';

function insightText(t: TFunction, i: RecapInsight, sym: string) {
  switch (i.kind) {
    case 'session': return t('wr.i.session', { v: sessionLabel(t, i.session), n: i.n, m: i.total });
    case 'setup': return t('wr.i.setup', { v: i.name || t('wr.noSetup'), p: fmtMoney(i.net, sym), n: i.n });
    case 'tag': return t('wr.i.tag', { v: errorLabel(t, i.name), n: i.n });
    case 'routine': return t('wr.i.routine', { n: i.n });
  }
}

export function WeeklyRecapModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return <Modal open={open} onClose={onClose} label={t('wr.title')} width={740} className="n-modal--tall"><Body onClose={onClose} /></Modal>;
}

function Body({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const trades = useUserTrades();
  const notes = useUserNotes();
  const routine = useRoutineStore(s => s.routine);
  const completions = useRoutineStore(s => s.completions);
  const beCountsAsWin = useSettingsStore(s => s.beCountsAsWin);
  const sym = useSettingsStore(s => s.currencySymbol);
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<Trade | null>(null);
  const data = useMemo<RecapData>(() => computeWeeklyRecap({ trades, notes, routine, completions, beCountsAsWin }), [trades, notes, routine, completions, beCountsAsWin]);
  useEffect(() => { playSound('success'); }, []);

  const run = async (fn: () => Promise<'copied' | 'downloaded' | 'shared' | void>) => {
    setBusy(true);
    try { const r = await fn(); push({ kind: 'success', text: t(r === 'copied' ? 'pc.copied' : r === 'downloaded' ? 'pc.saved' : r === 'shared' ? 'wr.shared' : 'wr.printing') }); }
    catch { push({ kind: 'error', text: t('wr.err') }); }
    finally { setBusy(false); }
  };

  const tone = (n: number) => (n >= 0 ? 'n-pos' : 'n-neg');
  const tradeBox = (title: string, tr: Trade | null) => (
    <div className="n-inner">
      <span className="n-mut-card">{title}</span>
      {!tr ? <p>{t('wr.none')}</p> : (
        <>
          <p className="n-sp"><span className="n-row"><b>{tr.asset}</b><DirTag direction={tr.direction} /></span><b className={tone(tr.pnl)}>{fmtMoney(tr.pnl, sym)}</b></p>
          <p className="n-sp n-small"><span className="n-mut-card">{tr.setup || t('wr.noSetup')}, {dayMonth(tr.date)}</span><button type="button" className="n-link" onClick={() => setDetail(tr)}>{t('wr.see')}</button></p>
        </>
      )}
    </div>
  );
  const dayBox = (title: string, d: RecapData['bestDay']) => (
    <div className="n-inner">
      <span className="n-mut-card">{title}</span>
      {!d ? <p>{t('wr.none')}</p> : <><p className="n-sp"><b className="dlg-cap">{weekdayDay(d.date)}</b><b className={tone(d.pnl)}>{fmtMoney(d.pnl, sym)}</b></p><p className="n-mut-card n-small">{t('pg.ops', { count: d.count })}</p></>}
    </div>
  );
  const ratios: [string, string][] = [['wr', `${Math.round(data.winRate)}%`], ['pf', isFinite(data.profitFactor) ? data.profitFactor.toFixed(2) : '∞'], ['wl', data.avgWL.toFixed(2)], ['n', String(data.totalTrades)]];

  return (
    <>
      <ModalHead title={t('wr.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body dlg-recap">
        <p className="n-mut-card">{t('wr.range', { a: dayMonth(data.fromDate), b: dayMonth(data.toDate) })}. {t('wr.days', { count: data.tradingDays })}, {t('pg.ops', { count: data.totalTrades })}.</p>
        <div className="dlg-hero">
          <span className="n-mut-card">{t('wr.net')}</span>
          <b className={tone(data.netPnl)}>{fmtMoney(data.netPnl, sym)}</b>
          {data.deltaPct === null ? <span className="n-mut-card n-small">{t('wr.noPrev')}</span> : <span className={`n-small ${tone(data.deltaPct)}`}>{t('wr.vs', { p: `${data.deltaPct >= 0 ? '+' : ''}${data.deltaPct.toFixed(1)}%` })}</span>}
        </div>
        <dl className="dlg-ratios">{ratios.map(([k, v]) => <div key={k}><dt>{t(`wr.${k}`)}</dt><dd>{v}</dd></div>)}</dl>
        <div className="dlg-two">{tradeBox(t('wr.best'), data.bestTrade)}{tradeBox(t('wr.worst'), data.worstTrade)}{dayBox(t('wr.bestDay'), data.bestDay)}{dayBox(t('wr.worstDay'), data.worstDay)}</div>
        {data.insights.length > 0 && <section><h3 className="n-card-title">{t('wr.beh')}</h3><ul>{data.insights.map(i => <li key={i.kind}>{insightText(t, i, sym)}</li>)}</ul></section>}
        {data.routineTotal > 0 && (
          <section>
            <h3 className="n-card-title">{t('wr.routine')}</h3>
            <div className="dlg-week">{data.days.map(d => {
              const r = d.routineDone / data.routineTotal;
              return <div key={d.date}><span className="n-mut-card n-small">{weekdayName(parseDateKey(d.date).getDay(), 'short')}</span><b data-l={r <= 0 ? 0 : r < 0.5 ? 1 : r < 1 ? 2 : 4}>{d.routineDone}/{data.routineTotal}</b></div>;
            })}</div>
          </section>
        )}
      </div>
      <div className="n-modal__foot">
        <Btn variant="ghost" disabled={busy} onClick={() => run(() => copyRecapImage(data, sym))}>{t('wr.img')}</Btn>
        <Btn variant="ghost" disabled={busy} onClick={() => run(() => downloadRecapPdf(data, sym))}>{t('wr.pdf')}</Btn>
        <Btn disabled={busy} onClick={() => run(() => shareRecapImage(data, sym))}>{t('wr.share')}</Btn>
      </div>
      <TradeDetailModal trade={detail} onClose={() => setDetail(null)} />
    </>
  );
}

export default WeeklyRecapModal;
