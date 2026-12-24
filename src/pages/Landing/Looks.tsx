import type { CSSProperties } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { LOOKS, type Look } from './look';

/** Choosing a look changes the whole page and the demo. Rendered only when LOOKS_LIVE. */
export function Looks({ look, onPick }: { look: Look; onPick: (l: Look) => void }) {
  const { t } = useTranslation();
  return (
    <section id="aspectos">
      <div className="mk-w">
        <h2 className="rv">{t('ld.looks.h')}</h2>
        <p className="mk-lead rv">{t('ld.looks.p')}</p>
        <div className="ld-looks">
          {LOOKS.map((l, i) => (
            <button key={l} type="button" className="mk-g rv" style={{ '--i': i } as CSSProperties} aria-pressed={l === look} onClick={() => onPick(l)}>
              <h3>{t(`ld.looks.${l}.0`)}</h3><span className="mk-mut mk-s">{t(`ld.looks.${l}.1`)}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
