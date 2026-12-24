import { lazy, Suspense, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { EMAIL_LISTS_LIVE } from '../../config/marketing';

const AiWaitlistModal = lazy(() => Promise.all([import('../../components/UI/AiWaitlistModal'), import('../../i18n/app')]).then(([m]) => m));

/** TRACE IA, the only indigo section. The waitlist button waits for EMAIL_LISTS_LIVE. */
export function Ai() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <section id="ia">
      <div className="mk-w">
        <div className="mk-g ld-two ld-ai rv">
          <div>
            <p className="ld-ai__tag">{t('ld.ia.tag')}</p>
            <h2>{t('ld.ia.h')}</h2>
            <p className="mk-mut">{t('ld.ia.p')}</p>
            {EMAIL_LISTS_LIVE && <button type="button" className="mk-btn mk-btn--ia" onClick={() => setOpen(true)}>{t('ld.ia.cta')}</button>}
          </div>
          <div>
            <p className="ld-msg ld-msg--me">{t('ld.ia.q')}</p>
            <p className="ld-msg">{t('ld.ia.a')}</p>
            <p className="mk-mut ld-sample">{t('ld.ia.note')}</p>
          </div>
        </div>
      </div>
      {open && <Suspense fallback={null}><AiWaitlistModal open onClose={() => setOpen(false)} /></Suspense>}
    </section>
  );
}
