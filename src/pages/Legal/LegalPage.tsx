import i18n, { useTranslation } from '../../i18n/i18n';
import { legalEn, legalEs } from '../../i18n/locales/legal';
import { PLANS } from '../../config/plans';
import { OWNER, SUPPORT_EMAIL } from '../../config/social';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { useList } from '../../components/Marketing/primitives';
import { eur } from '../../components/Marketing/prices';

i18n.addResourceBundle('es', 'translation', legalEs, true, true);
i18n.addResourceBundle('en', 'translation', legalEn, true, true);

/** The four legal pages. Texts: i18n/locales/legal.ts. */
export function LegalPage({ doc }: { doc: 'terms' | 'privacy' | 'cookies' | 'notice' }) {
  const { t } = useTranslation(), list = useList();
  const { free, pro, pro_ai, founder } = PLANS;
  const vars = {
    trades: free.features.maxTradesPerMonth, folders: free.features.maxNotebookFolders,
    proM: eur(pro.monthlyPrice ?? 0), proY: eur(pro.yearlyTotal ?? 0), aiM: eur(pro_ai.monthlyPrice ?? 0), aiY: eur(pro_ai.yearlyTotal ?? 0),
    fnd: eur(founder.lifetimePrice ?? 0), places: founder.limit,
  };
  const title = t(`pub.legal.${doc}.title`);

  const text = (p: string) => {
    if (p === '@contact') return SUPPORT_EMAIL ? <p key={p}>{t('pub.legal.contact')} <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p> : <p key={p}>{t('pub.legal.noContact')}</p>;
    if (p === '@owner') {
      if (!OWNER.name || !OWNER.address || !OWNER.taxId) return <p key={p}>{t('pub.legal.noOwner')}</p>;
      const names = list<string[]>('pub.legal.owner');
      return [OWNER.name, OWNER.address, OWNER.taxId].map((v, i) => <p key={names[i]}><b>{names[i]}:</b> {v}</p>);
    }
    const [lead, rest] = p.split('|');
    return <p key={p}>{rest ? <><b>{lead}</b>{rest}</> : lead}</p>;
  };

  return (
    <MarketingLayout title={title}>
      <article className="mk-legal">
        <h1>{title}</h1>
        <p className="mk-mut" style={{ marginTop: 14 }}>{t('pub.legal.updated', { d: t('pub.legal.date') })}</p>
        <div className="mk-g">
          {list<string[]>(`pub.legal.${doc}.intro`).map(text)}
          {list<string[][]>(`pub.legal.${doc}.sec`, vars).map(([h, ...ps]) => <section key={h}><h2>{h}</h2>{ps.map(text)}</section>)}
        </div>
      </article>
    </MarketingLayout>
  );
}
