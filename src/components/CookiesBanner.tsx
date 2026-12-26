import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../i18n/i18n';
import { Btn } from './noche/ui';

const KEY = 'trace_cookies_consent';
interface Consent { essential: boolean; preferences: boolean; analytics: boolean }

export function CookiesBanner() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(() => { try { return !localStorage.getItem(KEY); } catch { return false; } });
  const [customize, setCustomize] = useState(false);
  const [prefs, setPrefs] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  if (!visible) return null;
  const save = (preferences: boolean, ana: boolean) => {
    localStorage.setItem(KEY, JSON.stringify({ essential: true, preferences, analytics: ana } satisfies Consent));
    setVisible(false);
  };
  return (
    <section className="n-cookies" aria-label={t('ck.title')}>
      <h2 className="n-card-title">{t('ck.title')}</h2>
      <p className="n-mut-card">{t('ck.text')} <Link to="/cookies" className="n-link">{t('ck.policy')}</Link></p>
      {customize && (
        <div className="n-cookies__opts">
          <label><input type="checkbox" checked disabled />{t('ck.ess')}</label>
          <label><input type="checkbox" checked={prefs} onChange={e => setPrefs(e.target.checked)} />{t('ck.pref')}</label>
          <label><input type="checkbox" checked={analytics} onChange={e => setAnalytics(e.target.checked)} />{t('ck.ana')}</label>
        </div>
      )}
      <div className="n-cookies__go">
        <Btn variant="ghost" size="sm" onClick={() => save(false, false)}>{t('ck.only')}</Btn>
        <Btn variant="ghost" size="sm" onClick={() => (customize ? save(prefs, analytics) : setCustomize(true))}>{t(customize ? 'ck.save' : 'ck.custom')}</Btn>
        <Btn size="sm" onClick={() => save(true, true)}>{t('ck.all')}</Btn>
      </div>
    </section>
  );
}

export default CookiesBanner;
