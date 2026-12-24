import { useState } from 'react';
import { nanoid } from 'nanoid';
import { useTranslation } from '../../i18n/i18n';
import { notebookText } from '../../i18n/labels';
import { NOTE_TEMPLATES, CATEGORY_ORDER, instantiateTemplate, type TemplateCategory } from '../../data/noteTemplates';
import { useNotebookStore, type Block, type NoteCover, type NoteProperties } from '../../store/notebookStore';
import { Btn, EmptyState, Input, Modal, ModalHead, Segmented } from '../noche/ui';
import { Icon } from '../noche/icons';
import { coverStyle } from './CoverImagePicker';

export interface CreateFields { title: string; blocks: Block[]; cover?: NoteCover; properties?: NoteProperties; tags: string[] }

export function TemplatePicker({ open, onCreate, onBlank, onClose }: { open: boolean; onCreate: (fields: CreateFields) => void; onBlank: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const mine = useNotebookStore(s => s.customTemplates);
  const deleteCustom = useNotebookStore(s => s.deleteCustomTemplate);
  const [tab, setTab] = useState<'def' | 'mine'>('def');
  const [cat, setCat] = useState<TemplateCategory | 'all'>('all');
  const [q, setQ] = useState('');
  const say = (s: string) => notebookText(t, s);
  const list = NOTE_TEMPLATES.filter(x => (cat === 'all' || x.category === cat) && `${say(x.title)} ${say(x.description)}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Modal open={open} onClose={onClose} label={t('nb.tpl.new')} width={920} className="n-modal--tall nb-tpls">
      <ModalHead title={t('nb.tpl.new')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body">
        <div className="nb-tpls__bar">
          <Segmented inner aria-label={t('nb.tpl.new')} value={tab} onChange={setTab} options={[{ value: 'def', label: t('nb.tpl.def') }, { value: 'mine', label: t('nb.tpl.mine') }]} />
          {tab === 'def' && <Input type="search" aria-label={t('nb.tpl.search')} placeholder={t('nb.tpl.search')} value={q} onChange={e => setQ(e.target.value)} />}
        </div>
        {tab === 'def' && <div className="n-chips nb-gap">{(['all', ...CATEGORY_ORDER] as const).map(c => <button key={c} type="button" className="n-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{t(c === 'all' ? 'nb.tpl.all' : `nb.tpl.cat.${c}`)}</button>)}</div>}
        <div className="nb-tpls__grid">
          <button type="button" className="nb-tpl nb-tpl--blank" onClick={onBlank}><Icon name="plus" size={24} /><b>{t('nb.tpl.blankT')}</b><span>{t('nb.tpl.blankD')}</span></button>
          {tab === 'def' ? list.map(x => (
            <button key={x.id} type="button" className="nb-tpl" onClick={() => onCreate(instantiateTemplate(x, say))}><i style={{ ...coverStyle(x.cover), backgroundSize: '260%', backgroundPosition: `${(NOTE_TEMPLATES.indexOf(x) * 37) % 101}% ${x.cover?.position ?? 50}%` }} /><b>{say(x.title)}</b><span>{say(x.description)}</span></button>
          )) : mine.map(x => (
            <div key={x.id} className="nb-tplwrap">
              <button type="button" className="nb-tpl" onClick={() => onCreate({ title: x.title, blocks: x.blocks.map(b => ({ ...b, id: nanoid() })), cover: x.cover, properties: x.properties, tags: x.tags ?? [] })}><i style={coverStyle(x.cover)} /><b>{x.title}</b><span>{x.description}</span></button>
              <Btn variant="glass" size="sm" icon aria-label={`${t('nb.tpl.del')}: ${x.title}`} onClick={() => deleteCustom(x.id)}><Icon name="trash" size={16} /></Btn>
            </div>
          ))}
        </div>
        {tab === 'def' && !list.length && <EmptyState title={t('nb.tpl.none', { q })} />}
        {tab === 'mine' && !mine.length && <EmptyState title={t('nb.tpl.noMine')} text={t('nb.tpl.noMineText')} />}
      </div>
    </Modal>
  );
}
