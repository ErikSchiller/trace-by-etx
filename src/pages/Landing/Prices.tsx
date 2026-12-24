import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { LOOKS_LIVE } from '../../config/marketing';
import { CycleSwitch, FounderCard, PlanCard, type Cycle } from '../../components/Marketing/prices';
import { useList } from '../../components/Marketing/primitives';

export function Prices() {
  const { t } = useTranslation(), list = useList();
  const [cycle, setCycle] = useState<Cycle>('annual');
  const { maxTradesPerMonth: trades, maxNotebookFolders: folders } = PLANS.free.features;
  const bullets = (k: string, look?: string) => [...list<string[]>(`ld.price.${k}.list`, { trades, folders }), ...(LOOKS_LIVE && look ? [t(`ld.price.${look}`)] : [])];
  const card = (id: 'free' | 'pro' | 'pro_ai', index: number, items: string[]) => (
    <PlanCard id={id} cycle={cycle} index={index}><ul className="mk-list">{items.map(x => <li key={x}>{x}</li>)}</ul></PlanCard>
  );
  return (
    <section id="precios">
      <div className="mk-w">
        <div className="ld-price-h"><h2 className="rv">{t('ld.price.h')}</h2><CycleSwitch value={cycle} onChange={setCycle} /></div>
        <div className="mk-plans">
          {card('free', 0, bullets('free', 'looksFree'))}
          {card('pro', 1, bullets('pro', 'looksPro'))}
          {card('pro_ai', 2, bullets('ai'))}
        </div>
        <FounderCard />
      </div>
    </section>
  );
}
