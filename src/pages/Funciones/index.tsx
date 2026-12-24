import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CandlestickChart, ChartColumn, Clock3, Dices, Gauge, Mountain, NotebookPen, Rewind, Sparkles, TrendingUp, type LucideIcon } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { CTABanner, PageHero, useList } from '../../components/Marketing/primitives';

const MAIN: [string, LucideIcon][] = [['diario', CandlestickChart], ['metricas', ChartColumn], ['score', Gauge], ['progress', TrendingUp], ['notebook', NotebookPen], ['replay', Rewind]];
/** Each card says the plan it needs (config/plans.ts). */
const PROP: [string, LucideIcon, string?][] = [['firmas', Mountain, PLANS.pro.name], ['simulador', Dices, PLANS.pro_ai.name], ['horas', Clock3, PLANS.pro_ai.name]];
type Copy = [string, string, string[]];

export default function Funciones() {
  const { t } = useTranslation(), list = useList();
  const [iaTitle, iaText, iaList] = list<Copy>('pub.feat.ia');
  const card = ([id, Icon, plan]: [string, LucideIcon, string?]) => {
    const [title, text, bullets] = list<Copy>(`pub.feat.cards.${id}`, { folders: PLANS.free.features.maxNotebookFolders });
    return (
      <article key={id} id={id} className="mk-g mk-card">
        <div className="mk-sp" style={{ alignItems: 'start' }}><span className="mk-card__icon" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>{plan && <span className={`mk-tag${plan === PLANS.pro_ai.name ? ' mk-tag--ia' : ''}`}>{plan}</span>}</div>
        <h3>{title}</h3><p>{text}</p>
        <ul className="mk-list">{bullets.map(b => <li key={b}>{b}</li>)}</ul>
      </article>
    );
  };
  return (
    <MarketingLayout title={t('mk.nav.features')}>
      <PageHero title={t('pub.feat.title')} sub={t('pub.feat.sub')} />
      <div className="mk-grid">{MAIN.map(card)}</div>
      <section className="mk-sec"><h2>{t('pub.feat.prop')}</h2><p className="mk-lead">{t('pub.feat.propP')}</p><div className="mk-grid">{PROP.map(card)}</div></section>
      <section className="mk-sec mk-g" style={{ padding: 'clamp(24px, 4vw, 44px)' } as CSSProperties}>
        <div className="mk-sp" style={{ alignItems: 'start' }}><span className="mk-card__icon mk-card__icon--ia" aria-hidden="true"><Sparkles size={22} strokeWidth={1.8} /></span><span className="mk-tag mk-tag--ia">{t('pub.feat.soon')}</span></div>
        <h2>{iaTitle}</h2>
        <p className="mk-mut" style={{ marginTop: 12, maxWidth: '40em' }}>{iaText}</p>
        <ul className="mk-list mk-list--ia" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))' }}>{iaList.map(b => <li key={b}>{b}</li>)}</ul>
        <Link to="/roadmap#ia" className="mk-link" style={{ marginTop: 18 }}>{t('pub.feat.road')}</Link>
      </section>
      <CTABanner />
    </MarketingLayout>
  );
}
