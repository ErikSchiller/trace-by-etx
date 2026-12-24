import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from '../noche/motion';

/** Takes the visitor to `#section`, both on arrival and from a link on the same page. */
export function useHashScroll() {
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useEffect(() => {
    const smooth = arrived.current && !prefersReducedMotion();
    arrived.current = true;
    if (!hash) return;
    // Two frames: the page resets its scroll first, and the sections need their size.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        let id = hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* keep it as it came */ }
        document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [hash, key]);
}
