import { useEffect } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { affiliateText } from '../../i18n/labels';
import { useToast } from '../../components/UI/ToastProvider';
import { Icon } from '../../components/noche/icons';
import { getAffiliateCode, isAffiliateVisible, trackAffiliateEvent } from '../../config/affiliates';

function copyCode(code: string, onDone: () => void) {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); onDone(); } catch { /* clipboard blocked */ }
    ta.remove();
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(onDone).catch(fallback);
  else fallback();
}

function useAffiliate(firm: string) {
  const { t } = useTranslation();
  const { push } = useToast();
  const found = getAffiliateCode(firm);
  const data = found && isAffiliateVisible() ? found : null;
  useEffect(() => { if (data) trackAffiliateEvent('view', firm); }, [firm, data]);
  const copy = () => data && copyCode(data.code, () => { trackAffiliateEvent('copy', firm); push({ kind: 'success', text: t('pf.aff.copied') }); });
  return { t, data, copy };
}

/** Discount banner in the hub, for each firm the user has. */
export function AffiliateCodeCard({ firm }: { firm: string }) {
  const { t, data, copy } = useAffiliate(firm);
  if (!data) return null;
  return (
    <div className="n-card n-banner pf-aff">
      <div className="n-banner__text">
        <p className="n-card-title">{t('pf.aff.at', { d: affiliateText(t, data.discount), firm: data.displayName })}</p>
        <p className="n-mut n-small">{data.description ? affiliateText(t, data.description) : t('pf.aff.title')}</p>
      </div>
      <button type="button" className="n-btn n-btn--ghost" aria-label={t('pf.aff.code', { code: data.code })} onClick={copy}><Icon name="copy" />{data.code}</button>
      {data.url && <a className="n-btn n-btn--ghost" href={data.url} target="_blank" rel="noopener noreferrer" onClick={() => trackAffiliateEvent('click', firm)}>{t('pf.aff.go')}</a>}
    </div>
  );
}

/** Compact version, under the chosen firm when adding an account. */
export function AffiliatePill({ firm }: { firm: string }) {
  const { t, data, copy } = useAffiliate(firm);
  if (!data) return null;
  return (
    <div className="n-inner pf-pill">
      <span>{t('pf.aff.with', { d: affiliateText(t, data.discount) })} <b>{data.code}</b></span>
      <button type="button" className="n-link" onClick={copy}>{t('pf.aff.copy')}</button>
    </div>
  );
}
