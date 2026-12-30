import { useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useAuthStore } from '../../store/authStore';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { ProLock } from '../../components/UI/ProLock';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { PnLCard, defaultOpts, type VariantId, type CardFormat } from '../../components/PnLCard';
import { buildCardData } from '../../components/PnLCard/buildCardData';
import { curveByDefault, curveMaker, hasCurveSpot } from '../../components/PnLCard/curve';
import { Btn, Card, EmptyState, Segmented } from '../../components/noche/ui';
import { Reveal } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { usePrivacy } from '../../store/privacyStore';
import { fmtMoney } from '../Dashboard/format';
import './gallery.css';

type Filter = 'all' | 'win' | 'loss';

export default function Gallery() {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const trades = useUserTrades();
  const accounts = useUserAccounts();
  const hidden = usePrivacy(s => s.hidden);
  const sym = useSettingsStore(s => s.currencySymbol);
  const accountSize = useSettingsStore(s => s.accountSize);
  const cardHandle = useSettingsStore(s => s.cardHandle);
  const [filter, setFilter] = useState<Filter>('all');
  const [detail, setDetail] = useState<Trade | null>(null);

  const cards = user?.generatedCards;
  const saved = useMemo(() => {
    const byId = new Map(trades.map(x => [x.id, x]));
    return (cards ?? []).flatMap(meta => { const trade = byId.get(meta.tradeId); return trade ? [{ meta, trade }] : []; });
  }, [cards, trades]);
  const curveOf = useMemo(() => curveMaker(trades), [trades]);
  const items = saved.filter(x => filter === 'all' || (filter === 'win' ? x.trade.pnl > 0 : x.trade.pnl < 0));

  return (
    <ProLock feature={t('gal.lock')} description={t('gal.lockText')}>
      {saved.length > 0 && (
        <div className="gal-bar">
          <Segmented<Filter> aria-label={t('gal.filter')} value={filter} onChange={setFilter} options={(['all', 'win', 'loss'] as const).map(v => ({ value: v, label: t(`gal.${v}`) }))} />
          <span className="n-mut n-scrim">{t('gal.n', { count: saved.length })}</span>
        </div>
      )}
      {items.length === 0 ? (
        <Card index={1}>
          <EmptyState icon={<Icon name="cards" size={24} />} title={t(saved.length ? 'gal.emptyF' : 'gal.emptyT')} text={saved.length ? undefined : t('gal.emptyD')}
            action={saved.length === 0 && <Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}><Icon name="plus" />{t('gal.add')}</Btn>} />
        </Card>
      ) : (
        <div className="gal">
          {items.map(({ meta, trade }, i) => {
            const format = (meta.format as CardFormat) || 'vertical', variant = meta.variant as VariantId;
            const data = buildCardData(trade, { accounts, currencySymbol: sym, accountSize, handleRaw: cardHandle || user?.name || '' });
            const pnl = fmtMoney(trade.pnl, sym);
            const curve = curveByDefault(variant) && hasCurveSpot(variant, format) ? curveOf(trade) : null;
            const extra = curve ? { curve: curve.values, curveLabel: t(curve.kind === 'month' ? 'pc.curveLabel' : 'pc.curveLast', { n: curve.values.length }) } : {};
            return (
              <Reveal key={meta.id} index={Math.min(i, 11)} className="gal-item">
                <button type="button" className="gal-card" data-format={format} aria-label={t('gal.open', { a: trade.asset, p: pnl })}
                  onClick={() => window.dispatchEvent(new CustomEvent('trace:open-pnl-card', { detail: { tradeId: trade.id, variant, format } }))}>
                  {hidden ? <i className="n-cover" aria-hidden="true"><Icon name="eyeOff" size={28} />{t('privacy.covered')}</i> : <span aria-hidden="true"><PnLCard data={data} opts={defaultOpts({ variant, format, ...extra })} /></span>}
                </button>
                <div className="n-sp"><b>{trade.asset} <span className={trade.pnl >= 0 ? 'n-pos' : 'n-neg'}>{pnl}</span></b><button type="button" className="n-link" onClick={() => setDetail(trade)}>{t('gal.see')}</button></div>
              </Reveal>
            );
          })}
        </div>
      )}
      <TradeDetailModal trade={detail} onClose={() => setDetail(null)} />
    </ProLock>
  );
}
