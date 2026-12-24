import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import i18n, { useTranslation } from '../../i18n/i18n';
import { PLANS } from '../../config/plans';
import { CountUp } from '../noche/motion';

export type Cycle = 'monthly' | 'annual';
export type PaidPlan = 'pro' | 'pro_ai';

/** Euros as the reader writes them: 9,92 € or €9.92. */
export const eur = (v: number) => {
  const n = Math.round(v * 100) / 100;
  return n.toLocaleString(i18n.language === 'en' ? 'en-IE' : 'es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 });
};

export function CycleSwitch({ value, onChange }: { value: Cycle; onChange: (c: Cycle) => void }) {
  const { t } = useTranslation();
  return (
    <div className="mk-seg" role="group" aria-label={t('ld.price.cycle')}>
      <button type="button" aria-pressed={value === 'monthly'} onClick={() => onChange('monthly')}>{t('ld.price.monthly')}</button>
      <button type="button" aria-pressed={value === 'annual'} onClick={() => onChange('annual')}>{t('ld.price.annual', { n: PLANS.pro.savingsPercent })}</button>
    </div>
  );
}

/** One plan card. Name, price and billing come from config/plans.ts. */
export function PlanCard({ id, cycle, children, index = 0 }: { id: 'free' | PaidPlan; cycle: Cycle; children: ReactNode; index?: number }) {
  const { t } = useTranslation();
  const p = PLANS[id], k = id === 'pro_ai' ? 'ai' : id;
  const price = id === 'free' ? 0 : (cycle === 'annual' ? p.yearlyPrice : p.monthlyPrice) ?? 0;
  const bill = id === 'free' ? t('ld.price.forever') : cycle === 'annual' ? t('ld.price.perYear', { v: eur(p.yearlyTotal ?? 0) }) : t('ld.price.perMonth');
  return (
    <div className="mk-g mk-plan rv" style={{ '--i': index } as CSSProperties}>
      <h3>{id === 'free' ? t('ld.price.freeName') : p.name}</h3>
      <p className="mk-mut mk-s">{t(`ld.price.${k}.sub`)}</p>
      <p className="mk-plan__price"><CountUp value={price} format={eur} duration={600} /></p>
      <p className="mk-mut mk-s" style={{ marginTop: 8 }}>{bill}</p>
      {children}
      <Link to={id === 'free' ? '/register' : `/register?plan=${id}`} className={`mk-btn${id === 'pro' ? '' : ' mk-btn--quiet'}`}>{t(`ld.price.${k}.cta`)}</Link>
    </div>
  );
}

/** The one-off plan. Says how many places exist, never how many are left: nobody counts them yet. */
export function FounderCard({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const { lifetimePrice = 0, limit } = PLANS.founder;
  return (
    <div className="mk-g mk-founder rv" id="founder">
      <div>
        <h3>{t('ld.price.founder.h', { v: eur(lifetimePrice) })}</h3>
        <p className="mk-mut">{t('ld.price.founder.p', { n: limit })}</p>
        {children}
      </div>
      <Link to="/register?plan=founder" className="mk-btn mk-btn--light">{t('ld.price.founder.cta')}</Link>
    </div>
  );
}
