import { nodeToPngBlob, toData, type PngOpts } from './domImage';

/** Syne and Space Grotesk for the exportable PnL cards. Only the app needs them,
 *  so the public pages never wait for Google Fonts. */
const HREF = 'https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@300;400;500;600;700&display=swap';

if (typeof document !== 'undefined' && !document.querySelector(`link[href="${HREF}"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = HREF;
  document.head.append(link);
}

let embedded: Promise<string> | undefined;
/** The same faces as data, for a picture: an SVG image cannot reach the page's fonts. */
export function cardFontCss(): Promise<string> {
  embedded ??= (async () => {
    const css = await fetch(HREF).then(r => { if (!r.ok) throw new Error('fonts'); return r.text(); });
    // One file holds every weight of a family: it goes in once, for the whole range.
    const files = new Map<string, { family: string; weights: number[] }>();
    for (const [, face] of css.matchAll(/\/\* latin \*\/\s*@font-face\s*{([^}]*)}/g)) {
      const url = /url\(([^)]+)\)/.exec(face)?.[1], family = /font-family:\s*([^;]+)/.exec(face)?.[1];
      if (!url || !family) continue;
      const f = files.get(url) ?? { family, weights: [] };
      f.weights.push(Number(/font-weight:\s*(\d+)/.exec(face)?.[1] ?? 400));
      files.set(url, f);
    }
    if (!files.size) throw new Error('fonts');
    const faces = await Promise.all([...files].map(async ([url, f]) =>
      `@font-face{font-family:${f.family};font-weight:${Math.min(...f.weights)} ${Math.max(...f.weights)};src:url(${await toData(url)}) format('woff2')}`));
    return `<style>${faces.join('')}</style>`;
  })();
  embedded.catch(() => { embedded = undefined; });
  // Without a connection the picture still comes out, with the system's font.
  return embedded.catch(() => '');
}

/** Texts that take one line on screen stay on one line: rounding must not break them in the picture. */
function keepLines(node: HTMLElement, clone: HTMLElement) {
  const copies = clone.querySelectorAll<HTMLElement>('*');
  node.querySelectorAll<HTMLElement>('*').forEach((el, i) => {
    if (el.children.length || !el.textContent?.trim()) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = new Set([...range.getClientRects()].map(r => Math.round(r.top)));
    if (tops.size === 1 && copies[i]?.style) copies[i].style.whiteSpace = 'nowrap';
  });
}

/** A PnL card as a PNG, with its own fonts, laid out like on screen. */
export async function cardToPng(node: HTMLElement, opts: PngOpts): Promise<Blob> {
  // Measured before the fonts arrive, the texts would keep the size of the system's font.
  await Promise.all(["800 100px 'Syne'", "700 100px 'Syne'", ...[400, 500, 600, 700].map(w => `${w} 20px 'Space Grotesk'`)].map(f => document.fonts.load(f, 'A€0'))).catch(() => {});
  return nodeToPngBlob(node, { ...opts, fonts: cardFontCss, families: ['Syne', 'Space Grotesk'], tweak: clone => { keepLines(node, clone); opts.tweak?.(clone); } });
}
