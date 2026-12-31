import { useId } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useStrategies } from '../../hooks/useStrategies';
import { setupKey } from '../../store/strategyStore';
import { Icon } from '../noche/icons';

/** Setup of a trade, with its written rules at hand. Neither is required. */
export function SetupField({ value, onChange }: { value: string; onChange: (setup: string) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const list = useStrategies();
  const key = setupKey(value);
  if (!list.length && !key) return null;
  const now = list.find(s => s.key === key), rules = now?.page?.rules ?? [];
  const options = [...list].sort((a, b) => b.trades.length - a.trades.length || a.name.localeCompare(b.name));
  return (
    <div>
      <label className="n-field-label" htmlFor={id}>{t('tm.setup')} ({t('lbl.optional')})</label>
      <select id={id} className="n-select" value={key} onChange={e => onChange(list.find(s => s.key === e.target.value)?.name ?? '')}>
        <option value="">{t('st.noSetup')}</option>
        {!now && key && <option value={key}>{value}</option>}
        {options.map(s => <option key={s.key} value={s.key}>{s.name}</option>)}
      </select>
      {rules.length > 0 && (
        <details className="tm-rules" open key={key}>
          <summary>{t('st.rulesOf', { v: now!.name })}<Icon name="chevron" size={16} /></summary>
          <ol>{rules.map(r => <li key={r.id}>{r.text}</li>)}</ol>
        </details>
      )}
    </div>
  );
}
