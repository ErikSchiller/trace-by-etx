import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { directionLabel, sessionLabel } from '../../i18n/labels';
import { useUserTrades, type Direction, type Session } from '../../store/tradeStore';
import { useFilterStore, type TradeStatus, type TradeFilters } from '../../store/filterStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserAccounts, getActiveAccounts } from '../../store/propFirmStore';
import { useToast } from '../UI/ToastProvider';
import { Btn, Modal, ModalHead } from '../noche/ui';
import './trade-modals.css';

const DIRECTIONS: Direction[] = ['long', 'short'];
const SESSIONS: Session[] = ['london', 'new_york', 'asia', 'premarket'];
const STATUSES: TradeStatus[] = ['win', 'loss', 'be'];
const NONE: TradeFilters = { assets: [], directions: [], sessions: [], setups: [], statuses: [], accountId: '' };
type ListKey = 'assets' | 'directions' | 'sessions' | 'setups' | 'statuses';

export function FilterModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const allTrades = useUserTrades();
  const current = useFilterStore();
  const setFilters = useFilterStore(s => s.setFilters);
  const clearFilters = useFilterStore(s => s.clearFilters);
  const setups = useSettingsStore(s => s.setups);
  const accounts = getActiveAccounts(useUserAccounts());
  const { push } = useToast();
  const assets = useMemo(() => [...new Set(allTrades.map(x => x.asset))].sort(), [allTrades]);

  const read = (): TradeFilters => ({ assets: current.assets, directions: current.directions, sessions: current.sessions, setups: current.setups, statuses: current.statuses, accountId: current.accountId });
  const [draft, setDraft] = useState<TradeFilters>(read);
  useEffect(() => { if (open) setDraft(read()); }, [open]); // eslint-disable-line

  const toggle = (key: ListKey, val: string) =>
    setDraft(d => { const arr = d[key] as string[]; return { ...d, [key]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] }; });
  const apply = () => { setFilters(draft); push({ kind: 'success', text: t('filt.applied') }); onClose(); };

  const chips = (label: string, key: ListKey, values: readonly string[], name: (v: string) => ReactNode) => (
    <div>
      <span className="n-field-label">{label}</span>
      <div className="n-chips" role="group" aria-label={label}>
        {values.map(v => <button key={v} type="button" className="n-chip" aria-pressed={(draft[key] as string[]).includes(v)} onClick={() => toggle(key, v)}>{name(v)}</button>)}
      </div>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} label={t('filt.title')} width={520} className="n-modal--tall">
      <ModalHead title={t('filt.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body tm-form">
        {assets.length ? chips(t('filt.asset'), 'assets', assets, v => v) : <div><span className="n-field-label">{t('filt.asset')}</span><p className="n-mut-card" style={{ margin: 0 }}>{t('filt.noAssets')}</p></div>}
        {chips(t('filt.direction'), 'directions', DIRECTIONS, v => directionLabel(t, v as Direction))}
        {chips(t('filt.session'), 'sessions', SESSIONS, v => sessionLabel(t, v as Session))}
        {setups.length > 0 && chips(t('filt.setup'), 'setups', setups, v => v)}
        {chips(t('filt.status'), 'statuses', STATUSES, v => t(`filt.${v}`))}
        {accounts.length > 0 && (
          <label>
            <span className="n-field-label">{t('filt.account')}</span>
            <select className="n-select" value={draft.accountId} onChange={e => setDraft(d => ({ ...d, accountId: e.target.value }))}>
              <option value="">{t('filt.allAccounts')}</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.firm} {Math.round(a.accountSize / 1000)}K</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="n-modal__foot">
        <button type="button" className="n-link tm-foot-link" onClick={() => { setDraft(NONE); clearFilters(); }}>{t('filt.clear')}</button>
        <Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn>
        <Btn onClick={apply}>{t('filt.apply')}</Btn>
      </div>
    </Modal>
  );
}

export default FilterModal;
