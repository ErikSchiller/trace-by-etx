import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SOCIAL, SUPPORT_EMAIL } from '../../config/social';
import { useTranslation } from '../../i18n/i18n';
import { Icon } from '../noche/icons';

/** Floating help button: FAQ, support email, Discord and the quick start guide. */
export function SupportWidget() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const go = (to: string) => { setOpen(false); navigate(to); };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={root} className="n-help">
      {open && (
        <div className="n-pop" role="menu" aria-label={t('shell.help.title')}>
          <p className="n-pop__label">{t('shell.help.title')}</p>
          <button type="button" role="menuitem" className="n-pop__item" onClick={() => go('/faq')}><Icon name="help" />{t('shell.help.faq')}</button>
          {SUPPORT_EMAIL && <a role="menuitem" className="n-pop__item" href={`mailto:${SUPPORT_EMAIL}`}><Icon name="user" />{t('shell.help.contact')}</a>}
          <a role="menuitem" className="n-pop__item" href={SOCIAL.discord} target="_blank" rel="noreferrer"><Icon name="chat" />Discord</a>
          <button type="button" role="menuitem" className="n-pop__item" onClick={() => go('/funciones')}><Icon name="spark" />{t('shell.help.guide')}</button>
        </div>
      )}
      <button type="button" className="n-btn n-btn--glass n-btn--icon" aria-label={t('shell.help.aria')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name="help" />
      </button>
    </div>
  );
}

export default SupportWidget;
