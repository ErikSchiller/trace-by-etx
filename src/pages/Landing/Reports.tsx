import { useState, type CSSProperties } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useList } from '../../components/Marketing/primitives';

/** The month of the demo by weekday: [PnL, win rate]. */
const DAYS: [number, number][] = [[2320, 71], [770, 50], [3762, 78], [235, 40], [-425, 33]];
const TOP = Math.max(...DAYS.map(d => Math.abs(d[0])));
const eur = (v: number) => `${v < 0 ? '−' : '+'}€${Math.abs(v).toLocaleString('en-US')}`;

export function Reports() {
  const { t } = useTranslation(), list = useList();
  const [day, setDay] = useState(4);
  const names = list<[string, string, string][]>('ld.rep.days');
  return (
    <section id="reportes">
      <div className="mk-w ld-two">
        <div className="rv">
          <h2>{t('ld.rep.h')}</h2>
          <p className="mk-lead">{t('ld.rep.p')}</p>
          <ul className="ld-plain">{list<string[]>('ld.rep.list').map(x => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="mk-g rv" style={{ '--i': 1 } as CSSProperties}>
          <div className="ld-week">
            {DAYS.map(([pnl], i) => (
              <button key={i} type="button" aria-pressed={i === day} aria-label={`${names[i][0]}, ${eur(pnl)}`} data-neg={pnl < 0 || undefined} onClick={() => setDay(i)}
                style={{ '--k': i, '--h': `${Math.max(8, Math.abs(pnl) / TOP * 160)}px` } as CSSProperties}>
                <b className={pnl < 0 ? 'mk-neg' : 'mk-pos'}>{eur(pnl)}</b><i />{names[i][1]}
              </button>
            ))}
          </div>
          <div className="ld-why" aria-live="polite">
            <div className="mk-sp"><b>{names[day][0]}</b><span>{t('ld.rep.hit', { n: DAYS[day][1] })}</span></div>
            <p className="mk-mut">{names[day][2]}</p>
          </div>
          <p className="mk-mut ld-sample">{t('mk.sample')}</p>
        </div>
      </div>
    </section>
  );
}
