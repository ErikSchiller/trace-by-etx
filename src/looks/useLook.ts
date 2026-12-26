import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { usePlan } from '../hooks/usePlan';
import { useSettingsStore } from '../store/settingsStore';
import { prefersReducedMotion } from '../components/noche/motion';
import { loadLook, paintLook, pickLook, type Look } from './looks';
import { useLookStore, useLookView } from './lookStore';

export const TRIAL_MS = 12_000;
const accent = () => useSettingsStore.getState().accentColor;

/** Someone is in the middle of something: a dialog is open or a field has focus. */
export function isBusy() {
  if (document.querySelector('[aria-modal="true"]')) return true;
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|color|file)$/.test((el as HTMLInputElement).type));
}

/** Cross-fade the whole page from one look to the next. */
function fadeTo(look: Look) {
  const commit = () => { paintLook(look, accent()); flushSync(() => useLookView.setState({ shown: look })); };
  if (!document.startViewTransition || prefersReducedMotion() || document.hidden) { commit(); return; }
  const el = document.documentElement;
  el.dataset.lookFade = '';
  const vt = document.startViewTransition(async () => {
    commit();
    await document.querySelector<HTMLImageElement>('.n-scene__img')?.decode().catch(() => {});
  });
  vt.ready.catch(() => {});
  void vt.finished.catch(() => {}).then(() => { delete el.dataset.lookFade; });
}

/** Once per app shell: decides the look on screen and changes it at the right moment. */
export function useLook(pathname: string) {
  const allowed = usePlan().canDo('looks');
  const { look, mode } = useLookStore();
  const trial = useLookView(s => s.trial);
  const [now, setNow] = useState(() => new Date());
  const target: Look = trial ?? (allowed ? pickLook(look, mode, now) : 'noche');

  // Entering the app: already right before the first paint. Leaving: public pages are always Noche.
  const first = useRef(target);
  useState(() => useLookView.setState({ shown: target })); // before the scene renders, so it asks for one image only
  useLayoutEffect(() => {
    paintLook(first.current, accent());
    useLookView.setState({ shown: first.current });
    return () => { paintLook('noche', accent()); useLookView.setState({ shown: 'noche', trial: null, windowOpen: false }); };
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);

  // A change the user asked for happens at once. One that comes from the clock
  // waits, if they are busy, for the next navigation (this effect's last dependency).
  const choice = `${allowed}|${look}|${mode}|${trial}`;
  const last = useRef(choice);
  useEffect(() => {
    first.current = target;
    const asked = last.current !== choice;
    last.current = choice;
    if (target === useLookView.getState().shown) return;
    if (!asked && isBusy()) return;
    let live = true;
    void loadLook(target).then(() => {
      if (live && (asked || !isBusy())) fadeTo(target);
      else if (live) last.current = choice;
    });
    return () => { live = false; };
  }, [target, choice, pathname]);

  // End of a trial, never in the middle of something.
  useEffect(() => {
    if (!trial) return;
    if (allowed) { useLookView.setState({ trial: null }); return; }
    let id = window.setTimeout(function end() {
      if (isBusy()) id = window.setTimeout(end, 1000);
      else useLookView.setState({ trial: null });
    }, TRIAL_MS);
    return () => clearTimeout(id);
  }, [trial, allowed]);
}
