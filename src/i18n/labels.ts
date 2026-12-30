import type { TFunction } from 'i18next';
import i18n from './i18n';
import { parseDateKey } from '../utils/dates';

/* Display helpers for values that are stored as codes or as Spanish text.
   They only change what is shown, never what is saved. */

const lookup = (t: TFunction, key: string, value: string): string => {
  const map = t(key, { returnObjects: true, nsSeparator: false }) /* some texts have a colon */ as unknown as Record<string, string>;
  return (map && typeof map === 'object' && map[value]) || value;
};
/** Error tags are stored in Spanish; anything unknown is shown as written. */
export const errorLabel = (t: TFunction, tag: string) => lookup(t, 'lbl.err', tag);
/** Default checklist/rule texts are seeded in Spanish; user texts pass through. */
export const templateLabel = (t: TFunction, text: string) => lookup(t, 'lbl.tpl', text);
/** Affiliate offers are written in Spanish in config/affiliates.ts. */
export const affiliateText = (t: TFunction, text: string) => lookup(t, 'pf.aff.offer', text).replace('de descuento', t('pf.aff.off'));
/** Default collections, note templates and sample goals are written in Spanish; the user's own texts pass through. */
export const notebookText = (t: TFunction, text: string) => lookup(t, 'nb.text', text);
/** Routine templates and suggested habits, same rule. */
export const routineText = (t: TFunction, text: string) => lookup(t, 'pg.txt', text);
/** Onboarding options and sign-in errors: stored or thrown in Spanish. */
export const onboardingText = (t: TFunction, text: string) => lookup(t, 'ob.o', text);
export const authError = (t: TFunction, text: string) => lookup(t, 'au.msg', text);
/** Undo messages are written by the stores in Spanish. */
export const undoText = (t: TFunction, text: string) => lookup(t, 'undoMsg', text);
export const sessionLabel = (t: TFunction, s: string) => lookup(t, 'lbl.session', s);
export const directionLabel = (t: TFunction, d: string) => lookup(t, 'lbl.dir', d);

const locale = () => (i18n.language === 'en' ? 'en-US' : 'es-ES');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (key: string, o: Intl.DateTimeFormatOptions) => cap(new Intl.DateTimeFormat(locale(), o).format(parseDateKey(key)));

/** "Miércoles, 23 de diciembre" */
export const longDay = (key: string) => fmt(key, { weekday: 'long', day: 'numeric', month: 'long' });
/** "Miércoles 23" */
export const weekdayDay = (key: string) => `${fmt(key, { weekday: 'long' })} ${parseDateKey(key).getDate()}`;
/** "23 dic 2026" */
export const shortDate = (key: string) => fmt(key, { day: 'numeric', month: 'short', year: 'numeric' });
/** "23 dic" */
export const dayMonth = (key: string) => fmt(key, { day: 'numeric', month: 'short' });
/** "Diciembre 2026" */
export const monthYear = (y: number, m: number) => `${cap(new Intl.DateTimeFormat(locale(), { month: 'long' }).format(new Date(y, m, 1)))} ${y}`;
/** Weekday name for 0 (Sunday) to 6: "Lunes" / "Lun". */
export const weekdayName = (i: number, style: 'long' | 'short' = 'long') => cap(new Intl.DateTimeFormat(locale(), { weekday: style }).format(new Date(2023, 0, 1 + i)));
/** "2026-12" → "Dic" */
export const monthShort = (key: string) => fmt(`${key.slice(0, 7)}-01`, { month: 'short' });
export const decimal1 = (n: number) => n.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function relTime(t: TFunction, iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return t('lbl.rel.now');
  if (m < 60) return t('lbl.rel.min', { n: m });
  if (m < 1440) return t('lbl.rel.hour', { n: Math.floor(m / 60) });
  return t('lbl.rel.day', { n: Math.floor(m / 1440) });
}
