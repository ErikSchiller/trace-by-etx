import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { notebookText } from '../../i18n/labels';
import type { Note, Folder, Attachment, NoteStatus, PropertyValue, PropertyValueType } from '../../store/notebookStore';
import { useUserGoals, useGoalsStore } from '../../store/goalsStore';
import { processImageForUpload } from '../../utils/imageProcessing';
import { Bar, Btn, Input, Select } from '../noche/ui';
import { Icon } from '../noche/icons';
import { goalPct } from './GoalDetail';
import { TagEditor } from './TagEditor';

const STATUSES: NoteStatus[] = ['borrador', 'en_progreso', 'completado', 'archivado'];
const PROP_TYPES: PropertyValueType[] = ['text', 'number', 'date', 'checkbox', 'url', 'multi_select'];
const MAX_FILE = 2 * 1024 * 1024;

interface Props {
  note: Note;
  folders: Folder[];
  allTags: string[];
  onUpdate: (patch: Partial<Note>) => void;
  onMove: (folderId: string) => void;
  onOpenAttachment: (att: Attachment) => void;
  onOpenGoal: (id: string) => void;
  onError: (text: string) => void;
}

/** Everything about a note that is not its text: properties, goals and files. */
export function NoteSidebar({ note, folders, allTags, onUpdate, onMove, onOpenAttachment, onOpenGoal, onError }: Props) {
  const { t } = useTranslation();
  const goals = useUserGoals();
  const addGoal = useGoalsStore(s => s.addGoal);
  const linkNote = useGoalsStore(s => s.linkNote);
  const unlinkNote = useGoalsStore(s => s.unlinkNote);
  const props = note.properties ?? {};
  const linkedIds = note.linkedGoalIds ?? [];
  const linked = goals.filter(g => linkedIds.includes(g.id));
  const free = goals.filter(g => !linkedIds.includes(g.id));
  const attachments = note.attachments ?? [];
  const custom = Object.entries(props.customFields ?? {});
  const [adding, setAdding] = useState<'prop' | 'link' | 'goal' | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<PropertyValueType>('text');
  const fileRef = useRef<HTMLInputElement>(null);

  const setProps = (patch: Partial<NonNullable<Note['properties']>>) => onUpdate({ properties: { ...props, ...patch } });
  const setCustom = (key: string, value: unknown) => setProps({ customFields: { ...props.customFields, [key]: { ...props.customFields![key], value } } });
  const removeCustom = (key: string) => { const cf = { ...props.customFields }; delete cf[key]; setProps({ customFields: cf }); };
  const done = () => { setAdding(null); setName(''); };
  const addProp = () => { const n = name.trim(); if (!n) return; const v: PropertyValue = { type, value: type === 'checkbox' ? false : '' }; setProps({ customFields: { ...props.customFields, [n]: v } }); done(); };
  const link = (id: string) => { onUpdate({ linkedGoalIds: [...new Set([...linkedIds, id])] }); linkNote(id, note.id); setAdding(null); };
  const unlink = (id: string) => { onUpdate({ linkedGoalIds: linkedIds.filter(x => x !== id) }); unlinkNote(id, note.id); };
  const createGoal = () => { const title = name.trim(); if (!title) return; const g = addGoal({ title, category: 'personal', type: 'milestone', linkedNoteIds: [note.id] }); onUpdate({ linkedGoalIds: [...linkedIds, g.id] }); done(); };

  const onFiles = async (files: FileList | null) => {
    // Every file is added to the same list, so choosing several keeps them all.
    const next = [...attachments];
    for (const file of Array.from(files ?? [])) {
      const item = { id: crypto.randomUUID(), name: file.name, size: file.size };
      try {
        if (file.type.startsWith('image/')) { const url = await processImageForUpload(file); next.push({ ...item, type: 'image', url, thumbnail: url }); }
        else if (file.size <= MAX_FILE) {
          const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); });
          next.push({ ...item, type: 'file', url });
        } else onError(t('nb.att.big', { v: file.name }));
      } catch { onError(t('nb.att.fail')); }
    }
    if (next.length > attachments.length) onUpdate({ attachments: next });
  };

  return (
    <div className="nb-side">
      <section className="n-inner nb-box" aria-label={t('nb.prop.t')}>
        <h3 className="n-card-title">{t('nb.prop.t')}</h3>
        <Row label={t('nb.prop.folder')}><Select aria-label={t('nb.prop.folder')} value={note.folderId} onChange={e => onMove(e.target.value)}>{folders.map(f => <option key={f.id} value={f.id}>{notebookText(t, f.name)}</option>)}</Select></Row>
        <Row label={t('nb.prop.date')}><Input type="date" aria-label={t('nb.prop.date')} value={(props.date ?? note.date ?? '').slice(0, 10)} onChange={e => setProps({ date: e.target.value })} /></Row>
        <Row label={t('nb.prop.status')}><Select aria-label={t('nb.prop.status')} value={props.status ?? ''} onChange={e => setProps({ status: (e.target.value || undefined) as NoteStatus })}><option value="">—</option>{STATUSES.map(s => <option key={s} value={s}>{t(`nb.prop.st.${s}`)}</option>)}</Select></Row>
        <Row label={t('nb.prop.tags')}><TagEditor tags={note.tags} all={allTags} onChange={tags => onUpdate({ tags })} /></Row>
        {custom.map(([key, pv]) => (
          <Row key={key} label={key} onRemove={() => removeCustom(key)}>
            {pv.type === 'checkbox' ? <input type="checkbox" className="nb-box__check" aria-label={key} checked={!!pv.value} onChange={e => setCustom(key, e.target.checked)} />
              : <Input aria-label={key} type={pv.type === 'number' || pv.type === 'date' || pv.type === 'url' ? pv.type : 'text'} value={String(pv.value ?? '')} placeholder="—" onChange={e => setCustom(key, e.target.value)} />}
          </Row>
        ))}
        {adding === 'prop' ? (
          <form className="nb-newprop" onSubmit={e => { e.preventDefault(); addProp(); }}>
            <Input autoFocus aria-label={t('nb.prop.name')} placeholder={t('nb.prop.name')} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); done(); } }} />
            <Select aria-label={t('nb.prop.type')} value={type} onChange={e => setType(e.target.value as PropertyValueType)}>{PROP_TYPES.map(p => <option key={p} value={p}>{t(`nb.prop.ty.${p}`)}</option>)}</Select>
            <Btn type="submit" size="sm">{t('lbl.add')}</Btn>
          </form>
        ) : <button type="button" className="n-link" onClick={() => { setName(''); setAdding('prop'); }}>{t('nb.prop.add')}</button>}
      </section>

      <section className="n-inner nb-box" aria-label={t('nb.goals.rel')}>
        <h3 className="n-card-title">{t('nb.goals.rel')}</h3>
        {linked.length === 0 && <p className="n-mut-card n-small">{t('nb.goals.none')}</p>}
        {linked.map(g => {
          const title = notebookText(t, g.title), pct = goalPct(g);
          return <div key={g.id} className="nb-goal"><button type="button" onClick={() => onOpenGoal(g.id)}><span className="n-sp"><span className="n-ellipsis">{title}</span><b>{pct}%</b></span><Bar pct={pct} /></button><Btn variant="ghost" size="sm" icon aria-label={t('nb.goals.unlink', { v: title })} onClick={() => unlink(g.id)}><Icon name="close" size={16} /></Btn></div>;
        })}
        {adding === 'link' && (free.length ? <div className="nb-picklist">{free.map(g => <button key={g.id} type="button" className="n-pop__item" onClick={() => link(g.id)}><Icon name="goal" />{notebookText(t, g.title)}</button>)}</div> : <p className="n-mut-card n-small">{t('nb.goals.noMore')}</p>)}
        {adding === 'goal' ? (
          <form className="nb-addrow" onSubmit={e => { e.preventDefault(); createGoal(); }}>
            <Input autoFocus aria-label={t('nb.goals.title')} placeholder={t('nb.goals.title')} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); done(); } }} />
            <Btn type="submit" size="sm">{t('nb.folder.create')}</Btn>
          </form>
        ) : <div className="nb-links"><button type="button" className="n-link" aria-expanded={adding === 'link'} onClick={() => setAdding(a => (a === 'link' ? null : 'link'))}>{t('nb.goals.link')}</button><button type="button" className="n-link" onClick={() => { setName(''); setAdding('goal'); }}>{t('nb.goals.create')}</button></div>}
      </section>

      <section className="n-inner nb-box" aria-label={t('nb.att.t')}>
        <h3 className="n-card-title">{t('nb.att.t')}</h3>
        <div className="nb-atts">
          {attachments.map(a => (
            <div key={a.id}>
              <button type="button" className="nb-att" title={a.name} aria-label={a.name} onClick={() => onOpenAttachment(a)}>{a.type === 'image' ? <img src={a.thumbnail ?? a.url} alt="" /> : <><Icon name="note" size={20} /><span className="n-ellipsis">{a.name}</span></>}</button>
              <button type="button" className="nb-att__x" aria-label={t('nb.att.rm', { v: a.name })} onClick={() => onUpdate({ attachments: attachments.filter(x => x.id !== a.id) })}><Icon name="close" size={12} /></button>
            </div>
          ))}
          <button type="button" className="nb-att nb-att--add" aria-label={t('nb.att.add')} onClick={() => fileRef.current?.click()}><Icon name="plus" /></button>
        </div>
        <input ref={fileRef} type="file" multiple hidden onChange={e => { onFiles(e.target.files); e.target.value = ''; }} />
      </section>
    </div>
  );
}

function Row({ label, children, onRemove }: { label: string; children: ReactNode; onRemove?: () => void }) {
  const { t } = useTranslation();
  return <div className="nb-prop"><span className="n-mut-card">{label}{onRemove && <button type="button" aria-label={t('nb.prop.rm', { v: label })} onClick={onRemove}><Icon name="close" size={12} /></button>}</span>{children}</div>;
}
