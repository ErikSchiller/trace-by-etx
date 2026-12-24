import { useId, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { notebookText } from '../../i18n/labels';
import { Icon } from '../noche/icons';

/** Tags as chips plus a small field; Enter or a comma adds one. */
export function TagEditor({ tags, all, onChange }: { tags: string[]; all: string[]; onChange: (tags: string[]) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const id = useId();
  const add = (raw: string) => { const v = raw.replace(/,$/, '').trim(); if (v && !tags.includes(v)) onChange([...tags, v]); setText(''); };
  return (
    <span className="nb-tags">
      {tags.map(x => { const v = notebookText(t, x); return <span key={x} className="nb-tag">{v}<button type="button" aria-label={t('nb.rmTag', { v })} onClick={() => onChange(tags.filter(y => y !== x))}><Icon name="close" size={12} /></button></span>; })}
      <input className="nb-tags__in" list={id} aria-label={t('nb.tag')} placeholder={t('nb.tag')} value={text} onChange={e => { const v = e.target.value; if (v.endsWith(',')) add(v); else setText(v); }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(text); } }} onBlur={() => add(text)} />
      <datalist id={id}>{all.filter(x => !tags.includes(x)).map(x => <option key={x} value={x} />)}</datalist>
    </span>
  );
}
