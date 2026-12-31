/**
 * Noche navigation map — the single source of truth for which route lives in
 * which dock item, its camera offset over the scene, and its page header.
 * Every authenticated route in App.tsx must appear here (see PLAN.md §1).
 */

export type DockId = 'dash' | 'flow' | 'day' | 'prop' | 'rep' | 'note' | 'more';

/** Scene camera per section: [--px, --py] (reference app.js CAM). */
export const CAM: Record<string, [string, string]> = {
  dash: ['0%', '13%'],
  flow: ['2.5%', '2%'],
  day: ['-2%', '0%'],
  prop: ['1%', '-3%'],
  rep: ['-3%', '2%'],
  note: ['3%', '-1%'],
  replay: ['-1.5%', '1%'],
  gallery: ['2%', '-2%'],
  brokers: ['-2.5%', '-1.5%'],
  settings: ['1.5%', '1.5%'],
};

export interface RouteMeta {
  path: string;
  dock: DockId;
  /** i18n key for the page title (also the tab label inside its group). */
  titleKey: string;
  /** i18n key for the one-line subtitle under the title. */
  subtitleKey?: string;
  cam: keyof typeof CAM;
  /** Dashboard draws its own hero instead of the standard header. */
  ownHeader?: boolean;
  /** The page scrolls inside itself and needs a definite height. */
  fill?: boolean;
}

export const ROUTES: RouteMeta[] = [
  { path: '/dashboard', dock: 'dash', titleKey: 'nav.dashboard', cam: 'dash', ownHeader: true },
  { path: '/daily-flow', dock: 'flow', titleKey: 'nav.dailyFlow', subtitleKey: 'pages.dailyFlow.sub', cam: 'flow' },
  { path: '/calendar', dock: 'day', titleKey: 'nav.calendar', subtitleKey: 'pages.calendar.sub', cam: 'day' },
  { path: '/trades', dock: 'day', titleKey: 'nav.trades', subtitleKey: 'pages.trades.sub', cam: 'day' },
  { path: '/journal', dock: 'day', titleKey: 'nav.journal', subtitleKey: 'pages.journal.sub', cam: 'day' },
  { path: '/prop-firms', dock: 'prop', titleKey: 'nav.propFirms', subtitleKey: 'pages.propFirms.sub', cam: 'prop' },
  { path: '/reports', dock: 'rep', titleKey: 'nav.reports', subtitleKey: 'pages.reports.sub', cam: 'rep' },
  { path: '/progress', dock: 'rep', titleKey: 'nav.progress', subtitleKey: 'pages.progress.sub', cam: 'rep' },
  { path: '/simulator', dock: 'rep', titleKey: 'nav.simulator', subtitleKey: 'pages.simulator.sub', cam: 'rep' },
  { path: '/notebook', dock: 'note', titleKey: 'nav.notebook', subtitleKey: 'pages.notebook.sub', cam: 'note' },
  { path: '/strategies', dock: 'note', titleKey: 'nav.strategies', subtitleKey: 'pages.strategies.sub', cam: 'note' },
  { path: '/replay', dock: 'more', titleKey: 'nav.replay', subtitleKey: 'pages.replay.sub', cam: 'replay' },
  { path: '/gallery', dock: 'more', titleKey: 'nav.pnlCards', subtitleKey: 'pages.gallery.sub', cam: 'gallery' },
  { path: '/brokers', dock: 'more', titleKey: 'nav.brokers', subtitleKey: 'pages.brokers.sub', cam: 'brokers' },
  { path: '/settings', dock: 'more', titleKey: 'nav.settings', subtitleKey: 'pages.settings.sub', cam: 'settings' },
];

/** Dock items, left to right. `to` is where a click goes; `group` lists the
 *  routes switched with the segmented control under the page title. */
export interface DockItem { id: DockId; labelKey: string; to: string; group?: string[] }

export const DOCK: DockItem[] = [
  { id: 'dash', labelKey: 'nav.dashboard', to: '/dashboard' },
  { id: 'flow', labelKey: 'nav.dailyFlow', to: '/daily-flow' },
  { id: 'day', labelKey: 'nav.diario', to: '/calendar', group: ['/calendar', '/trades', '/journal'] },
  { id: 'prop', labelKey: 'nav.propFirms', to: '/prop-firms' },
  { id: 'rep', labelKey: 'nav.reportsGroup', to: '/reports', group: ['/reports', '/progress', '/simulator'] },
  { id: 'note', labelKey: 'nav.notebook', to: '/notebook', group: ['/notebook', '/strategies'] },
];

/** "Más" popover entries (TRACE IA is an action, not a route). */
export const MORE: { to: string; labelKey: string }[] = [
  { to: '/replay', labelKey: 'nav.replay' },
  { to: '/gallery', labelKey: 'nav.pnlCards' },
  { to: '/brokers', labelKey: 'nav.brokers' },
  { to: '/settings', labelKey: 'nav.settings' },
];

/** Route meta for a pathname. Sub-routes (/prop-firms/:id) inherit their parent. */
export function routeFor(pathname: string): RouteMeta | undefined {
  const exact = ROUTES.find(r => r.path === pathname);
  if (exact) return exact;
  return ROUTES.find(r => pathname.startsWith(r.path + '/'));
}

/** Key that decides when the page transition runs: the pathname (query and
 *  hash changes — opening a note, switching a tab param — never replay it). */
export function pageKey(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function groupFor(pathname: string): string[] | undefined {
  const meta = routeFor(pathname);
  if (!meta) return undefined;
  return DOCK.find(d => d.id === meta.dock)?.group;
}
