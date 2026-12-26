import { Link } from 'react-router-dom';
import i18n, { useTranslation } from '../../i18n/i18n';
import { SOCIAL, SUPPORT_EMAIL } from '../../config/social';
import { useSettingsStore } from '../../store/settingsStore';
import { LogoMark } from '../UI/LogoMark';

const SOCIALS = [['TikTok', SOCIAL.tiktok], ['Instagram', SOCIAL.instagram], ['YouTube', SOCIAL.youtube], ['X', SOCIAL.twitter], ['Discord', SOCIAL.discord]];
const LANGS = [['es', 'Español'], ['en', 'English']] as const;

export function Footer() {
  const { t } = useTranslation();
  const update = useSettingsStore(s => s.updateSettings);
  return (
    <footer className="mk-foot">
      <div className="mk-w">
        <div className="mk-g">
          <div className="mk-foot__cols">
            <div>
              <Link to="/" className="mk-logo" aria-label={t('mk.nav.home')}><LogoMark size="md" showByEtx={false} color="var(--gink)" /></Link>
              <p className="mk-mut" style={{ marginTop: 14, maxWidth: '26em' }}>{t('mk.foot.text')}</p>
            </div>
            <div>
              <b>{t('mk.nav.product')}</b>
              <Link to="/#demo">{t('mk.nav.demo')}</Link>
              <Link to="/funciones">{t('mk.nav.features')}</Link>
              <Link to="/precios">{t('mk.nav.pricing')}</Link>
              <Link to="/brokers-soportados">{t('mk.nav.brokers')}</Link>
              <Link to="/faq">{t('mk.nav.faq')}</Link>
              <Link to="/roadmap">{t('mk.nav.roadmap')}</Link>
              <Link to="/changelog">{t('mk.nav.changelog')}</Link>
            </div>
            <div>
              <b>ETX</b>
              {SOCIALS.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}
              {SUPPORT_EMAIL && <a href={`mailto:${SUPPORT_EMAIL}`}>{t('mk.foot.support')}</a>}
            </div>
            <div>
              <b>{t('mk.foot.legal')}</b>
              <Link to="/privacidad">{t('mk.foot.privacy')}</Link>
              <Link to="/terminos">{t('mk.foot.terms')}</Link>
              <Link to="/cookies">{t('mk.foot.cookies')}</Link>
              <Link to="/aviso-legal">{t('mk.foot.notice')}</Link>
            </div>
          </div>
          <div className="mk-foot__end">
            <span>{t('mk.foot.rights', { y: new Date().getFullYear() })}</span>
            <div className="mk-lang" role="group" aria-label={t('mk.foot.lang')}>
              {LANGS.map(([id, name]) => (
                <button key={id} type="button" lang={id} aria-pressed={i18n.language === id} onClick={() => { update({ language: id }); void i18n.changeLanguage(id); }}>{name}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
