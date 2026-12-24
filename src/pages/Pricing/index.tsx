import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { Check, Minus } from 'lucide-react';
import { PLANS } from '../../config/plans';
import { LOOKS_LIVE } from '../../config/marketing';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { Accordion, CTABanner, PageHero, useList } from '../../components/Marketing/primitives';
import { CycleSwitch, FounderCard, PlanCard, eur, type Cycle } from '../../components/Marketing/prices';
import './pricing.css';

export default function Pricing() {
  const { t } = useTranslation(), list = useList();
  const [cycle, setCycle] = useState<Cycle>('annual');
  const { maxTradesPerMonth: trades, maxNotebookFolders: folders } = PLANS.free.features;
  const looks = (k: string) => (LOOKS_LIVE ? [t(`pub.price.${k}`)] : []);
  const items = (key: string, extra: string[] = [], off?: string) => (
    <ul className={`mk-list${key === 'ai' ? ' mk-list--ia' : ''}`}>
      {[...list<string[]>(`pub.price.${key}`, { trades, folders }), ...extra].map(x => <li key={x}>{x}</li>)}
      {off && list<string[]>(`pub.price.${off}`).map(x => <li key={x} data-off><span className="mk-sr">{t('pub.price.no')}: </span>{x}</li>)}
    </ul>
  );
  const cell = (v: string) => (v === '+' ? <Check size={18} aria-label="✓" /> : v === '-' ? <Minus size={18} aria-label={t('pub.price.no')} /> : v);

  return (
    <MarketingLayout title={t('pub.price.title')}>
      <div className="pr-head"><PageHero title={t('ld.price.h')} sub={t('pub.price.sub')} /><CycleSwitch value={cycle} onChange={setCycle} /></div>
      <div className="mk-plans">
        <PlanCard id="free" cycle={cycle}>{items('free', looks('looksFree'), 'freeOff')}</PlanCard>
        <PlanCard id="pro" cycle={cycle}>{items('pro', looks('looksPro'), 'proOff')}</PlanCard>
        <PlanCard id="pro_ai" cycle={cycle}>{items('ai')}</PlanCard>
      </div>
      <FounderCard><ul className="mk-list pr-founder">{list<string[]>('pub.price.founder').map(x => <li key={x}>{x}</li>)}</ul></FounderCard>

      <section className="mk-sec">
        <h2>{t('pub.price.compare')}</h2>
        <div className="mk-g pr-table" tabIndex={0} role="region" aria-label={t('pub.price.compare')}>
          <table>
            <thead><tr><th scope="col"><span className="mk-sr">{t('pub.price.feature')}</span></th><th scope="col">{t('ld.price.freeName')}</th><th scope="col">{PLANS.pro.name}</th><th scope="col">{PLANS.pro_ai.name}</th></tr></thead>
            <tbody>{list<string[][]>('pub.price.table', { trades, folders }).map(([name, ...v]) => <tr key={name}><th scope="row">{name}</th>{v.map((x, i) => <td key={i}>{cell(x)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="mk-sec pr-qa">
        <h2>{t('pub.price.qa')}</h2>
        <div className="mk-g"><Accordion items={list('pub.price.list', { v: eur(PLANS.founder.lifetimePrice ?? 0), n: PLANS.founder.limit })} /></div>
      </section>
      <CTABanner />
    </MarketingLayout>
  );
}
