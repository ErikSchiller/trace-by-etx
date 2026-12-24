import { useState, type ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { Icon } from '../../components/noche/icons';
import { CardHeader } from '../../components/noche/ui';

export function RemoveBtn({ onClick, what }: { onClick: () => void; what: string }) {
  const { t } = useTranslation();
  return <button type="button" className="flow-x" aria-label={`${t('lbl.remove')}: ${what}`} onClick={onClick}><Icon name="close" size={16} /></button>;
}

/** Text row that adds on Enter or when leaving the field. */
export function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (label: string) => void }) {
  const [v, setV] = useState('');
  const commit = () => { if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return (
    <label className="flow-add">
      <Icon name="plus" size={16} />
      <input value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') commit(); }} onBlur={commit} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

/** Card title with its "done" line on the right. */
export function StepHead({ title, sub, done }: { title: string; sub?: string; done?: ReactNode }) {
  return (
    <div className="flow-head">
      <CardHeader title={title} aside={done ? <span className="n-small n-pos">{done}</span> : undefined} />
      {sub && <p className="n-mut n-small">{sub}</p>}
    </div>
  );
}
