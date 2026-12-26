/** Putting a look on the page. Colours live in styles/looks.css; the store in lookStore.ts. */
import { LOOK_THEME, lookImage, type Look } from './pick';
export * from './pick';

/** Download and decode the image first, so the change never shows an empty sky. */
export async function loadLook(l: Look): Promise<void> {
  const img = new Image();
  const { full, small } = lookImage(l);
  img.src = window.matchMedia('(max-width: 960px)').matches ? small : full;
  try { await img.decode(); } catch { /* offline: the look's own flat colour stands in */ }
}

/* ── Accent colour ──
   The default accent takes each look's own blue. One picked by the user is
   moved towards black or white just enough to be readable where it is used. */
export const DEFAULT_ACCENT = '#4f8fff';
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const hex = (c: RGB) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const lum = (c: RGB) => { const [r, g, b] = c.map(v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: RGB, b: RGB) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** First mix of `c` with black or white that reaches `min` against `on`. */
function readable(c: RGB, on: RGB, min: number): RGB {
  const end = lum(on) > 0.18 ? 0 : 255;
  for (let k = 0; k < 1; k += 0.04) { const m = c.map(v => v + (end - v) * k) as RGB; if (ratio(m, on) >= min) return m; }
  return [end, end, end];
}
/** The hardest background each colour meets: on the scene, on a card, on a winning day. */
const ON: Record<Look, { scene: string; card: string; win: string }> = {
  noche: { scene: '#1c2c4d', card: '#1a2542', win: '#25386a' },
  niebla: { scene: '#c3ccda', card: '#dadfe8', win: '#0f1524' },
  cristal: { scene: '#2a55a8', card: '#b9caec', win: '#a4c0f3' },
};
const ACCENT_VARS = ['--blue', '--on-blue', '--sc-blue', '--g-blue', '--win-blue'];

export function applyAccent(accent: string, look: Look) {
  const st = document.documentElement.style;
  if (!/^#[0-9a-fA-F]{6}$/.test(accent) || accent.toLowerCase() === DEFAULT_ACCENT) { ACCENT_VARS.forEach(v => st.removeProperty(v)); return; }
  const c = rgb(accent), on = ON[look], card = rgb(on.card);
  const fill = readable(c, card, 3);
  const dark = rgb('#04112b'), white: RGB = [255, 255, 255];
  const vals = [fill, ratio(dark, fill) >= ratio(white, fill) ? dark : white, readable(c, rgb(on.scene), 4.6), readable(c, card, 4.6), readable(c, rgb(on.win), 4.6)];
  ACCENT_VARS.forEach((v, i) => st.setProperty(v, hex(vals[i])));
}

export const currentLook = () => (document.documentElement.dataset.look as Look | undefined) ?? 'noche';

/** Put a look on the page: tokens, accent and browser bar. No animation. */
export function paintLook(l: Look, accent: string) {
  const el = document.documentElement;
  if (l === 'noche') delete el.dataset.look; else el.dataset.look = l;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', LOOK_THEME[l]);
  applyAccent(accent, l);
}
