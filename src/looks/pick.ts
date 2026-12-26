/** The three looks, without anything of the browser: vite.config.ts reads this file too. */
export type Look = 'noche' | 'niebla' | 'cristal';
export type LookMode = 'fixed' | 'daily' | 'hours';
export const LOOKS: Look[] = ['noche', 'niebla', 'cristal'];
export const LOOK_MODES: LookMode[] = ['fixed', 'daily', 'hours'];

const FILE: Record<Look, string> = { noche: 'noche', niebla: 'niebla', cristal: 'hielo' };
export const lookImage = (l: Look) => ({ full: `/noche/${FILE[l]}.webp`, small: `/noche/${FILE[l]}-sm.webp` });
/** Browser bar on phones: the same colour as the edge of the scene. */
export const LOOK_THEME: Record<Look, string> = { noche: '#05070d', niebla: '#dfe5ee', cristal: '#0c2f7d' };

/**
 * Which look a choice means right now, in the user's local time.
 * Self-contained on purpose: vite.config.ts also writes it into index.html, so
 * the first paint and the app can never disagree.
 */
export function pickLook(look: string, mode: string, now: Date): Look {
  const all: Look[] = ['noche', 'niebla', 'cristal'];
  if (mode === 'hours') { const h = now.getHours(); return h >= 7 && h < 14 ? 'niebla' : h >= 14 && h < 20 ? 'cristal' : 'noche'; }
  if (mode === 'daily') return all[(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5) % 3];
  return all.indexOf(look as Look) >= 0 ? (look as Look) : 'noche';
}
