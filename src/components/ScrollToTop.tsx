import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { routeFor } from '../layouts/sections';

/** Resets scroll on route changes. App routes are skipped: PageTransition does
 *  it once the old page has faded out, so it never jumps while leaving. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!routeFor(pathname)) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default ScrollToTop;
