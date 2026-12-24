import { useState, type CSSProperties } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useList } from '../../components/Marketing/primitives';
import { CountUp } from '../../components/noche/motion';

const STREAK = 12;
const whole = (v: number) => String(Math.round(v));

export function Flow() {
  const { t } = useTranslation(), list = useList();
  const [done, setDone] = useState([false, false, false, false]);
  const left = done.filter(d => !d).length;
  return (
    <section id="flow">
      <div className="mk-w">
        <h2 className="rv">{t('ld.flow.h')}</h2>
        <p className="mk-lead rv">{t('ld.flow.p')}</p>
        <div className="ld-flow">
          {list<[string, string][]>('ld.flow.steps').map(([name, text], i) => (
            <button key={i} type="button" className="mk-g rv" style={{ '--i': i } as CSSProperties} aria-pressed={done[i]} onClick={() => setDone(d => d.map((v, j) => (j === i ? !v : v)))}>
              <i><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5l4 4L15 5" /></svg></i>
              <h3>{name}</h3><span className="mk-mut mk-s">{text}</span>
            </button>
          ))}
        </div>
        <div className="ld-streak rv" role="status">
          <b><CountUp value={left ? STREAK : STREAK + 1} format={whole} duration={700} /></b>
          <span className="mk-mut">{list<string[]>('ld.flow.left')[left]}</span>
        </div>
        <p className="mk-mut ld-sample rv">{t('mk.sample')}</p>
      </div>
    </section>
  );
}
