import { localDateKey } from './dates';
/**
 * Dependency-free DOM → PNG. Clones the node, inlines computed styles so the
 * markup is self-contained, rasterizes via an SVG <foreignObject>, and returns
 * a PNG blob. Used for "copiar como imagen" / "compartir vista" in Reportes.
 */

const SKIP = new Set(['cursor', 'pointer-events', 'user-select', '-webkit-user-select', 'transition', 'animation']);

function inlineStyles(src: Element, dst: Element) {
  const cs = getComputedStyle(src);
  const parts: string[] = [];
  for (let i = 0; i < cs.length; i++) {
    const prop = cs[i];
    if (SKIP.has(prop)) continue;
    const val = cs.getPropertyValue(prop);
    if (val) parts.push(`${prop}:${val}`);
  }
  (dst as HTMLElement).setAttribute('style', parts.join(';'));
  const srcKids = src.children, dstKids = dst.children;
  for (let i = 0; i < srcKids.length; i++) inlineStyles(srcKids[i], dstKids[i]);
}

const asData = new Map<string, Promise<string>>();
/** A picture inside an SVG cannot load anything, so files travel as data URLs. */
export function toData(url: string): Promise<string> {
  let p = asData.get(url);
  if (!p) {
    p = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }).then(b => new Promise<string>((res, rej) => {
      const fr = new FileReader(); fr.onload = () => res(fr.result as string); fr.onerror = rej; fr.readAsDataURL(b);
    }));
    asData.set(url, p);
    p.catch(() => asData.delete(url));
  }
  return p;
}

/** Images and backgrounds that cannot be read (another site without permission) are left out. */
async function embedFiles(root: HTMLElement) {
  await Promise.all([root, ...root.querySelectorAll<HTMLElement>('*')].map(async el => {
    if (el instanceof HTMLImageElement && !el.src.startsWith('data:')) {
      el.removeAttribute('srcset');
      try { el.src = await toData(el.src); } catch { el.removeAttribute('src'); el.alt = ''; }
    }
    const bg = el.style?.backgroundImage ?? '';
    const url = /url\("?((?!data:|#)[^")]+)"?\)/.exec(bg)?.[1];
    if (url) el.style.backgroundImage = await toData(url).then(d => bg.replace(url, d), () => 'none');
  }));
}
const fontCss = () => toData('/fonts/onest.woff2').then(d => `<style>@font-face{font-family:Onest;src:url(${d}) format('woff2');font-weight:100 900}</style>`, () => '');

export interface PngOpts {
  bg?: string;
  /** Explicit native size — use when the node is rendered CSS-scaled on screen. */
  width?: number;
  height?: number;
  /** Output pixel-density multiplier (default: min(2, devicePixelRatio)). */
  scale?: number;
  /** Extra <style> with the fonts the node needs, as data URLs. */
  fonts?: () => Promise<string>;
  /** Families in `fonts` that must be in use before the picture is taken. */
  families?: string[];
  /** Last changes to the copy before it is drawn (to leave parts of it out). */
  tweak?: (clone: HTMLElement) => void;
}

const PROBE = 24;
/* A picture can say it is loaded while its fonts are still being decoded, and then
   the text comes out in the system's font. So under the picture there is a strip of
   narrow letters per family: until the font is in use they are as wide as monospace. */
const probeMarkup = (families: string[], y: number) => `<foreignObject x="0" y="${y}" width="${families.length * 200}" height="${PROBE}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;height:${PROBE}px">`
  + families.map((f, i) => `<span style="position:absolute;left:${i * 200}px;top:0;font:700 16px/${PROBE}px '${f}',monospace;color:transparent;background:#fff">iiiiiiiiiiiiiiiiiiii</span>`).join('') + '</div></foreignObject>';
function fontsInUse(img: HTMLImageElement, families: string[], y: number): boolean {
  const c = document.createElement('canvas');
  c.width = families.length * 200; c.height = PROBE;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, -y);
  const inked = (x: number) => ctx.getImageData(x, PROBE / 2, 1, 1).data[3] > 128;
  return families.every((_, i) => inked(i * 200 + 4) && !inked(i * 200 + 160));
}

export async function nodeToPngBlob(node: HTMLElement, opts: PngOpts = {}): Promise<Blob> {
  const rect = node.getBoundingClientRect();
  const width = Math.max(1, Math.ceil(opts.width ?? rect.width));
  const height = Math.max(1, Math.ceil(opts.height ?? node.scrollHeight ?? rect.height));
  const bg = opts.bg ?? getComputedStyle(document.documentElement).getPropertyValue('--export');

  const clone = node.cloneNode(true) as HTMLElement;
  inlineStyles(node, clone);
  clone.style.margin = '0';
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;

  opts.tweak?.(clone);
  await embedFiles(clone);
  const xml = new XMLSerializer().serializeToString(clone);
  const extra = await opts.fonts?.() ?? '';
  const families = extra ? opts.families ?? [] : [];
  const fullH = height + (families.length ? PROBE : 0);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${fullH}">` +
    `<foreignObject width="${width}" height="${height}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml">${await fontCss()}${extra}${xml}</div>` +
    `</foreignObject>${families.length ? probeMarkup(families, height) : ''}</svg>`;

  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const load = async () => {
    const im = new Image();
    im.width = width; im.height = fullH;
    await new Promise<void>((resolve, reject) => {
      im.onload = () => resolve();
      im.onerror = () => reject(new Error('image load failed'));
      im.src = url;
    });
    return im;
  };
  let img = await load();
  for (let i = 0; families.length && i < 25 && !fontsInUse(img, families, height); i++) {
    await new Promise(r => setTimeout(r, 40));
    // The same picture usually catches up; a new one does where it does not.
    if (i % 5 === 4) img = await load();
  }

  const scale = opts.scale ?? Math.min(2, window.devicePixelRatio || 1);
  const canvas = document.createElement('canvas');
  canvas.width = width * scale; canvas.height = height * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0);

  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyNodeImage(node: HTMLElement): Promise<'copied' | 'downloaded'> {
  const blob = await nodeToPngBlob(node);
  try {
    const CI = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
    if (navigator.clipboard && CI) { await navigator.clipboard.write([new CI({ 'image/png': blob })]); return 'copied'; }
  } catch { /* fall through */ }
  downloadBlob(blob, `trace-reporte-${localDateKey()}.png`);
  return 'downloaded';
}

export async function shareNodeImage(node: HTMLElement): Promise<'shared' | 'copied' | 'downloaded'> {
  const blob = await nodeToPngBlob(node);
  const file = new File([blob], `trace-reporte-${localDateKey()}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean; share?: (d: { files: File[]; title?: string }) => Promise<void> };
  if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
    try { await nav.share({ files: [file], title: 'Reporte TRACE' }); return 'shared'; } catch { /* fall through */ }
  }
  return copyNodeImage(node);
}
