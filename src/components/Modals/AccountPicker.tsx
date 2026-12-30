import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import type { PropFirmAccount } from '../../store/propFirmStore';
import { Check } from '../noche/ui';
import { Icon } from '../noche/icons';
import './trade-modals.css';

const accountName = (a: PropFirmAccount) => `${a.firm} ${Math.round(a.accountSize / 1000)}K`;

/** Which accounts a trade goes to. `single` when a saved trade is being edited. */
export function AccountPicker({ accounts, value, onChange, single }: { accounts: PropFirmAccount[]; value: string[]; onChange: (ids: string[]) => void; single?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!accounts.length) return null;
  const chosen = accounts.filter(a => value.includes(a.id));
  const phase = (a: PropFirmAccount) => <span className="n-tag">{t(`lbl.phaseType.${a.phase}`, { defaultValue: a.phase })}</span>;
  return (
    <div>
      <span className="n-field-label">{t('tm.account')}</span>
      <button type="button" className="n-input tm-pick" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className="n-ellipsis">{chosen.length === 0 ? t('tm.noAccount') : chosen.length === 1 ? accountName(chosen[0]) : t('tm.nAccounts', { count: chosen.length })}</span>
        {chosen.length === 1 && phase(chosen[0])}
        <Icon name="chevron" size={16} className={`n-icon${open ? ' n-flip' : ''}`} />
      </button>
      {open && (
        <div className="tm-accts">
          {accounts.map(a => {
            const on = value.includes(a.id);
            return (
              <button key={a.id} type="button" className="tm-acct" aria-pressed={on} onClick={() => onChange(on ? value.filter(x => x !== a.id) : single ? [a.id] : [...value, a.id])}>
                <Check on={on} /><span className="n-ellipsis">{accountName(a)}</span>{phase(a)}
              </button>
            );
          })}
          <div className="tm-accts__all">
            {!single && <button type="button" className="n-link" onClick={() => onChange(accounts.map(a => a.id))}>{t('tm.all')}</button>}
            <button type="button" className="n-link" onClick={() => onChange([])}>{t('tm.none')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
