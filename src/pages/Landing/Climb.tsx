import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';

/* Sample figures, the same accounts as the demo. Accounts are in dollars, as the firms sell them. */
const usd = (v: number, sign = false) => `${sign ? (v < 0 ? '−' : '+') : ''}$${Math.abs(v).toLocaleString('en-US')}`;

function Row({ label, value, strong, bar }: { label: string; value: string; strong?: boolean; bar?: number }) {
  return (
    <>
      <div className="mk-sp ld-row"><span>{label}</span><b className={strong ? 'mk-pos' : undefined}>{value}</b></div>
      {bar !== undefined && <div className="ld-bar"><i style={{ width: `${bar}%` }} /></div>}
    </>
  );
}

/** Pinned while the camera draws the route; the camera decides which step is on. */
export function Climb() {
  const { t } = useTranslation();
  const step = (id: string, body: ReactNode) => (
    <article className="ld-step" key={id}>
      <div className="mk-g">
        <div className="mk-sp"><h3>{t(`ld.climb.${id}.0`)}</h3><span className="mk-mut ld-sample">{t('mk.sample')}</span></div>
        <p className="mk-mut">{t(`ld.climb.${id}.1`)}</p>
        {body}
      </div>
    </article>
  );
  return (
    <section id="subida">
      <div className="ld-pin">
        <div className="mk-w">
          <h2>{t('ld.climb.h')}</h2>
          <div className="ld-steps">
            {step('p1', <><Row label={t('ld.climb.goal')} value={t('ld.climb.goalV', { a: usd(1720), b: usd(3000) })} bar={57} /><Row label={t('ld.climb.room')} value={usd(1860)} bar={74} /></>)}
            {step('p2', <><Row label="TopStep 50K" value={usd(198)} /><Row label="Apex 50K" value={usd(147)} /><Row label="Lucid 25K" value={usd(120)} /></>)}
            {step('funded', <><div className="ld-big"><Row label={t('ld.climb.since')} value={usd(1840, true)} strong /></div><Row label={t('ld.climb.room')} value={usd(1690)} /></>)}
            {step('payout', <><Row label={t('ld.climb.spent')} value={usd(465)} /><Row label={t('ld.climb.paid')} value={usd(1650)} /><Row label={t('ld.climb.real')} value={usd(1185, true)} strong /></>)}
          </div>
        </div>
      </div>
    </section>
  );
}
