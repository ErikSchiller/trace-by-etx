import { useEffect } from 'react';

const BRAND = 'TRACE';
const HOME_TITLE = 'TRACE: el journal para cuentas de fondeo';

/**
 * Sets document.title to "<page> — TRACE" while mounted (or the branded home
 * title when no page is given), restoring the previous title on unmount.
 *
 * Pass `null` to skip entirely (no set, no restore) — used by the app layout
 * on dynamic routes so a child page can own the title (e.g. a firm name).
 */
export function usePageTitle(page?: string | null) {
  useEffect(() => {
    if (page === null) return;
    const prev = document.title;
    const mine = page ? `${page} — ${BRAND}` : HOME_TITLE;
    document.title = mine;
    // A page leaving with a transition must not take the title from the next one.
    return () => { if (document.title === mine) document.title = prev; };
  }, [page]);
}

export default usePageTitle;
