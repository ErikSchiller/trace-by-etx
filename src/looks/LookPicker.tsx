import { useTranslation } from '../i18n/i18n';
import { usePlan } from '../hooks/usePlan';
import { getCumulativePnL, useUserTrades } from '../store/tradeStore';
import { useSettingsStore } from '../store/settingsStore';
import { useUpgradeModal } from '../store/upgradeModalStore';
import { fmtMoney } from '../pages/Dashboard/format';
import { Btn, Modal, ModalHead } from '../components/noche/ui';
import { LOOKS, LOOK_MODES, lookImage, pickLook } from './looks';
import { tryLook, useLookStore, useLookView } from './lookStore';
import './looks-ui.css';

/** Three previews and the rotation. The same control in the window and in Settings. */
export function LookPicker() {
  const { t } = useTranslation();
  const pro = usePlan().canDo('looks');
  const { look, mode, setLook, setMode } = useLookStore();
  const trades = useUserTrades();
  const sym = useSettingsStore(s => s.currencySymbol);
  const trial = useLookView(s => s.trial);
  useLookView(s => s.shown); // follow the clock while this is open
  const now = trial ?? (pro ? pickLook(look, mode, new Date()) : 'noche');
  const figure = fmtMoney(getCumulativePnL(trades), sym);
  const tag = <span className="n-tag lk-pro">Pro</span>;
  return (
    <div className="lk">
      <div className="lk-list" role="group" aria-label={t('look.title')}>
        {LOOKS.map(l => (
          <button key={l} type="button" aria-pressed={l === now} onClick={() => (pro ? setLook(l) : tryLook(l === 'noche' ? null : l))}>
            <i data-l={l} style={{ backgroundImage: `url(${lookImage(l).small})` }} aria-hidden="true">{figure}</i>
            <span>{t(`look.n.${l}`)}{!pro && l !== 'noche' && tag}</span>
          </button>
        ))}
      </div>
      <div className="n-sp lk-auto"><h3 className="n-card-title">{t('look.auto')}</h3>{!pro && tag}</div>
      <div className="lk-modes" role="group" aria-label={t('look.auto')}>
        {LOOK_MODES.map(m => <button key={m} type="button" disabled={!pro} aria-pressed={(pro ? mode : 'fixed') === m} onClick={() => setMode(m)}>{t(`look.m.${m}.0`)}</button>)}
      </div>
      <p className="n-mut-card n-small lk-hint">{pro ? t(`look.m.${mode}.1`) : t('look.free')}</p>
    </div>
  );
}

export function LookWindow() {
  const { t } = useTranslation();
  const open = useLookView(s => s.windowOpen);
  const close = () => useLookView.setState({ windowOpen: false });
  return (
    <Modal open={open} onClose={close} label={t('look.title')} width={620}>
      <ModalHead title={t('look.title')} onClose={close} closeLabel={t('lbl.close')} />
      <LookPicker />
    </Modal>
  );
}

/** While a free account tries a look. */
export function LookTrialBar() {
  const { t } = useTranslation();
  const trial = useLookView(s => s.trial);
  const upgrade = useUpgradeModal(s => s.open);
  return (
    <div role="status" className="lk-bar-wrap">
      {trial && (
        <div className="n-toast lk-bar">
          <span>{t('look.trying', { l: t(`look.n.${trial}`) })}</span>
          <Btn variant="ghost" size="sm" onClick={() => tryLook(null)}>{t('look.back')}</Btn>
          <Btn size="sm" onClick={() => upgrade()}>{t('look.up')}</Btn>
        </div>
      )}
    </div>
  );
}
