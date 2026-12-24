import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { LOOKS_LIVE } from '../../config/marketing';
import { LogoMark } from '../UI/LogoMark';
import { NavDropdown } from './NavDropdown';
import { PRODUCT, RESOURCES } from './links';

/** Public header. The landing gets links to its own sections, the rest get the menus. */
export function Navbar({ landing = false }: { landing?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    const mark = () => top.current?.toggleAttribute('data-scrolled', window.scrollY > 12);
    mark();
    window.addEventListener('scroll', mark, { passive: true });
    return () => window.removeEventListener('scroll', mark);
  }, []);

  return (
    <header className="mk-top" ref={top}>
      <div className="mk-w mk-top__in">
        <Link to="/" className="mk-logo" aria-label={t('mk.nav.home')} onClick={() => { if (landing) window.scrollTo(0, 0); }}>
          <LogoMark size="md" showByEtx={false} color="var(--ink)" />
        </Link>
        <nav className="mk-nav" aria-label={t('mk.nav.aria')}>
          {landing ? (
            <>
              <Link to="#subida">{t('mk.nav.propFirms')}</Link>
              <Link to="#reportes">{t('mk.nav.reports')}</Link>
              {LOOKS_LIVE && <Link to="#aspectos">{t('mk.nav.looks')}</Link>}
              <Link to="#precios">{t('mk.nav.pricing')}</Link>
              <Link to="#faq">{t('mk.nav.faq')}</Link>
            </>
          ) : (
            <>
              <NavDropdown label={t('mk.nav.product')} items={PRODUCT} />
              <NavLink to="/funciones">{t('mk.nav.features')}</NavLink>
              <NavLink to="/brokers-soportados">{t('mk.nav.brokers')}</NavLink>
              <NavLink to="/precios">{t('mk.nav.pricing')}</NavLink>
              <NavDropdown label={t('mk.nav.resources')} items={RESOURCES} />
            </>
          )}
        </nav>
        <div className="mk-top__right">
          <Link to="/login">{t('mk.nav.login')}</Link>
          <Link to="/register" className="mk-btn mk-btn--sm">{t('mk.nav.start')}</Link>
          <button type="button" className="mk-burger" aria-label={t('mk.nav.open')} aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} aria-hidden="true" /></button>
        </div>
      </div>
      {open && <Sheet close={() => setOpen(false)} />}
    </header>
  );
}

/** Full-screen menu for phones: every public page, one tap away. */
function Sheet({ close }: { close: () => void }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // A native modal dialog keeps focus and Escape right and sits above the sticky header.
    const el = box.current;
    el?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => { el?.close(); document.documentElement.style.overflow = ''; };
  }, []);
  return (
    <dialog ref={box} className="mk-sheet" aria-label={t('mk.nav.aria')} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if ((e.target as Element).closest('a')) close(); }}>
      <div className="mk-sp" style={{ alignItems: 'center' }}>
        <LogoMark size="md" showByEtx={false} />
        <button type="button" className="mk-burger" aria-label={t('mk.nav.close')} onClick={close}><X size={20} aria-hidden="true" /></button>
      </div>
      <nav>
        <Link to="/#demo">{t('mk.nav.demo')}</Link>
        <Link to="/funciones">{t('mk.nav.features')}</Link>
        <Link to="/precios">{t('mk.nav.pricing')}</Link>
        <Link to="/brokers-soportados">{t('mk.nav.brokers')}</Link>
        <Link to="/faq">{t('mk.nav.faq')}</Link>
        <Link to="/roadmap">{t('mk.nav.roadmap')}</Link>
        <Link to="/changelog">{t('mk.nav.changelog')}</Link>
      </nav>
      <Link to="/register" className="mk-btn" style={{ marginTop: 28 }}>{t('mk.nav.start')}</Link>
      <Link to="/login" className="mk-btn mk-btn--quiet">{t('mk.nav.login')}</Link>
    </dialog>
  );
}

export default Navbar;
