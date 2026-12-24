/**
 * The landing camera. One mountain sits behind the whole page; scrolling moves
 * the camera between the keyframes of each section. The same loop sets the
 * veil and draws the route from Phase 1 to Payout.
 *
 * Layout is read only in `measure` (load, resize, content changes). The loop
 * runs while something still has to move and then stops.
 */
import { prefersReducedMotion } from '../../components/noche/motion';

/** [zoom, x%, y%, veil, route]. A null veil is the look's own `--deep`. */
type Shot = [number, number, number, number | null, number];
type Frame = [number, number, number, number, number];

const PHONE = 960;
/** Section id → camera. Two entries when a phone needs its own framing. */
const CAM: Record<string, { wide: Shot; phone?: Shot }> = {
  top: { wide: [1.42, 19, 15, 0, 0], phone: [1.7, 0, 35, 0, 0] },
  demo: { wide: [1.5, 8, -14, .5, 0] },
  subida: { wide: [1.2, 9, 0, .14, 1], phone: [1.16, -1, 8, .1, 1] },
  reportes: { wide: [1.55, -20, -18, null, 0] },
  flow: { wide: [1.6, 22, -24, null, 0] },
  aspectos: { wide: [1.45, 22, 14, 0, 0], phone: [1.6, 0, 30, 0, 0] },
  ia: { wide: [1.5, -16, -10, null, 0] },
  precios: { wide: [1.6, 10, -26, null, 0] },
  faq: { wide: [1.5, -12, -20, null, 0] },
  fin: { wide: [1.5, 0, 25, 0, 0], phone: [1.6, 0, 30, 0, 0] },
};
/** Sections after the climb, in page order. Missing ones are skipped. */
const AFTER = ['reportes', 'flow', 'aspectos', 'ia', 'precios', 'faq', 'fin'];

/** How far up the route each stop sits, and where in the scroll its step begins. */
const STOPS = [.17, .51, .71, 1];
/** Share of the distance covered per 60 Hz frame; `frame` scales it to the real time passed. */
const EASE = .13;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface Camera { refresh: () => void; stop: () => void }

export function startCamera(root: HTMLElement): Camera {
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const cam = $<HTMLElement>('.ld-cam'), veil = $<HTMLElement>('.ld-veil'), route = $<SVGSVGElement>('.ld-route');
  const line = $<SVGPathElement>('.ld-route__line');
  const stops = [...root.querySelectorAll('.ld-route g')], steps = [...root.querySelectorAll('.ld-step')];
  const calm = prefersReducedMotion();

  let keys: [number, Frame][] = [];
  let climbTop = 0, climbRun = 1;
  let cur: Frame | null = null, raf = 0, last = 0;

  function measure() {
    const H = window.innerHeight, y = window.scrollY, phone = window.innerWidth <= PHONE;
    const deep = parseFloat(getComputedStyle(root).getPropertyValue('--deep')) || .66;
    const box = (id: string) => {
      const r = root.querySelector(`#${id}`)?.getBoundingClientRect();
      return r ? { top: r.top + y, height: r.height } : null;
    };
    const shot = (id: string): Frame => {
      const [z, x, yy, v, r] = (phone && CAM[id].phone) || CAM[id].wide;
      return [z, x, yy, v ?? deep, r];
    };
    const demo = box('demo')!, c = box('subida')!;
    climbTop = c.top;
    climbRun = Math.max(1, c.height - H);
    keys = [
      [0, shot('top')], [Math.max(1, demo.top - H * .55), shot('top')],
      [demo.top + H * .1, shot('demo')], [c.top - H * .55, shot('demo')],
      [c.top, shot('subida')], [c.top + c.height - H, shot('subida')],
    ];
    for (const id of AFTER) {
      const b = box(id);
      if (b) keys.push([b.top - H * .25, shot(id)], [Math.max(b.top - H * .2, b.top + b.height - H * .8), shot(id)]);
    }
    keys.sort((a, b) => a[0] - b[0]);
  }

  function target(y: number): Frame {
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1][0] <= y) i++;
    const [ya, a] = keys[i], [yb, b] = keys[Math.min(i + 1, keys.length - 1)];
    const s = yb > ya ? clamp((y - ya) / (yb - ya), 0, 1) : 0, q = s * s * (3 - 2 * s);
    return a.map((v, j) => v + (b[j] - v) * q) as Frame;
  }

  function frame(now: number) {
    const ease = 1 - (1 - EASE) ** (Math.min(last ? now - last : 16.7, 100) / 16.7);
    const y = window.scrollY, to = target(y);
    let moving = false;
    if (!cur || calm) cur = to;
    else cur = cur.map((v, i) => {
      const d = to[i] - v;
      if (Math.abs(d) <= .002) return to[i];
      moving = true;
      return v + d * ease;
    }) as Frame;

    const [zoom, x, yy, v, r] = cur, max = (zoom - 1) * 50;   // never past the edge of the picture
    cam.style.transform = `translate(${clamp(x, -max, max)}%, ${clamp(yy, -max, max)}%) scale(${zoom})`;
    veil.style.opacity = String(v);
    route.style.opacity = String(r);

    const p = clamp((y - climbTop) / climbRun, 0, 1), n = Math.min(3, Math.floor(p * 4)), part = p * 4 - n;
    const from = n ? STOPS[n - 1] : 0;
    line.style.strokeDashoffset = String(calm ? 0 : 1000 - 1000 * (from + (STOPS[n] - from) * Math.min(1, part * 1.7)));
    stops.forEach((g, i) => g.toggleAttribute('data-done', calm || i < n || (i === n && part > .52)));
    steps.forEach((s, i) => s.toggleAttribute('data-on', i === n));

    last = moving ? now : 0;
    raf = moving ? requestAnimationFrame(frame) : 0;
  }

  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const refresh = () => { measure(); kick(); };
  const watch = new ResizeObserver(refresh);
  watch.observe(root);
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', refresh);
  refresh();

  return {
    refresh,
    stop() {
      cancelAnimationFrame(raf);
      raf = -1;                       // a late event cannot start it again
      watch.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', refresh);
    },
  };
}
