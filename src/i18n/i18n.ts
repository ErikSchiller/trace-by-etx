import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { shellEs, shellEn } from './locales/shell';
import { dashboardEs, dashboardEn } from './locales/dashboard';
import { diaryEs, diaryEn } from './locales/diary';
import { propEs, propEn } from './locales/prop';
import { reportsEs, reportsEn } from './locales/reports';
import { accountEs, accountEn } from './locales/account';
import { dialogsEs, dialogsEn } from './locales/dialogs';
import { moreEs, moreEn } from './locales/more';
import { notebookEs, notebookEn } from './locales/notebook';

type Tree = { [k: string]: string | Tree };
/** Deep-merge surface modules into the base resources (later wins). */
function merge(...parts: Tree[]): Tree {
  const out: Tree = {};
  for (const p of parts) for (const [k, v] of Object.entries(p)) {
    const cur = out[k];
    out[k] = typeof v === 'object' && typeof cur === 'object' ? merge(cur, v) : v;
  }
  return out;
}

/**
 * App i18n (react-i18next). Migrated in tranches, namespaced by surface.
 * Tranche 1 covers the persistent chrome: sidebar, topbar, user menus,
 * upgrade banner, sync label, page titles, plan labels and common buttons.
 */
const es = {
  translation: {
    section: { principal: 'PRINCIPAL', analisis: 'ANÁLISIS', config: 'CONFIG' },
    nav: {
      dashboard: 'Dashboard', dailyFlow: 'Daily Flow', journal: 'Daily Journal', trades: 'Operaciones', notebook: 'Notebook', calendar: 'Calendario',
      reports: 'Reportes', progress: 'Progress Tracker', replay: 'Trade Replay', simulator: 'Simulador',
      propFirms: 'Prop Firms', gallery: 'Galería', brokers: 'Brokers', settings: 'Ajustes',
    },
    addTrade: 'Añadir operación',
    settings: {
      title: 'Ajustes',
      profile: 'Mi perfil', appearance: 'Apariencia', trading: 'Trading', plan: 'Plan y facturación',
      notifications: 'Notificaciones', language: 'Idioma y región', security: 'Seguridad',
      data: 'Datos y exportación', danger: 'Zona de peligro',
    },
    plan: { free: 'Plan Gratis', pro: 'Plan Pro', pro_ai: 'Plan Pro AI', founder: 'Fundador', freeShort: 'Gratis', proBadge: 'Pro ✓' },
    chrome: {
      version: 'v0.1.0 · Beta',
      syncNone: 'Sin datos aún',
      syncNow: 'Sincronizado ahora mismo',
      syncMin: 'Sincronizado hace {{n}} min',
      syncHour: 'Sincronizado hace {{n}} h',
      syncDay: 'Sincronizado hace {{n}} d',
    },
    topbar: {
      searchTitle: 'Buscar (Cmd+K)', searchAria: 'Buscar',
      filters: 'Filtros', dates: 'Fechas',
    },
    upgrade: { cta: '✦ Actualiza a Pro', sub: 'Desde €9.92/mes. Analíticas, brokers y más.', seePlans: 'Ver planes →' },
    userMenu: {
      profile: 'Mi perfil', appearance: 'Apariencia', plan: 'Plan y facturación',
      data: 'Datos y exportación', settings: 'Ajustes', upgrade: 'Actualizar a Pro',
      help: 'Ayuda y soporte', discord: 'Discord', logout: 'Cerrar sesión',
    },
    auth: {
      logoutConfirmTitle: '¿Cerrar sesión?',
      logoutConfirmDesc: 'Volverás a la pantalla de inicio de sesión.',
      sessionClosed: 'Sesión cerrada',
    },
    common: { save: 'Guardar', cancel: 'Cancelar', delete: 'Eliminar', add: 'Añadir', apply: 'Aplicar', close: 'Cerrar' },
    toast: { languageUpdated: 'Idioma actualizado a Español' },
  },
};

const en = {
  translation: {
    section: { principal: 'MAIN', analisis: 'ANALYSIS', config: 'CONFIG' },
    nav: {
      dashboard: 'Dashboard', dailyFlow: 'Daily Flow', journal: 'Daily Journal', trades: 'Trades', notebook: 'Notebook', calendar: 'Calendar',
      reports: 'Reports', progress: 'Progress Tracker', replay: 'Trade Replay', simulator: 'Simulator',
      propFirms: 'Prop Firms', gallery: 'Gallery', brokers: 'Brokers', settings: 'Settings',
    },
    addTrade: 'Add trade',
    settings: {
      title: 'Settings',
      profile: 'My profile', appearance: 'Appearance', trading: 'Trading', plan: 'Plan & billing',
      notifications: 'Notifications', language: 'Language & region', security: 'Security',
      data: 'Data & export', danger: 'Danger zone',
    },
    plan: { free: 'Free plan', pro: 'Pro plan', pro_ai: 'Pro AI plan', founder: 'Founder', freeShort: 'Free', proBadge: 'Pro ✓' },
    chrome: {
      version: 'v0.1.0 · Beta',
      syncNone: 'No data yet',
      syncNow: 'Synced just now',
      syncMin: 'Synced {{n}} min ago',
      syncHour: 'Synced {{n}} h ago',
      syncDay: 'Synced {{n}} d ago',
    },
    topbar: {
      searchTitle: 'Search (Cmd+K)', searchAria: 'Search',
      filters: 'Filters', dates: 'Dates',
    },
    upgrade: { cta: '✦ Upgrade to Pro', sub: 'From €9.92/mo. Analytics, brokers and more.', seePlans: 'See plans →' },
    userMenu: {
      profile: 'My profile', appearance: 'Appearance', plan: 'Plan & billing',
      data: 'Data & export', settings: 'Settings', upgrade: 'Upgrade to Pro',
      help: 'Help & support', discord: 'Discord', logout: 'Log out',
    },
    auth: {
      logoutConfirmTitle: 'Log out?',
      logoutConfirmDesc: "You'll return to the login screen.",
      sessionClosed: 'Logged out',
    },
    common: { save: 'Save', cancel: 'Cancel', delete: 'Delete', add: 'Add', apply: 'Apply', close: 'Close' },
    toast: { languageUpdated: 'Language changed to English' },
  },
};

function initialLang(): 'es' | 'en' {
  try {
    const s = JSON.parse(localStorage.getItem('trace_settings') || '{}');
    const l = s?.state?.language;
    return l === 'en' ? 'en' : 'es';
  } catch { return 'es'; }
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      es: { translation: merge(es.translation as Tree, shellEs as Tree, dashboardEs as Tree, diaryEs as Tree, propEs as Tree, reportsEs as Tree, notebookEs as unknown as Tree, moreEs as unknown as Tree, accountEs as unknown as Tree, dialogsEs as unknown as Tree) },
      en: { translation: merge(en.translation as Tree, shellEn as Tree, dashboardEn as Tree, diaryEn as Tree, propEn as Tree, reportsEn as Tree, notebookEn as unknown as Tree, moreEn as unknown as Tree, accountEn as unknown as Tree, dialogsEn as unknown as Tree) },
    },
    lng: initialLang(),
    fallbackLng: 'es',
    interpolation: { escapeValue: false },
  });
}

export default i18n;
export { useTranslation } from 'react-i18next';
