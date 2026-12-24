import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface Point { x: number; y: number }
/** Where a menu opens when it hangs from a button. */
export const below = (el: Element): Point => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.bottom + 6 }; };

/**
 * Floating menu at a point of the screen. It is drawn in the body, because the
 * glass cards would otherwise clip it, and always stays inside the window.
 */
export function Menu({ at, onClose, label, children, width = 220 }: { at: Point; onClose: () => void; label: string; children: ReactNode; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(at);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => setPos({ x: Math.max(8, Math.min(at.x, window.innerWidth - el.offsetWidth - 8)), y: Math.max(8, Math.min(at.y, window.innerHeight - el.offsetHeight - 8)) });
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [at.x, at.y]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
    const down = (e: PointerEvent) => { if (!el.contains(e.target as Node)) close.current(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close.current(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const items = [...el.querySelectorAll<HTMLElement>('button')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    };
    document.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
      if (el.contains(document.activeElement) || document.activeElement === document.body) prev?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(<div ref={ref} className="n-pop nb-menu" role="menu" aria-label={label} style={{ left: pos.x, top: pos.y, width }}>{children}</div>, document.body);
}

export function MenuItem({ children, onClick, danger, icon }: { children: ReactNode; onClick: () => void; danger?: boolean; icon?: ReactNode }) {
  return <button type="button" role="menuitem" className={`n-pop__item${danger ? ' n-pop__item--danger' : ''}`} onClick={onClick}>{icon}{children}</button>;
}
