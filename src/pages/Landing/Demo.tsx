import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { LOOKS_LIVE } from '../../config/marketing';
import { useList } from '../../components/Marketing/primitives';
import { prefersReducedMotion } from '../../components/noche/motion';
import type { Look } from './look';

const TABS = ['dash', 'flow', 'day', 'prop', 'rep', 'note'] as const;
type Tab = (typeof TABS)[number];

/**
 * The real interface inside the page: public/demo/ in an iframe, driven by the
 * tabs. A cover keeps it from trapping the scroll until someone wants to use
 * it, and comes back when the demo leaves the screen.
 */
export function Demo({ look }: { look: Look }) {
  const { i18n, t } = useTranslation(), list = useList();
  const [tab, setTab] = useState<Tab>('dash');
  const [inUse, setInUse] = useState(false);
  const [near, setNear] = useState(false);
  const win = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false), seen = useRef(false), played = useRef(false);
  const state = useRef({ tab, look });
  useEffect(() => { state.current = { tab, look }; }, [tab, look]);

  const say = useCallback((m: object) => { if (ready.current) frame.current?.contentWindow?.postMessage(m, window.location.origin); }, []);
  const play = useCallback(() => {
    if (played.current || !ready.current || !seen.current) return;
    played.current = true;
    say({ play: 'dash' });
  }, [say]);

  // Download the demo once the page itself has finished loading.
  useEffect(() => {
    let timer = 0;
    const go = () => { timer = window.setTimeout(() => setNear(true), 300); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    return () => { window.clearTimeout(timer); window.removeEventListener('load', go); };
  }, []);

  // The demo says when it is ready: only our own frame, on our own origin, is heard.
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || !e.data?.ready) return;
      ready.current = true;
      say({ t: state.current.look, v: state.current.tab });
      play();
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [say, play]);
  useEffect(() => { say({ t: look }); }, [look, say]);

  // The demo is drawn at a fixed size and scaled to the window.
  useEffect(() => {
    const el = win.current!;
    const fit = () => el.style.setProperty('--k', String(el.clientWidth / (window.innerWidth <= 960 ? 390 : 1280)));
    const size = new ResizeObserver(fit);
    size.observe(el);
    const view = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio > .35) { seen.current = true; play(); }
      if (!e.isIntersecting) setInUse(false);
    }, { threshold: [0, .4] });
    view.observe(el);
    return () => { size.disconnect(); view.disconnect(); };
  }, [play]);

  const pick = (id: Tab, b: HTMLElement) => {
    setTab(id);
    say({ v: id });
    const row = b.closest('.ld-tabs')!;   // only sideways: the page must not jump
    row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <>
      <div className="ld-tabs" id="demo">
        <div className="mk-seg" role="group" aria-label={t('ld.demo.tabs')}>
          {TABS.map(id => <button key={id} type="button" aria-pressed={id === tab} onClick={e => pick(id, e.currentTarget)}>{t(`ld.demo.${id}.0`)}</button>)}
        </div>
      </div>
      <div className="ld-win" ref={win}>
        {near && (
          <iframe
            ref={frame} loading="lazy" title={t('ld.demo.frame')} tabIndex={inUse ? 0 : -1}
            src={`/demo/app.html?lang=${i18n.language === 'en' ? 'en' : 'es'}${LOOKS_LIVE ? '&looks=1' : ''}#demo`}
          />
        )}
        <button type="button" className="ld-cover" data-off={inUse || undefined} tabIndex={inUse ? -1 : 0} onClick={() => { setInUse(true); frame.current?.focus(); }}>
          <span>{t('ld.demo.cover')}</span>
        </button>
      </div>
      <p className="ld-cap mk-mut" aria-live="polite">{list<string[]>(`ld.demo.${tab}`)[1]} <span>{t('mk.sample')}.</span></p>
    </>
  );
}
