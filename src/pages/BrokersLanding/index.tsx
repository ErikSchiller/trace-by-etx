import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cable } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { EMAIL_LISTS_LIVE } from '../../config/marketing';
import { getActiveAffiliates, trackAffiliateEvent } from '../../config/affiliates';
import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { CTABanner, PageHero, useList } from '../../components/Marketing/primitives';
import './brokers-landing.css';

const BROKERS = ['Tradovate', 'TopStep', 'Apex', 'Rithmic', 'NinjaTrader', 'Lucid', 'MetaTrader 5', 'MetaTrader 4', 'Interactive Brokers', 'TradeStation', 'TD Ameritrade', 'FTMO'];
const WAIT_KEY = 'trace_broker_waitlist';
/** Column names the importer understands: keep them as they are in both languages. */
const CSV_TEMPLATE = 'Fecha,Hora,Activo,Dirección,Entrada,Salida,Tamaño,PnL Neto,PnL Bruto,Comisión,R:R Real,Setup,Sesión,Estado emocional,Según plan,Tipo salida,Errores,Razón entrada,Notas post-trade\n2026-06-01,09:30,NQ,LONG,18000,18040,2,76,80,4,1.9,Breakout,new_york,3,Sí,manual,,,';

export default function BrokersLanding() {
  const { t, i18n } = useTranslation(), list = useList();
  const [waitlist, setWaitlist] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(WAIT_KEY) || '[]'); } catch { return []; } });
  const [copied, setCopied] = useState<string | null>(null);
  const offers = getActiveAffiliates();

  const copy = (code: string, firm: string) => {
    void navigator.clipboard?.writeText(code).catch(() => {});
    trackAffiliateEvent('copy', firm);
    setCopied(firm);
    setTimeout(() => setCopied(c => (c === firm ? null : c)), 1600);
  };
  const notify = (name: string) => {
    const next = [...new Set([...waitlist, name])];
    setWaitlist(next);
    localStorage.setItem(WAIT_KEY, JSON.stringify(next));
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = t('pub.brk.file'); a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MarketingLayout title={t('mk.nav.brokers')}>
      <PageHero title={t('pub.brk.title')} sub={t('pub.brk.sub')} />
      <div className="mk-g bl-status">
        <span className="mk-card__icon" aria-hidden="true"><Cable size={22} strokeWidth={1.8} /></span>
        <div><h3>{t('pub.brk.statusT')}</h3><p className="mk-mut">{t('pub.brk.statusP')}</p></div>
      </div>

      {offers.length > 0 && (
        <section className="mk-sec" id="descuentos">
          <h2>{t('pub.brk.offT')}</h2><p className="mk-lead">{t('pub.brk.offP')}</p>
          <div className="mk-grid">
            {offers.map(a => {
              const k = `pub.brk.off.${a.firm}`, [off, note] = i18n.exists(k) ? list<string[]>(k) : [a.discount, a.description ?? ''];
              return (
                <article key={a.firm} className="mk-g mk-card">
                  <h3>{a.displayName}</h3><b className="bl-off">{off}</b>{note && <p>{note}</p>}
                  <button type="button" className="bl-code" aria-label={t('pub.brk.copy', { c: a.code })} onClick={() => copy(a.code, a.firm)}><span aria-live="polite">{copied === a.firm ? t('pub.brk.copied') : a.code}</span></button>
                  {a.url && <a className="mk-btn" href={a.url} target="_blank" rel="noopener noreferrer" onClick={() => trackAffiliateEvent('click', a.firm)}>{t('pub.brk.offGo', { f: a.displayName })}</a>}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="mk-sec">
        <h2>{t('pub.brk.listT')}</h2>
        <ul className="bl-list">
          {BROKERS.map(b => (
            <li key={b} className="mk-g">
              <h3>{b}</h3><span className="mk-tag">{t('pub.brk.csv')}</span><small className="mk-mut">{t('pub.brk.soon')}</small>
              {EMAIL_LISTS_LIVE && <button type="button" className="mk-btn mk-btn--quiet mk-btn--sm" disabled={waitlist.includes(b)} onClick={() => notify(b)}>{t(waitlist.includes(b) ? 'pub.brk.joined' : 'pub.brk.notify')}</button>}
            </li>
          ))}
        </ul>
      </section>

      <section className="mk-sec mk-g bl-csv">
        <h2>{t('pub.brk.csvT')}</h2><p className="mk-mut">{t('pub.brk.csvP')}</p>
        <ol>{list<string[]>('pub.brk.steps').map((s, i) => <li key={s}><i aria-hidden="true">{i + 1}</i>{s}</li>)}</ol>
        <div className="bl-go"><button type="button" className="mk-btn mk-btn--quiet" onClick={download}>{t('pub.brk.tpl')}</button><Link to="/register" className="mk-btn">{t('mk.nav.start')}</Link></div>
      </section>
      <CTABanner />
    </MarketingLayout>
  );
}
