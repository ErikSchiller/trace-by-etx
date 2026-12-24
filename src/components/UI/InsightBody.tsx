import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth } from '../../i18n/labels';
import { getInsightsForContext, type InsightContext } from '../../utils/insightEngine';
import type { Trade } from '../../store/tradeStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useFilterStore } from '../../store/filterStore';
import { useNotebookStore } from '../../store/notebookStore';
import { useInsightPanel } from '../../store/insightPanelStore';
import { useToast } from './ToastProvider';
import { nodeToPngBlob } from '../../utils/domImage';
import { TradeDetailModal } from '../Modals/TradeDetailModal';
import { Btn } from '../noche/ui';
import { CountUp } from '../noche/motion';
import { TradeLine } from '../noche/trade';
import { Icon } from '../noche/icons';
import './insight.css';

/** What is behind a chart element: numbers, patterns, advice, trades, actions. */
export function InsightBody({ context, trades, onClose }: { context: InsightContext; trades: Trade[]; onClose?: () => void }) {
  const { t, i18n } = useTranslation();
  const accounts = useUserAccounts();
  const sym = useSettingsStore(s => s.currencySymbol);
  const setFilters = useFilterStore(s => s.setFilters);
  const close = useInsightPanel(s => s.close);
  const { push } = useToast();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => getInsightsForContext(t, context, trades, accounts, sym), [context, trades, accounts, sym, i18n.language]);

  const leave = (to: string) => { close(); navigate(to); };
  const seeAll = () => { if (data.filter) setFilters(data.filter); leave('/trades'); };
  const createNote = () => {
    const nb = useNotebookStore.getState();
    nb.addNote(nb.ensureDiarioFolder().id, data.noteSeed, '');
    push({ kind: 'success', text: t('ins.noteDone') });
    leave('/notebook');
  };
  const share = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const blob = await nodeToPngBlob(ref.current, { scale: 2 });
      const CI = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
      if (navigator.clipboard && CI) { await navigator.clipboard.write([new CI({ 'image/png': blob })]); push({ kind: 'success', text: t('ins.shared') }); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trace-insight.png'; a.click(); }
    } catch { push({ kind: 'error', text: t('ins.shareFail') }); }
    setBusy(false);
  };

  return (
    <>
      <div ref={ref} className="ins">
        <div className="n-sp ins__top">
          <h2 className="ins__title">{data.title}</h2>
          {onClose && <Btn variant="ghost" icon aria-label={t('lbl.close')} onClick={onClose}><Icon name="close" /></Btn>}
        </div>
        {/* Same nodes for every selection, so the numbers count from the old value to the new one */}
        <p className={`n-big ins__pnl ${data.pnl === null ? '' : data.pnl >= 0 ? 'n-pos' : 'n-neg'}`} aria-live="polite">{data.pnl === null ? '—' : <CountUp value={data.pnl} format={data.money} />}</p>
        {data.pnl === null && <p className="n-mut">{t('ins.none')}</p>}
        <dl className="ins__stats">
          {data.stats.map(s => <div key={s.label}><dt>{s.label}</dt><dd className={s.tone && `n-${s.tone}`}>{isFinite(s.value) ? <CountUp value={s.value} format={s.format} /> : s.format(s.value)}</dd></div>)}
        </dl>
        {data.patterns.length > 0 && <ul className="ins__pats" aria-label={t('ins.patterns')}>{data.patterns.map(p => <li key={p.text} data-tone={p.tone}>{p.text}</li>)}</ul>}
        {data.recommendations.map(r => <div key={r.title} className="n-inner ins__rec"><b>{r.title}</b><p>{r.description}</p></div>)}
      </div>
      {data.relatedTrades.length > 0 && (
        <div className="ins__rel">
          <h3 className="n-mut n-small">{t('ins.related')}</h3>
          {data.relatedTrades.slice(0, 5).map(x => <TradeLine key={x.id} trade={x} symbol={sym} when={dayMonth(x.date)} onOpen={() => setDetail(x.id)} />)}
          <button type="button" className="n-link" onClick={seeAll}>{t('ins.seeAll')}</button>
        </div>
      )}
      <div className="ins__acts">
        {data.filter && <Btn variant="ghost" size="sm" onClick={seeAll}>{t('ins.filter')}</Btn>}
        <Btn variant="ghost" size="sm" onClick={createNote}>{t('ins.note')}</Btn>
        <Btn variant="ghost" size="sm" onClick={share} disabled={busy}>{t(busy ? 'ins.busy' : 'ins.share')}</Btn>
      </div>
      <TradeDetailModal trade={trades.find(x => x.id === detail) ?? null} onClose={() => setDetail(null)} />
    </>
  );
}
