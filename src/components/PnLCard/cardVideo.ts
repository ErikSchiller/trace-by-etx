import { cardToPng } from '../../utils/cardFonts';

/* ─────────────────────────────────────────────────────────────────────────
   PnL card as video. The card is drawn to pictures once (background, details
   and the finished card) and every frame is composed from them on a canvas.
   `draw(ctx, t)` depends only on t, and preview and export share it.
   The designs mark their parts with data-v: "hero" is the amount, a number is
   the turn in which a detail comes in, and "w" after it draws it from the left.
   ───────────────────────────────────────────────────────────────────────── */

export const DURATION = 5;
export const FPS = 30;
/** From here on the picture is the finished card, still. */
export const SETTLED = 2.9;
const BG = '#0a0a0c';
const COUNT_AT = 0.5, COUNT_FOR = 1.5;   // same length and ease as CountUp

export interface CardScene { w: number; h: number; draw: (ctx: CanvasRenderingContext2D, t: number) => void; dispose: () => void }

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const expoOut = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const cubicOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** When each turn starts, in seconds. The first two come in with the card, the rest after the amount. */
const startOf = (turn: number) => (turn <= 1 ? -1 : turn === 2 ? 0.3 : 1.05 + (turn - 3) * 0.16);

interface Part { turn: number; wipe: boolean; x: number; y: number; w: number; h: number }

/**
 * The characters of the amount, drawn by the browser with the card's own style.
 * A canvas cannot use the tabular figures that the card shows, so the count is
 * put together from these, with the spacing between each pair measured too.
 */
async function heroGlyphs(cs: CSSStyleDeclaration, sample: string) {
  const chars = [...new Set('0123456789' + sample + ',+-')];
  const size = parseFloat(cs.fontSize), pad = Math.ceil(size * 0.2), lh = parseFloat(cs.lineHeight) || size;
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:${Math.ceil(size * 12)}px;white-space:nowrap;`
    + `font:${cs.fontWeight} ${cs.fontSize}/${lh}px ${cs.fontFamily};letter-spacing:${cs.letterSpacing};font-variant-numeric:${cs.fontVariantNumeric};font-feature-settings:${cs.fontFeatureSettings};color:${cs.color}`;
  const span = (str: string, css: string, to: HTMLElement) => { const el = document.createElement('span'); el.textContent = str; el.style.cssText = css; to.append(el); return el; };
  const sheetEl = document.createElement('div');
  sheetEl.style.cssText = 'display:flex;flex-wrap:wrap;visibility:visible;opacity:1';
  const cells = chars.map(c => span(c, `display:block;padding:${pad}px`, sheetEl));
  const pairEl = document.createElement('div');
  pairEl.style.cssText = 'position:absolute;top:0;left:0';
  const singles = chars.map(c => span(c, 'position:absolute', pairEl));
  const pairs = chars.flatMap(a => chars.map(b => span(a + b, 'position:absolute', pairEl)));
  host.append(sheetEl, pairEl);
  // Under the open dialog and out of the page's flow, only while it is measured and drawn.
  host.style.zIndex = '-1';
  document.body.append(host);
  try {
    const o = sheetEl.getBoundingClientRect();
    const at = new Map(cells.map((el, i) => { const r = el.getBoundingClientRect(); return [chars[i], { x: Math.round(r.left - o.left), y: Math.round(r.top - o.top), w: Math.ceil(r.width), h: Math.ceil(r.height), ox: pad, oy: pad }] as const; }));
    const one = new Map(singles.map((el, i) => [chars[i], el.getBoundingClientRect().width]));
    const adv = new Map(pairs.map((el, i) => { const b = chars[i % chars.length]; return [el.textContent!, el.getBoundingClientRect().width - one.get(b)!] as const; }));
    pairEl.remove();
    const blob = await cardToPng(sheetEl, { width: Math.ceil(o.width), height: Math.ceil(o.height), scale: 1, bg: 'transparent' });
    const advance = (a: string, b?: string) => (b ? adv.get(a + b) : one.get(a)) ?? one.get(a) ?? size * 0.6;
    return { sheet: await createImageBitmap(blob), at, advance, width: (s: string) => [...s].reduce((n, c, i) => n + advance(c, s[i + 1]), 0) };
  } finally { host.remove(); }
}

/**
 * @param node the card as rendered by <PnLCard>, at any scale on screen
 * @param text the amount for a share (0..1) of the way
 */
export async function buildScene(node: HTMLElement, w: number, h: number, text: (share: number) => string, signal: AbortSignal): Promise<CardScene> {
  await Promise.all([document.fonts.load("800 100px 'Syne'", text(1)), document.fonts.load("700 100px 'Syne'"), document.fonts.load("500 20px 'Space Grotesk'")]);
  signal.throwIfAborted();

  const box = node.getBoundingClientRect(), k = w / box.width;
  const rectOf = (el: Element) => { const r = el.getBoundingClientRect(); return { x: (r.left - box.left) * k, y: (r.top - box.top) * k, w: r.width * k, h: r.height * k }; };
  const parts: Part[] = [...node.querySelectorAll<HTMLElement>('[data-v]:not([data-v="hero"])')].map(el => {
    // The curves draw a little outside their box (line ends, dots).
    const r = rectOf(el), pad = el.querySelector('svg path') ? 16 : 5;
    return { turn: parseInt(el.dataset.v!, 10), wipe: el.dataset.v!.endsWith('w'), x: Math.floor(r.x - pad), y: Math.floor(r.y - pad), w: Math.ceil(r.w + pad * 2), h: Math.ceil(r.h + pad * 2) };
  });

  const heroEl = node.querySelector<HTMLElement>('[data-v="hero"]')!;
  const cs = getComputedStyle(heroEl), hr = rectOf(heroEl);
  const shadow = /^(rgba?\([^)]*\)|#\w+)\s+\S+\s+\S+\s+([\d.]+)px/.exec(cs.textShadow);
  const centred = heroEl.hasAttribute('data-center');

  // Three pictures: what never moves, every detail, and the finished card.
  const layer = async (keep?: (el: Element) => boolean) => {
    const blob = await cardToPng(node, {
      width: w, height: h, scale: 1, bg: keep ? 'transparent' : BG,
      tweak: keep && (clone => { for (const el of [clone, ...clone.querySelectorAll<HTMLElement>('*')]) el.style.visibility = keep(el) ? 'visible' : 'hidden'; }),
    });
    signal.throwIfAborted();
    return createImageBitmap(blob);
  };
  const made: ImageBitmap[] = [];
  const add = (b: ImageBitmap) => { made.push(b); return b; };
  try {
    const back = add(await layer(el => !el.closest('[data-v]')));
    const details = add(await layer(el => { const v = el.closest<HTMLElement>('[data-v]')?.dataset.v; return !!v && v !== 'hero'; }));
    const final = add(await layer());
    signal.throwIfAborted();

    const glyphs = await heroGlyphs(cs, text(1));
    add(glyphs.sheet);
    signal.throwIfAborted();

    const drawHero = (ctx: CanvasRenderingContext2D, t: number) => {
      const seen = cubicOut((t - COUNT_AT) / 0.5);
      if (seen <= 0) return;
      const str = text(expoOut(clamp((t - COUNT_AT) / COUNT_FOR)));
      let x = centred ? hr.x + (hr.w - glyphs.width(str)) / 2 : hr.x;
      const y = Math.round(hr.y + 28 * (1 - seen));
      ctx.save();
      ctx.globalAlpha = seen;
      if (shadow) { ctx.shadowColor = shadow[1]; ctx.shadowBlur = parseFloat(shadow[2]) * ctx.getTransform().a; }
      for (let i = 0; i < str.length; i++) {
        const g = glyphs.at.get(str[i]);
        if (g) ctx.drawImage(glyphs.sheet, g.x, g.y, g.w, g.h, Math.round(x) - g.ox, y - g.oy, g.w, g.h);
        x += glyphs.advance(str[i], str[i + 1]);
      }
      ctx.restore();
    };

    let gone = false;
    return {
      w, h,
      draw(ctx, t) {
        if (gone) return;
        ctx.globalAlpha = 1;
        if (t >= SETTLED) { ctx.drawImage(final, 0, 0); return; }
        ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(back, 0, 0);
        for (const p of parts) {
          const x = (t - startOf(p.turn)) / (p.wipe ? 1.1 : 0.8);
          if (x <= 0) continue;
          const e = cubicOut(x);
          ctx.globalAlpha = p.wipe ? Math.min(1, x * 5) : e;
          const pw = p.wipe ? Math.max(1, p.w * (1 - Math.pow(1 - clamp(x), 2))) : p.w;
          ctx.drawImage(details, p.x, p.y, pw, p.h, p.x, p.y + (p.wipe ? 0 : 28 * (1 - e)), pw, p.h);
        }
        ctx.globalAlpha = 1;
        drawHero(ctx, t);
      },
      dispose() { gone = true; made.forEach(b => b.close()); },
    };
  } catch (err) { made.forEach(b => b.close()); throw err; }
}

/* ── Export ── */

const BITRATE = 9_000_000;
const H264 = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
const RECORDER = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1'];

export type VideoWay = { by: 'encoder'; codec: string } | { by: 'recorder'; mime: string } | null;

/** How this browser can write an H.264 MP4, or null if it cannot. */
export async function videoWay(w: number, h: number): Promise<VideoWay> {
  if (typeof VideoEncoder !== 'undefined') {
    for (const codec of H264) {
      try { if ((await VideoEncoder.isConfigSupported({ codec, width: w, height: h, bitrate: BITRATE, framerate: FPS })).supported) return { by: 'encoder', codec }; } catch { /* next one */ }
    }
  }
  if (typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype) {
    const mime = RECORDER.find(m => MediaRecorder.isTypeSupported(m));
    if (mime) return { by: 'recorder', mime };
  }
  return null;
}

export async function exportVideo(scene: CardScene, way: NonNullable<VideoWay>, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = scene.w; canvas.height = scene.h;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  try {
    if (way.by === 'recorder') return await record(scene, canvas, ctx, way.mime, onProgress, signal);
    // Graphics cards start with a coarse first picture, and that one is the video's cover.
    // Phones keep theirs: the processor alone would take too long.
    const phone = window.matchMedia?.('(pointer: coarse)').matches;
    const [first, second] = phone ? ['no-preference', 'prefer-software'] as const : ['prefer-software', 'no-preference'] as const;
    try { return await encode(scene, canvas, ctx, way.codec, first, onProgress, signal); } catch (err) {
      signal.throwIfAborted();
      console.warn('[cardVideo] retrying with the other encoder', err);
      return await encode(scene, canvas, ctx, way.codec, second, onProgress, signal);
    }
  } finally { canvas.width = canvas.height = 0; }
}

async function encode(scene: CardScene, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, codec: string, hardwareAcceleration: 'no-preference' | 'prefer-software', onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource } = await import('mediabunny');
  signal.throwIfAborted();
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new CanvasSource(canvas, { codec: 'avc', fullCodecString: codec, bitrate: BITRATE, keyFrameInterval: 1, latencyMode: 'quality', hardwareAcceleration });
  output.addVideoTrack(source, { frameRate: FPS });
  try {
    await output.start();
    const frames = DURATION * FPS;
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted();
      scene.draw(ctx, i / FPS);
      await source.add(i / FPS, 1 / FPS);
      onProgress((i + 1) / (frames + 6));
      // Lets the page paint the progress and hear a cancel.
      if (i % 4 === 3) await new Promise(r => setTimeout(r));
    }
    await output.finalize();
    signal.throwIfAborted();
    onProgress(1);
    return new Blob([target.buffer!], { type: 'video/mp4' });
  } catch (err) { await output.cancel().catch(() => {}); throw err; }
}

/** Real-time recording, for browsers without an H.264 encoder of their own. */
function record(scene: CardScene, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, mime: string, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    scene.draw(ctx, 0);
    const stream = canvas.captureStream(FPS);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: BITRATE });
    const chunks: Blob[] = [];
    let raf = 0, failed: unknown;
    const stop = (err?: unknown) => { failed ??= err; cancelAnimationFrame(raf); if (rec.state !== 'inactive') rec.stop(); };
    // In a hidden tab the frames stop, and the video would come out frozen.
    const onHide = () => { if (document.hidden) stop(new Error('hidden')); };
    const onAbort = () => stop(signal.reason);
    document.addEventListener('visibilitychange', onHide);
    signal.addEventListener('abort', onAbort);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onerror = () => stop(new Error('recorder'));
    rec.onstop = () => {
      document.removeEventListener('visibilitychange', onHide);
      signal.removeEventListener('abort', onAbort);
      stream.getTracks().forEach(t => t.stop());
      if (failed) reject(failed); else resolve(new Blob(chunks, { type: 'video/mp4' }));
    };
    rec.start();
    const t0 = performance.now();
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      scene.draw(ctx, Math.min(t, DURATION));
      // A little longer: recorders lose the first instants.
      onProgress(Math.min(1, t / (DURATION + 0.4)));
      if (t >= DURATION + 0.4) stop(); else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
}
