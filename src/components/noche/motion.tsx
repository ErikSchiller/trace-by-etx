import {
  Suspense, createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type ElementType, type ReactNode, type HTMLAttributes,
} from 'react';
import { usePrivacy } from '../../store/privacyStore';

/* ─────────────────────────────────────────────────────────────────────────
   Noche motion primitives.
   - PageTransition: freezes the old page for a 200ms exit, then mounts the
     new one. The last navigation always wins; clicks are never blocked.
   - Reveal / useReveal: card entry (opacity 0, y 22px, scale .985 → 850ms,
     60ms stagger capped at 12). Runs only for elements mounted right after
     a navigation — never on store updates, typing, filtering or StrictMode.
   - CountUp: rAF count-up written straight to the DOM through a ref.
   ───────────────────────────────────────────────────────────────────────── */

export const EXIT_MS = 200;
const ENTRY_WINDOW_MS = 1200;   // elements mounting later than this after a navigation don't animate
const STAGGER_MS = 60;
const STAGGER_CAP = 12;
const COUNT_MS = 1500;

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

interface PageEntry { enteredAt: number }
const PageEntryContext = createContext<PageEntry>({ enteredAt: 0 });
export const usePageEntry = () => useContext(PageEntryContext);

/** True when an element mounting now belongs to the page's entry. */
function useEntryAnimation(): boolean {
  const { enteredAt } = usePageEntry();
  const [animate] = useState(() => !prefersReducedMotion() && performance.now() - enteredAt < ENTRY_WINDOW_MS);
  return animate;
}

/* ── PageTransition ── */

interface PageTransitionProps {
  /** Changes when the page should transition (pathname, never query/hash). */
  pageKey: string;
  children: ReactNode;
  /** Shown while a lazy page downloads (the shell and scene stay put). */
  fallback?: ReactNode;
}

/** Restarts the entry clock when the page really mounts, so a lazy page that
 *  took a while to download still gets its full entrance. */
function EntryStamp({ entry }: { entry: PageEntry }) {
  useState(() => { entry.enteredAt = performance.now(); return null; });
  return null;
}

export function PageTransition({ pageKey, children, fallback = null }: PageTransitionProps) {
  const [shown, setShown] = useState(() => ({ key: pageKey, entry: { enteredAt: performance.now() } as PageEntry }));
  const frozen = useRef<ReactNode>(children);

  const leaving = pageKey !== shown.key;
  // Keep the latest render of the current page; while leaving, keep showing
  // the old page exactly as it was.
  if (!leaving) frozen.current = children;

  useEffect(() => {
    if (pageKey === shown.key) return;
    // Every new navigation cancels the previous timer: the last click wins.
    const timer = window.setTimeout(() => {
      window.scrollTo(0, 0);
      setShown({ key: pageKey, entry: { enteredAt: performance.now() } });
    }, prefersReducedMotion() ? 0 : EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [pageKey, shown.key]);

  return (
    <PageEntryContext.Provider value={shown.entry}>
      <div className="n-page" key={shown.key} data-leaving={leaving ? 'true' : undefined}>
        <Suspense fallback={fallback}>
          <EntryStamp entry={shown.entry} />
          {leaving ? frozen.current : children}
        </Suspense>
      </div>
    </PageEntryContext.Provider>
  );
}

/* ── Reveal ── */

/** Whether the element mounted as part of its page's entrance. */
export { useEntryAnimation };

export function useReveal(index: number): { className: string; style: CSSProperties } {
  const animate = useEntryAnimation();
  if (!animate) return { className: 'n-el', style: {} };
  return { className: 'n-el n-reveal', style: { ['--i' as string]: Math.min(Math.max(index, 0), STAGGER_CAP) } };
}

type RevealProps<T extends ElementType> = {
  index?: number;
  as?: T;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>;

export function Reveal<T extends ElementType = 'div'>({ index = 0, as, className, style, children, ...rest }: RevealProps<T>) {
  const r = useReveal(index);
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag {...rest} className={[r.className, className].filter(Boolean).join(' ')} style={{ ...r.style, ...style }}>
      {children}
    </Tag>
  );
}

/* ── CountUp ── */

const expoOut = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

interface CountUpProps {
  value: number;
  format: (v: number) => string;
  /** Stagger index of the card it sits in (delay = index × 60ms). */
  index?: number;
  /** Length of the count in ms. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

/**
 * Counts from 0 on first view (when mounted with its page) and from the old
 * value to the new one when the value changes in place. Writes to the DOM via
 * a ref — no React render per frame — and always ends on format(value).
 */
export function CountUp({ value, format, index = 0, duration = COUNT_MS, className, style, title }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);   // number currently on screen
  const raf = useRef<number | undefined>(undefined);
  const settled = useRef(false);                // has reached a value at least once (StrictMode-safe)
  const fromZero = useEntryAnimation();
  const hidden = usePrivacy(s => s.hidden);
  const fmt = useRef(format);
  fmt.current = format;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const to = Number.isFinite(value) ? value : 0;
    const first = !settled.current;
    const from = first ? (fromZero ? 0 : to) : (shown.current ?? to);
    const finish = () => { settled.current = true; shown.current = to; el.textContent = fmt.current(value); };

    if (from === to || prefersReducedMotion() || document.hidden) { finish(); return; }

    const delay = first ? Math.min(index, STAGGER_CAP) * STAGGER_MS : 0;
    const t0 = performance.now();
    shown.current = from;
    el.textContent = fmt.current(from);
    const step = (t: number) => {
      const x = Math.min(1, Math.max(0, (t - t0 - delay) / duration));
      if (x >= 1 || document.hidden) { finish(); return; }
      const v = from + (to - from) * expoOut(x);
      shown.current = v;
      el.textContent = fmt.current(v);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current !== undefined) cancelAnimationFrame(raf.current); };
    // index/duration/fromZero only matter for the first run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Re-render with a new formatter (currency change, amounts hidden) without animating.
  useEffect(() => {
    if (ref.current && shown.current === value) ref.current.textContent = format(value);
  }, [format, value, hidden]);

  return <span ref={ref} className={className} style={style} title={title} />;
}
