import { lazy, Suspense, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { EMAIL_LISTS_LIVE } from '../../config/marketing';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { CTABanner, PageHero, useList } from '../../components/Marketing/primitives';
import './roadmap.css';

const AiWaitlistModal = lazy(() => Promise.all([import('../../components/UI/AiWaitlistModal'), import('../../i18n/app')]).then(([m]) => m));

export default function Roadmap() {
  const { t } = useTranslation(), list = useList();
  const [open, setOpen] = useState(false);
  const block = (k: string) => (
    <section className="mk-g rm" data-k={k}>
      <h2>{t(`pub.road.${k}`)}</h2>
      <ul className="rm-list">{list<string[]>(`pub.road.${k}L`).map(x => <li key={x}>{x}</li>)}</ul>
    </section>
  );
  return (
    <MarketingLayout title={t('mk.nav.roadmap')}>
      <PageHero title={t('pub.road.title')} sub={t('pub.road.sub')} />
      <div className="rm-all">
        {block('now')}
        {block('doing')}
        <section className="mk-g rm" id="ia">
          <div className="mk-sp" style={{ alignItems: 'center', flexWrap: 'wrap' }}><h2>TRACE IA</h2><span className="mk-tag mk-tag--ia">{t('pub.feat.soon')}</span></div>
          <p className="mk-mut" style={{ marginTop: 10 }}>{t('pub.road.iaP')}</p>
          <dl>{list<[string, string][]>('pub.road.iaL').map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          <p className="mk-mut">{t('pub.road.iaIn')}</p>
          {EMAIL_LISTS_LIVE && <button type="button" className="mk-btn mk-btn--ia" style={{ marginTop: 20 }} onClick={() => setOpen(true)}>{t('pub.road.wait')}</button>}
        </section>
        {block('later')}
      </div>
      {open && <Suspense fallback={null}><AiWaitlistModal open onClose={() => setOpen(false)} /></Suspense>}
      <CTABanner />
    </MarketingLayout>
  );
}
