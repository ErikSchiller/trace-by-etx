import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';

/** Texts that are lists in the locale files. */
export function useList() {
  const { t } = useTranslation();
  return <T,>(key: string, vars?: Record<string, unknown>) => t(key, { ...vars, returnObjects: true }) as unknown as T;
}

export function PageHero({ title, sub }: { title: string; sub: string }) {
  return <div className="mk-hero"><h1>{title}</h1><p className="mk-lead">{sub}</p></div>;
}

export function CTABanner() {
  const { t } = useTranslation();
  return (
    <section className="mk-cta">
      <h2>{t('ld.fin.h')}</h2>
      <p className="mk-lead">{t('ld.fin.p')}</p>
      <Link to="/register" className="mk-btn">{t('mk.nav.start')}</Link>
    </section>
  );
}

/** Questions that open in place. Native, so the page search of the browser finds the answers. */
export function Accordion({ items, firstOpen }: { items: [string, string][]; firstOpen?: boolean }) {
  return (
    <div className="mk-qa">
      {items.map(([q, a], i) => <details key={q} open={firstOpen && i === 0}><summary>{q}</summary><p>{a}</p></details>)}
    </div>
  );
}
