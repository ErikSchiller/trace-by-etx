import { useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { processImageForUpload } from '../../utils/imageProcessing';
import { SCENE } from '../../data/noteTemplates';
import type { NoteCover } from '../../store/notebookStore';
import { Btn, Input, Modal, ModalHead, Segmented } from '../noche/ui';
import { Icon } from '../noche/icons';

const GRADIENTS = ['linear-gradient(135deg,#12275c,#4f8fff)', 'linear-gradient(135deg,#0a1328,#2b4a86)', 'linear-gradient(160deg,#16305f,#7fa9e8)', 'linear-gradient(135deg,#0b1122,#33415f)', 'linear-gradient(200deg,#1c4f8f,#0a1328)', 'linear-gradient(135deg,#1b2c55,#9fc3ff)'];
const COLORS = ['#0a1328', '#12275c', '#1c3f80', '#2b4a86', '#33415f', '#5b6b8f'];
const SCENE_CUTS = [12, 34, 58, 76];
/** Covers saved before the redesign keep their data; only the way they look changes. */
const LEGACY: Record<string, string> = {
  'linear-gradient(135deg,#1e3a8a,#4f8fff)': GRADIENTS[0], 'linear-gradient(135deg,#0f172a,#334155)': GRADIENTS[3], 'linear-gradient(135deg,#312e81,#8b5cf6)': GRADIENTS[2],
  'linear-gradient(135deg,#7c2d12,#f59e0b)': GRADIENTS[5], 'linear-gradient(135deg,#064e3b,#22c55e)': GRADIENTS[4], 'linear-gradient(135deg,#1e1b4b,#be123c)': GRADIENTS[1], 'linear-gradient(135deg,#1e1b4b,#4338ca)': GRADIENTS[1],
  '#1e2029': COLORS[0], '#1e3a8a': COLORS[1], '#312e81': COLORS[2], '#7c2d12': COLORS[3], '#064e3b': COLORS[4], '#4c1d95': COLORS[5],
};

/** Background for any cover, at any size. */
export function coverStyle(cover?: NoteCover, pos = cover?.position ?? 50): CSSProperties {
  if (cover?.type === 'image' && cover.url) return { background: `#0a1328 url("${cover.url.replace(/"/g, '%22')}") 50% ${pos}% / cover no-repeat` };
  return { background: (cover?.color && (LEGACY[cover.color] ?? cover.color)) || GRADIENTS[0] };
}

/* ── Cover with its actions and vertical reposition ── */
export function CoverBar({ cover, onReposition, onChange, onRemove }: { cover: NoteCover; onReposition: (position: number) => void; onChange: () => void; onRemove?: () => void }) {
  const { t } = useTranslation();
  const [moving, setMoving] = useState(false);
  const [draft, setDraft] = useState<number | null>(null);
  const pos = draft ?? cover.position ?? 50;
  const at = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 100); };
  const save = () => { if (draft !== null) { onReposition(draft); setDraft(null); } };
  return (
    <div className="nb-cover" style={coverStyle(cover, pos)} data-moving={moving || undefined}
      onPointerDown={e => { if (moving && e.target === e.currentTarget) { e.currentTarget.setPointerCapture(e.pointerId); setDraft(at(e)); } }}
      onPointerMove={e => { if (moving && e.currentTarget.hasPointerCapture(e.pointerId)) setDraft(at(e)); }}
      onPointerUp={save}>
      <div className="nb-cover__acts">
        <Btn variant="glass" size="sm" onClick={onChange}>{t('nb.cover.change')}</Btn>
        {cover.type === 'image' && (
          <Btn variant="glass" size="sm" aria-pressed={moving} onClick={() => { save(); setMoving(m => !m); }}
            onKeyDown={e => { if (moving && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); onReposition(Math.max(0, Math.min(100, pos + (e.key === 'ArrowDown' ? 5 : -5)))); } }}>{t(moving ? 'nb.cover.done' : 'nb.cover.move')}</Btn>
        )}
        {onRemove && <Btn variant="glass" size="sm" onClick={onRemove}>{t('nb.cover.remove')}</Btn>}
      </div>
      {moving && <p className="nb-cover__hint">{t('nb.cover.hint')}</p>}
    </div>
  );
}

/* ── Picker: upload / gallery / link ── */
export function CoverImagePicker({ open, recent, onPick, onClose }: { open: boolean; recent: string[]; onPick: (cover: NoteCover) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'gallery' | 'up' | 'link'>('gallery');
  const [url, setUrl] = useState('');
  const [state, setState] = useState<'' | 'busy' | 'fail'>('');
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = async (files: FileList | null) => {
    if (!files?.length) return;
    setState('busy');
    try { onPick({ type: 'image', url: await processImageForUpload(files[0]), position: 50 }); setState(''); } catch { setState('fail'); }
  };
  const group = (title: string, covers: NoteCover[]) => covers.length > 0 && (
    <>
      <h3 className="n-field-label">{title}</h3>
      <div className="nb-covers">{covers.map((c, i) => <button key={i} type="button" aria-label={`${title}: ${t('nb.cover.opt', { n: i + 1 })}`} style={coverStyle(c)} onClick={() => onPick(c)} />)}</div>
    </>
  );
  return (
    <Modal open={open} onClose={onClose} label={t('nb.cover.t')} width={540}>
      <ModalHead title={t('nb.cover.t')} onClose={onClose} closeLabel={t('lbl.close')} />
      <Segmented inner className="nb-gap" aria-label={t('nb.cover.t')} value={tab} onChange={setTab} options={(['gallery', 'up', 'link'] as const).map(v => ({ value: v, label: t(`nb.cover.${v}`) }))} />
      {tab === 'up' && (
        <button type="button" className="nb-drop" onClick={() => fileRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); onFile(e.dataTransfer.files); }}>
          <Icon name="plus" size={24} /><b role="status">{t(state === 'busy' ? 'nb.cover.busy' : state === 'fail' ? 'nb.cover.fail' : 'nb.cover.drop')}</b><span className="n-mut-card n-small">{t('nb.cover.dropText')}</span>
        </button>
      )}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { onFile(e.target.files); e.target.value = ''; }} />
      {tab === 'gallery' && (
        <>
          {group(t('nb.cover.recent'), recent.filter(u => u !== SCENE).slice(0, 8).map(u => ({ type: 'image', url: u, position: 50 })))}
          {group(t('nb.cover.scene'), SCENE_CUTS.map(position => ({ type: 'image', url: SCENE, position })))}
          {group(t('nb.cover.grads'), GRADIENTS.map(color => ({ type: 'gradient', color })))}
          {group(t('nb.cover.colors'), COLORS.map(color => ({ type: 'color', color })))}
        </>
      )}
      {tab === 'link' && (
        <form className="nb-gap" onSubmit={e => { e.preventDefault(); if (url.trim()) onPick({ type: 'image', url: url.trim(), position: 50 }); }}>
          <Input label={t('nb.cover.paste')} type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…" />
          <div className="n-modal__foot"><Btn type="submit" disabled={!url.trim()}>{t('nb.cover.use')}</Btn></div>
        </form>
      )}
    </Modal>
  );
}
