import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { LOOKS_LIVE } from '../../config/marketing';
import { Navbar } from '../../components/Marketing/Navbar';
import { Footer } from '../../components/Marketing/Footer';
import { Accordion, useList } from '../../components/Marketing/primitives';
import { useHashScroll } from '../../components/Marketing/useHashScroll';
import { OLD_SECTIONS } from '../../components/Marketing/links';
import { CookiesBanner } from '../../components/CookiesBanner';
import { startCamera, type Camera } from './camera';
import { LOOKS, type Look } from './look';
import { Scene } from './Scene';
import { Hero } from './Hero';
import { Climb } from './Climb';
import { Reports } from './Reports';
import { Flow } from './Flow';
import { Looks } from './Looks';
import { Ai } from './Ai';
import { Prices } from './Prices';
import '../../components/Marketing/marketing.css';
import './landing.css';

export default function Landing() {
  const { hash } = useLocation();
  const moved = OLD_SECTIONS[hash];
  return moved ? <Navigate to={moved} replace /> : <Page />;
}

function Page() {
  const { t, i18n } = useTranslation(), list = useList();
  const root = useRef<HTMLDivElement>(null), camera = useRef<Camera | null>(null);
  const [look, setLook] = useState<Look>('noche');
  const [loaded, setLoaded] = useState<Look[]>(['noche']);
  useHashScroll();

  useEffect(() => { document.title = t('ld.title'); }, [t, i18n.language]);
  useEffect(() => {
    camera.current = startCamera(root.current!);
    return () => { camera.current?.stop(); camera.current = null; };
  }, []);
  useEffect(() => { camera.current?.refresh(); }, [look]);   // each look has its own veil

  // Sections rise once, the first time they are seen.
  useEffect(() => {
    const seen = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { e.target.setAttribute('data-on', ''); seen.unobserve(e.target); } }), { threshold: .15 });
    root.current!.querySelectorAll('.rv').forEach(el => seen.observe(el));
    return () => seen.disconnect();
  }, []);

  // The other two pictures travel only when their section is near.
  useEffect(() => {
    const el = root.current!.querySelector('#aspectos');
    if (!el) return;
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLoaded([...LOOKS]); near.disconnect(); } }, { rootMargin: '900px 0px' });
    near.observe(el);
    return () => near.disconnect();
  }, []);

  return (
    <div className="mk ld" data-look={look} ref={root}>
      <Scene look={look} loaded={loaded} />
      <Navbar landing />
      <main>
        <Hero look={look} />
        <Climb />
        <Reports />
        <Flow />
        {LOOKS_LIVE && <Looks look={look} onPick={l => { setLoaded(a => (a.includes(l) ? a : [...a, l])); setLook(l); }} />}
        <Ai />
        <Prices />
        <section id="faq">
          <div className="mk-w ld-two ld-two--top">
            <div className="rv"><h2>{t('ld.faq.h')}</h2><Link to="/faq" className="mk-link" style={{ marginTop: 16 }}>{t('ld.faq.all')}</Link></div>
            <div className="mk-g ld-faq rv"><Accordion items={list('ld.faq.list', { n: PLANS.free.features.maxTradesPerMonth })} /></div>
          </div>
        </section>
        <section id="fin">
          <h2 className="rv">{t('ld.fin.h')}</h2>
          <p className="mk-lead rv">{t('ld.fin.p')}</p>
          <Link className="mk-btn rv" to="/register">{t('mk.nav.start')}</Link>
        </section>
      </main>
      <Footer />
      <CookiesBanner />
    </div>
  );
}
