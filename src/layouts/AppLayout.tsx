import '../utils/cardFonts';
import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { Link, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { LogoMark } from '../components/UI/LogoMark';
import { AiWaitlistModal } from '../components/UI/AiWaitlistModal';
import { NocheScene } from '../components/noche/NocheScene';
import { TopBar } from '../components/noche/TopBar';
import { PageTransition } from '../components/noche/motion';
import { PageHeader } from '../components/noche/ui';
import { groupFor, pageKey, routeFor, type RouteMeta } from './sections';
import { AddTradeModal } from '../components/Modals/AddTradeModal';
import { QuickLog } from '../components/QuickLog/QuickLog';
import { DayPanel } from '../components/DayPanel/DayPanel';
import { useDayPanel } from '../store/dayPanelStore';
import { useAuthStore } from '../store/authStore';
import { useUserTrades } from '../store/tradeStore';
import { usePlan } from '../hooks/usePlan';
import { usePageTitle } from '../hooks/usePageTitle';
import { useUpgradeModal } from '../store/upgradeModalStore';
import { ShortcutsHelp } from '../components/UI/ShortcutsHelp';
import { SupportWidget } from '../components/UI/SupportWidget';
import { UndoToast } from '../components/UndoToast';
import { WeeklyRecapModal } from '../components/WeeklyRecap/WeeklyRecapModal';
import { CommandPalette } from '../components/CommandPalette/CommandPalette';
const ChartInsightPanel = lazy(() => import('../components/UI/ChartInsightPanel').then(m => ({ default: m.ChartInsightPanel })));
import { PnLCardModal } from '../components/Modals/PnLCardModal';
import { FilterModal } from '../components/Modals/FilterModal';
import { DateRangeModal } from '../components/Modals/DateRangeModal';
import { ConfirmDialog } from '../components/UI/ConfirmDialog';
import { useFilterStore, activeFilterCount } from '../store/filterStore';
import { useDateRangeStore } from '../store/dateRangeStore';
import { useSettingsStore } from '../store/settingsStore';
import { useTranslation } from '../i18n/i18n';
import { usePrivacy } from '../store/privacyStore';
import { PayoutWatcher } from '../pages/PropFirms/payout';
import { useLook } from '../looks/useLook';
import { LookTrialBar, LookWindow } from '../looks/LookPicker';

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function syncLabel(latestCreatedAt: string | null, t: (k: string, o?: Record<string, unknown>) => string) {
  if (!latestCreatedAt) return t('chrome.syncNone');
  const diff = Date.now() - new Date(latestCreatedAt).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return t('chrome.syncNow');
  if (m < 60) return t('chrome.syncMin', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('chrome.syncHour', { n: h });
  const d = Math.floor(h / 24);
  return t('chrome.syncDay', { n: d });
}

export function AppLayout() {
  const [modalOpen, setModalOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const filters = useFilterStore();
  const filterCount = activeFilterCount(filters);
  const datePreset = useDateRangeStore(s => s.preset);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const trades = useUserTrades();
  const { t } = useTranslation();
  useSettingsStore(s => s.language); // re-render the shell when language changes
  const { isPro, isFree, isAtTradeLimit, features } = usePlan();
  useLook(location.pathname);
  const openUpgrade = useUpgradeModal(s => s.open);

  // Count trades this calendar month for free-plan gating
  const thisMonthCount = useMemo(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return trades.filter(t => t.date.startsWith(key)).length;
  }, [trades]);
  const atLimit = isAtTradeLimit(thisMonthCount);
  const addTrade = useCallback(() => {
    if (atLimit) openUpgrade(t('shell.tradeLimit', { n: features.maxTradesPerMonth }));
    else setModalOpen(true);
  }, [atLimit, openUpgrade, t, features]);

  const [quickOpen, setQuickOpen] = useState(false);
  const quickLog = useCallback(() => {
    if (atLimit) openUpgrade(t('shell.tradeLimit', { n: features.maxTradesPerMonth }));
    else setQuickOpen(true);
  }, [atLimit, openUpgrade, t, features]);
  useEffect(() => {
    window.addEventListener('trace:open-quick-log', quickLog);
    return () => window.removeEventListener('trace:open-quick-log', quickLog);
  }, [quickLog]);
  const dayOpen = useDayPanel(s => s.open);

  const outlet = useOutlet();
  const meta = routeFor(location.pathname);
  // Dynamic subroutes (e.g. /prop-firms/:id) own their own document title.
  usePageTitle(meta && meta.path === location.pathname ? t(meta.titleKey) : null);
  const userName = user?.name ?? 'Usuario';
  const userPlan = t(`plan.${user?.plan ?? 'free'}`);
  const initials = getInitials(userName);
  const avatar = user?.avatar;

  // Apply appearance preferences globally (scales rem-based UI, persists across reloads)
  const compactMode = useSettingsStore(s => s.compactMode);
  const density = useSettingsStore(s => s.density);
  const bigNumbers = useSettingsStore(s => s.syneNumbers);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('compact-mode', compactMode);
    el.dataset.density = density;
    el.classList.toggle('plain-numbers', !bigNumbers);
  }, [compactMode, density, bigNumbers]);

  const latestCreatedAt = useMemo(() => trades[0]?.createdAt ?? null, [trades]);
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Listen for empty-state CTA event to open modal
  useEffect(() => {
    const handler = () => setModalOpen(true);
    window.addEventListener('trace:open-add-trade', handler);
    return () => window.removeEventListener('trace:open-add-trade', handler);
  }, []);

  // Weekly recap modal (opened from dashboard card, reportes, or command palette)
  const [recapOpen, setRecapOpen] = useState(false);
  useEffect(() => {
    const handler = () => setRecapOpen(true);
    window.addEventListener('trace:open-weekly-recap', handler);
    return () => window.removeEventListener('trace:open-weekly-recap', handler);
  }, []);

  // PnL Card generator (opened from trade modals, table, command palette, gallery)
  const [pnlTradeId, setPnlTradeId] = useState<string | null>(null);
  const [pnlOpen, setPnlOpen] = useState(false);
  const [pnlInitial, setPnlInitial] = useState<{ variant?: string; format?: string } | undefined>(undefined);
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ tradeId?: string; variant?: string; format?: string }>).detail;
      setPnlTradeId(detail?.tradeId ?? null);
      setPnlInitial(detail?.variant || detail?.format ? { variant: detail?.variant, format: detail?.format } : undefined);
      setPnlOpen(true);
    };
    window.addEventListener('trace:open-pnl-card', handler as EventListener);
    return () => window.removeEventListener('trace:open-pnl-card', handler as EventListener);
  }, []);
  const pnlTrade = useMemo(() => {
    const id = pnlTradeId ?? undefined;
    if (!id) return trades[0] ?? null;
    return trades.find(t => t.id === id) ?? null;
  }, [pnlTradeId, trades]);

  // Global keyboard shortcuts
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    const isTyping = (el: EventTarget | null) => {
      const t = el as HTMLElement | null;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setHelpOpen(false); return; }
      if (isTyping(e.target)) return;
      if (e.key === '?') { e.preventDefault(); setHelpOpen(h => !h); return; }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod && !e.altKey && !e.repeat && e.key.toLowerCase() === 'p' && (e.target as HTMLElement | null)?.tagName !== 'SELECT') { e.preventDefault(); usePrivacy.getState().toggle(); return; }
      // Q and D only over the page itself: a window in front keeps the keyboard.
      if (!mod && !e.altKey && !e.repeat && /^[qd]$/i.test(e.key) && (e.target as HTMLElement | null)?.tagName !== 'SELECT' && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        if (e.key.toLowerCase() === 'q') quickLog(); else useDayPanel.getState().toggle();
        return;
      }
      if (!mod) return;
      const map: Record<string, string> = { '1': '/dashboard', '2': '/journal', '3': '/trades', '4': '/notebook' };
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        addTrade();
      } else if (e.key === ',') {
        e.preventDefault(); navigate('/settings');
      } else if (map[e.key]) {
        e.preventDefault(); navigate(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addTrade, quickLog, navigate]);

  return (
    <>
      <NocheScene cam={meta?.cam ?? 'dash'} hero={meta?.path === '/dashboard'} />
      {/* One layer above the scene. It stays transparent and never gets an
          opacity/transform/filter, so glass and fixed modals keep working. */}
      <div className="n-app trace-app" data-day={dayOpen || undefined}>
        <TopBar
          userName={userName} userEmail={user?.email} avatar={avatar} initials={initials}
          planLabel={userPlan} isPro={isPro} isFree={isFree} syncText={syncLabel(latestCreatedAt, t)}
          filterCount={filterCount} dateLabel={datePreset !== 'all' ? t(`dates.${datePreset}`) : null}
          onAddTrade={addTrade} onQuickLog={quickLog}
          onSearch={() => window.dispatchEvent(new CustomEvent('trace:open-command-palette'))}
          onFilters={() => setFilterOpen(true)} onDates={() => setDateOpen(true)}
          onUpgrade={() => openUpgrade()} onLogout={() => setConfirmLogout(true)}
          onTraceIA={() => setAiOpen(true)}
        />
        <div className="n-stage">
        <main className="n-main">
          <PageTransition pageKey={pageKey(location.pathname)} fallback={<div className="n-loading"><LogoMark symbolOnly size="lg" chevronColor="var(--logo-mark)" /></div>}>
            {meta && !meta.ownHeader && meta.path === location.pathname && <SectionHeader meta={meta} />}
            <div className={meta?.fill ? 'n-fill' : undefined}>{outlet}</div>
          </PageTransition>
        </main>
        </div>
        <DayPanel />

      <AddTradeModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <QuickLog open={quickOpen} onClose={() => setQuickOpen(false)} />
      <FilterModal open={filterOpen} onClose={() => setFilterOpen(false)} />
      <DateRangeModal open={dateOpen} onClose={() => setDateOpen(false)} />
      <ConfirmDialog
        open={confirmLogout}
        title={t('auth.logoutConfirmTitle')}
        description={t('auth.logoutConfirmDesc')}
        confirmText={t('userMenu.logout')}
        destructive
        onConfirm={() => { setConfirmLogout(false); logout(); window.location.href = '/login'; }}
        onCancel={() => setConfirmLogout(false)}
      />
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SupportWidget />
      <UndoToast />
      <WeeklyRecapModal open={recapOpen} onClose={() => setRecapOpen(false)} />
      <PnLCardModal open={pnlOpen} trade={pnlTrade} initialOpts={pnlInitial as unknown as Partial<import('../components/PnLCard').CardOpts> | undefined} onClose={() => setPnlOpen(false)} />
      <CommandPalette />
      <PayoutWatcher />
      <LookWindow />
      <LookTrialBar />
      <AiWaitlistModal open={aiOpen} onClose={() => setAiOpen(false)} defaultEmail={user?.email} />
      <Suspense fallback={null}><ChartInsightPanel /></Suspense>
    </div>
    </>
  );
}

/** Standard page header: title, subtitle and, in grouped sections (Diario,
 *  Reportes), the segmented control that switches between their routes. */
function SectionHeader({ meta }: { meta: RouteMeta }) {
  const { t } = useTranslation();
  const group = groupFor(meta.path);
  return (
    <PageHeader
      title={t(meta.titleKey)}
      subtitle={meta.subtitleKey ? t(meta.subtitleKey) : undefined}
      aside={group && (
        <nav className="n-seg" aria-label={t('shell.sectionTabs')}>
          {group.map(path => (
            <Link key={path} to={path} className="n-seg__btn" aria-current={path === meta.path ? 'page' : undefined}>
              {t(routeFor(path)!.titleKey)}
            </Link>
          ))}
        </nav>
      )}
    />
  );
}

export default AppLayout;
