import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { SUPPORT_EMAIL } from '../../config/social';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { Accordion, CTABanner, PageHero, useList } from '../../components/Marketing/primitives';
import { eur } from '../../components/Marketing/prices';
import './faq.css';

type Topic = [string, [string, string][]];
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function FAQ() {
  const { t } = useTranslation(), list = useList();
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState('');
  const p = PLANS.pro;
  const topics = list<Topic[]>('pub.faq.list', { total: eur(p.yearlyTotal ?? 0), month: eur(p.yearlyPrice ?? 0), save: p.savingsPercent, contact: SUPPORT_EMAIL ? t('pub.faq.mail', { mail: SUPPORT_EMAIL }) : t('pub.faq.noMail') });
  const q = plain(search.trim());
  const shown = q
    ? topics.map(([name, qa]): Topic => [name, qa.filter(x => plain(x.join(' ')).includes(q))]).filter(([, qa]) => qa.length)
    : [topics[active]];

  return (
    <MarketingLayout title={t('pub.faq.title')}>
      <PageHero title={t('pub.faq.title')} sub={t('pub.faq.sub')} />
      <div className="fq">
        <div className="fq-side">
          <div className="mk-g fq-search"><input type="search" className="mk-input" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('pub.faq.search')} aria-label={t('pub.faq.search')} /></div>
          {!q && (
            <div className="fq-topics" role="group" aria-label={t('pub.faq.cats')}>
              {topics.map(([name], i) => <button key={name} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>{name}</button>)}
            </div>
          )}
        </div>
        <div className="fq-list" aria-live="polite">
          {shown.length === 0 && <p className="mk-g">{t('pub.faq.none', { q: search.trim() })}</p>}
          {shown.map(([name, qa]) => <section key={name} className="mk-g"><h2>{name}</h2><Accordion items={qa} firstOpen={!q} /></section>)}
        </div>
      </div>
      <CTABanner />
    </MarketingLayout>
  );
}
