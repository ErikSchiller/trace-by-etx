/**
 * Texts of the authenticated app (and sign-in). Loaded together with the first
 * page that needs them, so the public site never downloads them.
 */
import i18n, { merge, type Tree } from './i18n';
import { dashboardEs, dashboardEn } from './locales/dashboard';
import { diaryEs, diaryEn } from './locales/diary';
import { propEs, propEn } from './locales/prop';
import { reportsEs, reportsEn } from './locales/reports';
import { notebookEs, notebookEn } from './locales/notebook';
import { moreEs, moreEn } from './locales/more';
import { accountEs, accountEn } from './locales/account';
import { dialogsEs, dialogsEn } from './locales/dialogs';
import { lookEs, lookEn } from './locales/look';
import { quickEs, quickEn } from './locales/quick';
import { strategiesEs, strategiesEn } from './locales/strategies';

const all = (...parts: unknown[]) => merge(...(parts as Tree[]));

i18n.addResourceBundle('es', 'translation', all(dashboardEs, diaryEs, propEs, reportsEs, notebookEs, moreEs, accountEs, dialogsEs, lookEs, quickEs, strategiesEs), true, true);
i18n.addResourceBundle('en', 'translation', all(dashboardEn, diaryEn, propEn, reportsEn, notebookEn, moreEn, accountEn, dialogsEn, lookEn, quickEn, strategiesEn), true, true);
