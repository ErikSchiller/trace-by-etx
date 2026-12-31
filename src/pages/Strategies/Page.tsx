import { useRef, useState, type KeyboardEvent } from 'react';
import { nanoid } from 'nanoid';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel } from '../../i18n/labels';
import type { StrategyItem } from '../../hooks/useStrategies';
import { MAX_IMAGES, useStrategyStore, type StrategyPatch } from '../../store/strategyStore';
import type { Session } from '../../store/tradeStore';
import { processImageForUpload } from '../../utils/imageProcessing';
import { ImageLightbox } from '../../components/UI/ImageLightbox';
import { useToast } from '../../components/UI/ToastProvider';
import { Btn, Card, Input, Textarea } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import '../../components/Modals/trade-modals.css';

/* What the trader writes about the setup. Everything saves as it is typed. */

const SESSIONS: Session[] = ['asia', 'london', 'premarket', 'new_york'];
const useWrite = (item: StrategyItem) => {
  const write = useStrategyStore(s => s.write);
  return (patch: StrategyPatch) => { write(item.page?.setup ?? item.name, patch); };
};

export function Rules({ item }: { item: StrategyItem }) {
  const { t } = useTranslation();
  const write = useWrite(item);
  const [rows, setRows] = useState(() => (item.page?.rules.length ? item.page.rules : [{ id: nanoid(), text: '' }]));
  const box = useRef<HTMLOListElement>(null);
  const change = (next: typeof rows) => {
    setRows(next);
    const rules = next.filter(r => r.text.trim());
    // An empty row is not something written.
    if (rules.length || item.page?.rules.length) write({ rules });
  };
  const focus = (i: number) => requestAnimationFrame(() => box.current?.querySelectorAll('textarea')[i]?.focus());
  const add = (at: number) => { setRows([...rows.slice(0, at), { id: nanoid(), text: '' }, ...rows.slice(at)]); focus(at); };
  const drop = (i: number) => { const next = rows.filter((_, j) => j !== i); change(next.length ? next : [{ id: nanoid(), text: '' }]); focus(Math.max(0, i - 1)); };
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (rows[i].text.trim()) add(i + 1); }
    else if (e.key === 'Backspace' && !rows[i].text && rows.length > 1) { e.preventDefault(); drop(i); }
  };
  return (
    <Card span={7} index={1} as="section" aria-label={t('st.rules')}>
      <h2 className="n-card-title">{t('st.rules')}</h2>
      <ol ref={box} className="st-rules">
        {rows.map((r, i) => (
          <li key={r.id}>
            <span aria-hidden="true">{i + 1}</span>
            <textarea rows={1} value={r.text} maxLength={300} aria-label={t('st.rule', { n: i + 1 })} placeholder={i ? '' : t('st.rulePh')} onChange={e => change(rows.map(x => (x.id === r.id ? { ...x, text: e.target.value.replace(/\n/g, ' ') } : x)))} onKeyDown={e => onKey(e, i)} />
            {(rows.length > 1 || r.text) && <button type="button" aria-label={t('st.rmRule', { n: i + 1 })} onClick={() => drop(i)}><Icon name="close" size={12} /></button>}
          </li>
        ))}
      </ol>
      <button type="button" className="n-link st-add" onClick={() => add(rows.length)}><Icon name="plus" size={14} />{t('st.addRule')}</button>
      <label className="n-field-label" htmlFor="st-desc">{t('st.desc')}</label>
      <Textarea id="st-desc" rows={3} maxLength={2000} placeholder={t('st.descPh')} value={item.page?.description ?? ''} onChange={e => write({ description: e.target.value })} />
    </Card>
  );
}

export function Context({ item }: { item: StrategyItem }) {
  const { t } = useTranslation();
  const write = useWrite(item);
  const setImages = useStrategyStore(s => s.setImages);
  const { push } = useToast();
  const [market, setMarket] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const markets = item.page?.markets ?? [], sessions = item.page?.sessions ?? [], images = item.page?.images ?? [];
  const setup = item.page?.setup ?? item.name;
  const offer = [...new Set(item.trades.map(x => x.asset))].filter(a => !markets.includes(a)).slice(0, 6);
  const addMarket = (m: string) => { const v = m.trim().toUpperCase(); if (v && !markets.includes(v)) write({ markets: [...markets, v] }); setMarket(''); };
  const upload = async (files: FileList | null) => {
    const list = [...(files ?? [])].filter(f => f.type.startsWith('image/'));
    if (!list.length) return;
    if (list.length > MAX_IMAGES - images.length) push({ kind: 'error', text: t('st.maxImg', { n: MAX_IMAGES }) });
    setBusy(true);
    try {
      const done: string[] = [];
      for (const f of list.slice(0, MAX_IMAGES - images.length)) done.push(await processImageForUpload(f));
      if (done.length) await setImages(setup, l => [...l, ...done].slice(0, MAX_IMAGES));
    } catch (e) { console.error('[Strategies]', e); push({ kind: 'error', text: t('tm.e.img') }); }
    setBusy(false);
  };
  return (
    <Card span={5} index={2} as="section" aria-label={t('st.where')} className="st-ctx">
      <h2 className="n-card-title">{t('st.where')}</h2>
      <div>
        <span className="n-field-label">{t('st.markets')}</span>
        <div className="n-chips">
          {markets.map(m => <button key={m} type="button" className="n-chip" aria-pressed="true" aria-label={t('st.rmMarket', { v: m })} onClick={() => write({ markets: markets.filter(x => x !== m) })}>{m}</button>)}
          {offer.map(m => <button key={m} type="button" className="n-chip" aria-pressed="false" onClick={() => addMarket(m)}>{m}</button>)}
        </div>
        <form className="st-market" onSubmit={e => { e.preventDefault(); addMarket(market); }}><Input aria-label={t('st.addMarket')} placeholder={t('st.addMarket')} value={market} maxLength={20} onChange={e => setMarket(e.target.value)} autoCapitalize="characters" autoComplete="off" /><Btn type="submit" variant="ghost" disabled={!market.trim()}>{t('lbl.add')}</Btn></form>
      </div>
      <div>
        <span className="n-field-label">{t('st.sessions')}</span>
        <div className="n-chips" role="group" aria-label={t('st.sessions')}>{SESSIONS.map(s => <button key={s} type="button" className="n-chip" aria-pressed={sessions.includes(s)} onClick={() => write({ sessions: sessions.includes(s) ? sessions.filter(x => x !== s) : [...sessions, s] })}>{sessionLabel(t, s)}</button>)}</div>
      </div>
      <div>
        <span className="n-field-label">{t('st.images')} ({images.length}/{MAX_IMAGES})</span>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => { void upload(e.target.files); e.target.value = ''; }} />
        <div className="tm-shots" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void upload(e.dataTransfer.files); }}>
          {images.map((src, i) => (
            <div key={src.slice(-40) + i} className="tm-shot">
              <button type="button" aria-label={t('tm.viewShot', { n: i + 1 })} onClick={() => setView(i)}><img src={src} alt="" /></button>
              <button type="button" className="tm-shot__x" aria-label={t('tm.removeShot', { n: i + 1 })} onClick={() => void setImages(setup, l => l.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button>
            </div>
          ))}
          {images.length < MAX_IMAGES && <button type="button" className="tm-shot__add" disabled={busy} onClick={() => file.current?.click()}><Icon name="plus" />{t(busy ? 'tm.processing' : 'tm.addShot')}</button>}
        </div>
      </div>
      <ImageLightbox images={images} initialIndex={view ?? 0} isOpen={view !== null} onClose={() => setView(null)} caption={item.name} />
    </Card>
  );
}
