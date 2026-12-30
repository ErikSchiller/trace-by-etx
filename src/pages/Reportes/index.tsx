import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useFilteredTrades, usePreviousPeriodTrades, withDetails, type Trade } from '../../store/tradeStore';
import { useUserAccounts, getAccountsByFirm, type PropFirmAccount } from '../../store/propFirmStore';
import { useDateRangeStore, COMPARE_LABEL } from '../../store/dateRangeStore';
import { useInsightPanel } from '../../store/insightPanelStore';
import { ProLock } from '../../components/UI/ProLock';
import { InsightBody } from '../../components/UI/InsightBody';
import { useToast } from '../../components/UI/ToastProvider';
import { Btn, Card, EmptyState, Modal, Segmented } from '../../components/noche/ui';
import { Reveal } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { exportToCSV } from '../../utils/export';
import { copyNodeImage, shareNodeImage } from '../../utils/domImage';
import type { InsightContext } from '../../utils/insightEngine';
import { Selection, byWeekday, bySetup } from './shared';
import { Overview, OverviewKpis } from './Overview';
import { Tecnico } from './Tecnico';
import { Psicologico, errorRows } from './Psicologico';
import { PropFirmsReport, PropFirmsKpis, PropFirmsEmpty } from './PropFirmsReport';
import { Personalizado } from './Personalizado';
import './reports.css';

type SectionId = 'overview' | 'tecnico' | 'psicologico' | 'propfirms' | 'custom';
const TABS: SectionId[] = ['overview', 'tecnico', 'psicologico', 'propfirms', 'custom'];

const WIDE = '(min-width: 1100px)';
const useWide = () => useSyncExternalStore(cb => { const m = window.matchMedia(WIDE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); }, () => window.matchMedia(WIDE).matches);

/** What the panel shows before anything is picked: the most telling element of each tab. */
function firstPick(tab: SectionId, trades: Trade[], accounts: PropFirmAccount[]): InsightContext | null {
  if (tab === 'overview') {
    const days = byWeekday(trades).filter(d => d.n).sort((a, b) => a.pnl - b.pnl);
    return days.length ? { type: 'weekday', value: (days[0].pnl < 0 ? days[0] : days[days.length - 1]).day } : null;
  }
  if (tab === 'tecnico') { const s = bySetup(trades)[0]; return s ? { type: 'setup', value: s.setup } : null; }
  if (tab === 'psicologico') { const e = errorRows(trades)[0]; const x = withDetails(trades)[0]; return e ? { type: 'errortag', value: e.tag } : x ? { type: 'emotional', value: x.emotionalState } : null; }
  if (tab === 'propfirms') { const f = getAccountsByFirm(accounts)[0]; return f ? { type: 'firm', value: f.firm } : null; }
  return null;
}

export default function Reportes() {
  const { t } = useTranslation();
  const trades = useFilteredTrades();
  const prevTrades = usePreviousPeriodTrades();
  const accounts = useUserAccounts();
  const preset = useDateRangeStore(s => s.preset);
  const canCompare = !!COMPARE_LABEL[preset] && prevTrades !== null;
  const { push } = useToast();
  const wide = useWide();

  const [tab, setTab] = useState<SectionId>('overview');
  const [compareOn, setCompareOn] = useState(() => localStorage.getItem('reportes_compare') === '1');
  const toggleCompare = () => setCompareOn(v => { localStorage.setItem('reportes_compare', v ? '0' : '1'); return !v; });
  const [exportOpen, setExportOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Charts talk to the shared insight store; here it is shown beside them.
  const { context, isOpen, open, close, setDocked } = useInsightPanel();
  useEffect(() => { setDocked(true); return () => setDocked(false); }, [setDocked]);
  const goTab = (next: SectionId) => { setTab(next); setDocked(true); };
  const first = useMemo(() => firstPick(tab, trades, accounts), [tab, trades, accounts]);
  const sel = wide ? context ?? first : isOpen ? context : null;
  const selection = useMemo(() => ({ sel, select: open }), [sel, open]);

  useEffect(() => {
    if (!exportOpen) return;
    const down = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setExportOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setExportOpen(false); };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [exportOpen]);

  const runImage = async (fn: (n: HTMLElement) => Promise<'copied' | 'downloaded' | 'shared'>) => {
    if (!contentRef.current) return;
    setBusy(true); setExportOpen(false);
    try { push({ kind: 'success', text: t(`rep.done.${await fn(contentRef.current)}`) }); }
    catch { push({ kind: 'error', text: t('rep.done.fail') }); }
    finally { setBusy(false); }
  };

  const base = { trades, prevTrades: canCompare ? prevTrades : null, compareOn: compareOn && canCompare };
  const needsTrades = tab !== 'custom' && tab !== 'propfirms';
  const addTrade = <Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('rep.add')}</Btn>;
  const empty = needsTrades && trades.length === 0 ? <EmptyState icon={<Icon name="rep" size={24} />} title={t('rep.empty')} text={t('rep.emptyText')} action={addTrade} />
    : (tab === 'tecnico' || tab === 'psicologico') && trades.length < 5 ? <EmptyState icon={<Icon name="trend" size={24} />} title={t('rep.few')} text={t('rep.fewText', { n: trades.length })} action={addTrade} />
    : null;
  const content = empty ? <Card index={1}>{empty}</Card>
    : tab === 'custom' ? <Personalizado trades={trades} accounts={accounts} />
    : tab === 'propfirms' && !accounts.length ? <PropFirmsEmpty />
    : (
      <>
        {tab === 'overview' && <OverviewKpis {...base} />}
        {tab === 'propfirms' && <PropFirmsKpis accounts={accounts} />}
        <div className="rep-body">
          <div className="rep-main">
            {tab === 'overview' && <Overview {...base} accounts={accounts} onTab={goTab} />}
            {tab === 'tecnico' && <Tecnico {...base} />}
            {tab === 'psicologico' && <Psicologico {...base} />}
            {tab === 'propfirms' && <PropFirmsReport accounts={accounts} />}
          </div>
          {wide && (
            <aside className="rep-aside" aria-label={t('rep.panel')}>
              <Card index={4}>{sel ? <InsightBody context={sel} trades={trades} /> : <EmptyState title={t('ins.pick')} text={t('ins.pickText')} />}</Card>
            </aside>
          )}
        </div>
      </>
    );

  return (
    <ProLock feature={t('rep.lockTitle')} description={t('rep.lockText')}>
      <Selection.Provider value={selection}>
        <Reveal index={0} className="rep-bar">
          <Segmented<SectionId> aria-label={t('rep.tabsAria')} value={tab} onChange={goTab} options={TABS.map(v => ({ value: v, label: t(`rep.tab.${v}`) }))} />
          <div className="rep-bar__acts">
            {canCompare && <button type="button" className="n-btn n-btn--glass rep-toggle" aria-pressed={compareOn} onClick={toggleCompare}>{t('rep.compare')}</button>}
            <Btn variant="glass" onClick={() => runImage(shareNodeImage)} disabled={busy}>{t('rep.share')}</Btn>
            <div ref={menuRef} style={{ position: 'relative' }}>
              <Btn variant="glass" aria-haspopup="menu" aria-expanded={exportOpen} onClick={() => setExportOpen(o => !o)} disabled={busy}>{t(busy ? 'rep.busy' : 'rep.export')}<Icon name="chevron" size={16} /></Btn>
              {exportOpen && (
                <div className="n-pop rep-pop" role="menu">
                  <button type="button" role="menuitem" className="n-pop__item" onClick={() => { exportToCSV(trades); setExportOpen(false); }}>{t('rep.csv')}</button>
                  <button type="button" role="menuitem" className="n-pop__item" onClick={() => { setExportOpen(false); setTimeout(() => window.print(), 100); }}>{t('rep.pdf')}</button>
                  <button type="button" role="menuitem" className="n-pop__item" onClick={() => runImage(copyNodeImage)}>{t('rep.image')}</button>
                </div>
              )}
            </div>
          </div>
        </Reveal>
        <div ref={contentRef} key={tab} className="rep-root">{content}</div>
        {!wide && <Modal open={isOpen} onClose={close} label={t('rep.panel')} width={480}>{context && <InsightBody context={context} trades={trades} onClose={close} />}</Modal>}
      </Selection.Provider>
    </ProLock>
  );
}
