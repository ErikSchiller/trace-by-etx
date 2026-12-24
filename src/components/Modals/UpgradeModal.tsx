import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { useUpgradeModal } from '../../store/upgradeModalStore';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../UI/ToastProvider';
import { PLANS } from '../../config/plans';
import { Btn, Modal, ModalHead, Segmented } from '../noche/ui';
import { Icon } from '../noche/icons';
import './dialogs.css';

type Tier = 'pro' | 'pro_ai';

export function UpgradeModal() {
  const { t } = useTranslation();
  const { isOpen, message, close } = useUpgradeModal();
  const upgrade = useAuthStore(s => s.upgradeToTier);
  const { push } = useToast();
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('annual');
  const annual = cycle === 'annual';

  const tier = (id: Tier, perks: string[]) => {
    const p = PLANS[id];
    return (
      <section className="n-inner dlg-tier" data-ai={id === 'pro_ai' || undefined} aria-label={p.name}>
        <div className="n-sp"><h3>{p.name}</h3>{id === 'pro_ai' && <span className="n-tag">{t('up.popular')}</span>}</div>
        <p className="dlg-price"><b>€{annual ? p.yearlyPrice : p.monthlyPrice}</b> <span className="n-mut-card">{t('up.mo')}</span></p>
        <p className="n-mut-card n-small">{annual ? t('up.billed', { n: p.yearlyTotal }) : t('up.free')}</p>
        <ul>{perks.map(x => <li key={x}><Icon name={id === 'pro_ai' ? 'ai' : 'check'} size={16} />{x}</li>)}</ul>
        <Btn block onClick={() => { upgrade(id, cycle); push({ kind: 'success', text: t('up.welcome', { p: p.name }) }); close(); }}>{t('up.choose', { p: p.name })}</Btn>
      </section>
    );
  };
  const perks = (k: 'pro' | 'ai') => t(`up.${k}`, { returnObjects: true }) as unknown as string[];

  return (
    <Modal open={isOpen} onClose={close} label={t('up.title')} width={760} className="n-modal--tall">
      <ModalHead title={t('up.title')} onClose={close} closeLabel={t('lbl.close')} />
      <div className="n-modal__body">
        {message && <p className="dlg-msg" role="alert">{message}</p>}
        <div className="dlg-cycle">
          <Segmented inner aria-label={t('up.cycle')} value={cycle} onChange={setCycle} options={[{ value: 'monthly', label: t('up.monthly') }, { value: 'annual', label: t('up.annual') }]} />
          {annual && <span className="n-pos">{t('up.save', { n: PLANS.pro.savingsPercent })}</span>}
        </div>
        <div className="dlg-tiers">{tier('pro', perks('pro'))}{tier('pro_ai', perks('ai'))}</div>
        <p className="n-mut-card dlg-center">{t('up.founder')} <Link to="/precios#founder" className="n-link" onClick={close}>{t('up.more')}</Link></p>
      </div>
    </Modal>
  );
}

export default UpgradeModal;
