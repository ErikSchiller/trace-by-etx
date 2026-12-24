import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { EMAIL_LISTS_LIVE } from '../../config/marketing';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { PageHero } from '../../components/Marketing/primitives';

const KEY = 'trace_changelog_waitlist';

export default function Changelog() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || '[]');
      localStorage.setItem(KEY, JSON.stringify([...new Set([...list, email])]));
    } catch { /* storage not available */ }
    setDone(true);
  };
  return (
    <MarketingLayout title={t('mk.nav.changelog')}>
      <PageHero title={t('pub.news.title')} sub={t('pub.news.sub')} />
      <div className="mk-g" style={{ marginTop: 50, maxWidth: 680 }}>
        <h3>{t('pub.news.soonT')}</h3>
        <p className="mk-mut" style={{ marginTop: 8 }}>{t('pub.news.soonP')}</p>
        <Link to="/roadmap" className="mk-link" style={{ marginTop: 10 }}>{t('pub.news.road')}</Link>
        {EMAIL_LISTS_LIVE && (done ? <p role="status" className="mk-pos">{t('pub.news.ok')}</p> : (
          <form onSubmit={subscribe} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
            <input type="email" required className="mk-input" style={{ flex: '1 1 220px', width: 'auto' }} value={email} onChange={e => setEmail(e.target.value)} placeholder={t('pub.news.mail')} aria-label={t('pub.news.mail')} />
            <button className="mk-btn">{t('pub.news.go')}</button>
          </form>
        ))}
      </div>
    </MarketingLayout>
  );
}
