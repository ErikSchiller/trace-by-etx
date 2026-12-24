import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { Demo } from './Demo';
import type { Look } from './look';

const FIRMS = ['TopStep', 'Apex', 'FTMO', 'Lucid', 'Take Profit Trader', 'MyFundedFutures', 'Tradeify'];

export function Hero({ look }: { look: Look }) {
  const { t } = useTranslation();
  return (
    <section id="top">
      <div className="mk-w">
        <div className="ld-hero">
          <h1 className="ld-rise">{t('ld.hero.h')}</h1>
          <p className="mk-lead ld-rise">{t('ld.hero.p')}</p>
          <div className="ld-hero__go ld-rise">
            <Link to="/register" className="mk-btn">{t('mk.nav.start')}</Link>
            <span className="mk-mut mk-s">{t('ld.hero.note', { n: PLANS.free.features.maxTradesPerMonth })}</span>
          </div>
        </div>
        <Demo look={look} />
        <div className="ld-firms rv">
          <p className="mk-mut">{t('ld.firms')}</p>
          <ul>{FIRMS.map(f => <li key={f}>{f}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
