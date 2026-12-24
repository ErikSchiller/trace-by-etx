import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2, MoreHorizontal, Star } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, notebookText, relTime, shortDate } from '../../i18n/labels';
import { useNotebookStore, useUserFolders, useUserNotes, ensureBlocks, newBlock, type Attachment, type Block, type BlockType, type Note } from '../../store/notebookStore';
import { useGoalsStore, useUserGoals } from '../../store/goalsStore';
import { useUserTrades } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToast } from '../../components/UI/ToastProvider';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { ImageLightbox } from '../../components/UI/ImageLightbox';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { Btn, Card, EmptyState, Input, Modal, ModalHead } from '../../components/noche/ui';
import { TradeLine } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { CoverBar, CoverImagePicker } from '../../components/Notebook/CoverImagePicker';
import { TradesTableConfigModal } from '../../components/Notebook/EmbeddedTradesTable';
import { GoalDetail, goalPct } from '../../components/Notebook/GoalDetail';
import { Menu, MenuItem, below, type Point } from '../../components/Notebook/Menu';
import { NoteSidebar } from '../../components/Notebook/NoteSidebar';
import { TagEditor } from '../../components/Notebook/TagEditor';
import { TemplatePicker, type CreateFields } from '../../components/Notebook/TemplatePicker';
import { checkFirstNoteMilestone } from '../../utils/milestones';
import { localDateKey } from '../../utils/dates';
import { nodeToPngBlob } from '../../utils/domImage';
import { processImageForUpload } from '../../utils/imageProcessing';
import { consumeNoteIntent } from '../../utils/noteIntent';
import { BLOCK_OPTIONS, BlockList, EditableText, blockContent, isPicked } from './NotebookBlocks';
import { NotebookIcon } from './icons';
import { Library, type LibraryTab, type View } from './Library';
import './notebook.css';

type Overlay = 'focus' | 'full' | null;
type Dialog = 'templates' | 'cover' | 'share' | null;

function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href; a.download = name; a.click();
  if (href.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(href), 1000);
}
const fileName = (title: string) => (title || 'note').replace(/[^\p{L}\p{N}-]+/gu, '_');

export function Notebook() {
  const { t } = useTranslation();
  const folders = useUserFolders();
  const notes = useUserNotes();
  const goals = useUserGoals();
  const trades = useUserTrades();
  const sym = useSettingsStore(s => s.currencySymbol);
  const store = useNotebookStore();
  const addGoal = useGoalsStore(s => s.addGoal);
  const { push } = useToast();
  const ok = (key: string) => push({ kind: 'success', text: t(key) });

  const ensureDefaults = useNotebookStore(s => s.ensureDefaultFolders);
  const seedGoals = useGoalsStore(s => s.seedTemplatesIfEmpty);
  useEffect(() => { ensureDefaults(); seedGoals(); }, [ensureDefaults, seedGoals]);

  const [tab, setTab] = useState<LibraryTab>('notes');
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [noteId, setNoteId] = useState<string | null>(null);
  const [goalId, setGoalId] = useState<string | null>(null);
  /** On a phone the list and the note take turns. */
  const [reading, setReading] = useState(false);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [menu, setMenu] = useState<{ id: string; at: Point; move?: boolean } | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const [pick, setPick] = useState<{ type: BlockType; index: number; blocks: Block[] } | null>(null);
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) return notes.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some(x => x.toLowerCase().includes(q)));
    return view === 'all' ? notes : view === 'favorites' ? notes.filter(n => n.favorite) : notes.filter(n => n.folderId === view);
  }, [notes, search, view]);
  const note = notes.find(n => n.id === noteId) ?? null;
  // Reads the current value, so a note requested in the same tick is not overridden.
  useEffect(() => { setNoteId(cur => (list.some(n => n.id === cur) ? cur : list[0]?.id ?? null)); }, [list, noteId]);

  /* ── Autosave: edits wait 0.9 s and are merged, never replaced ── */
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [saveState, setSaveState] = useState<'' | 'saving' | 'saved'>('');
  const pending = useRef<{ id: string; patch: Partial<Note> } | null>(null);
  const timer = useRef(0);
  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    pending.current = null;
    if (p) useNotebookStore.getState().updateNote(p.id, p.patch);
    return !!p;
  }, []);
  const save = (patch: Partial<Note>) => {
    if (!note) return;
    if (pending.current && pending.current.id !== note.id) flush();
    pending.current = { id: note.id, patch: { ...pending.current?.patch, ...patch } };
    setSaveState('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { flush(); setSaveState('saved'); timer.current = window.setTimeout(() => setSaveState(''), 1500); }, 900);
  };
  const saveBlocks = (b: Block[]) => { setBlocks(b); save({ blocks: b }); };
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hide); flush(); };
  }, [flush]);
  useEffect(() => {
    flush();
    const n = useNotebookStore.getState().notes.find(x => x.id === noteId);
    if (!n) return;
    setTitle(n.title); setSubtitle(n.subtitle ?? ''); setBlocks(ensureBlocks(n)); setSaveState('');
  }, [noteId, flush]);

  /* ── Notes ── */
  const openNote = (id: string) => { setNoteId(id); setGoalId(null); setReading(true); };
  const openGoal = (id: string) => { setGoalId(id); setOverlay(null); setReading(true); };
  const showView = (v: View) => { setView(v); setSearch(''); setTab('notes'); };
  const targetFolder = () => (view !== 'all' && view !== 'favorites' ? view : folders[0]?.id ?? null);
  const createNote = (fields?: CreateFields) => {
    const fid = targetFolder();
    setDialog(null);
    if (!fid) { push({ kind: 'error', text: t('nb.folder.need') }); return; }
    const n = store.addNote(fid, fields?.title ?? '');
    if (fields) store.updateNote(n.id, { title: fields.title, blocks: fields.blocks, cover: fields.cover, properties: fields.properties, tags: fields.tags });
    checkFirstNoteMilestone(useNotebookStore.getState().notes.filter(x => x.userId === n.userId).length);
    setSearch(''); setTab('notes');
    if (view === 'favorites') setView(fid);
    openNote(n.id);
  };
  const duplicate = (id: string) => { flush(); const c = store.duplicateNote(id); if (c) { openNote(c.id); ok('nb.done.dup'); } };
  const move = (id: string, fid: string) => { store.moveNote(id, fid); if (view !== 'all' && view !== 'favorites') setView(fid); };
  const exportMd = (id: string) => {
    flush();
    const n = useNotebookStore.getState().notes.find(x => x.id === id);
    if (!n) return;
    const md = `# ${n.title || t('nb.untitled')}\n\n${n.subtitle ? `${n.subtitle}\n\n` : ''}${n.content}`;
    download(URL.createObjectURL(new Blob([md], { type: 'text/markdown' })), `${fileName(n.title)}.md`);
    ok('nb.done.md');
  };

  /* ── Blocks ── */
  const startPick = (type: BlockType, index: number, from: Block[]) => { setPick({ type, index, blocks: from }); if (type === 'image') fileRef.current?.click(); };
  const insertPicked = (body: Block['content']) => {
    if (!pick) return;
    saveBlocks([...pick.blocks.slice(0, pick.index), newBlock(pick.type, body), ...pick.blocks.slice(pick.index)]);
    setPick(null);
  };
  const addBlock = (type: BlockType, level?: 2 | 3) => {
    if (isPicked(type)) { startPick(type, blocks.length, blocks); return; }
    const b = newBlock(type, blockContent(type, '', level));
    saveBlocks([...blocks, b]);
    if (type !== 'divider') setFocusId(b.id);
  };
  const onImage = async (files: FileList | null) => {
    if (!files?.length) return;
    try { insertPicked({ dataUrl: await processImageForUpload(files[0]), caption: '' }); } catch { setPick(null); push({ kind: 'error', text: t('nb.done.badImg') }); }
  };
  const insertGoal = (id: string) => {
    insertPicked({ goalId: id });
    if (note && !note.linkedGoalIds?.includes(id)) store.updateNote(note.id, { linkedGoalIds: [...(note.linkedGoalIds ?? []), id] });
  };
  const openImage = (url: string) => { const images = blocks.filter(b => b.type === 'image' && b.content.dataUrl).map(b => b.content.dataUrl!); setLightbox({ images: images.length ? images : [url], index: Math.max(0, images.indexOf(url)) }); };
  const openAttachment = (a: Attachment) => (a.type === 'image' ? setLightbox({ images: [a.url], index: 0 }) : download(a.url, a.name));

  const share = async (how: 'copy' | 'download') => {
    if (!content.current) return;
    setSharing(true);
    content.current.dataset.export = '';
    try {
      const blob = await nodeToPngBlob(content.current, { bg: '#0b1122', scale: 2 });
      if (how === 'download') { download(URL.createObjectURL(blob), `${fileName(title)}.png`); ok('nb.done.img'); }
      else try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); ok('nb.done.copied'); } catch { push({ kind: 'error', text: t('nb.done.noCopy') }); }
    } catch { push({ kind: 'error', text: t('nb.done.imgFail') }); }
    delete content.current?.dataset.export;
    setSharing(false);
  };

  /* ── Events from the rest of the app, and shortcuts ── */
  const live = useRef({ createNote, openNote });
  useEffect(() => { live.current = { createNote, openNote }; });
  useEffect(() => {
    const onNew = () => live.current.createNote();
    const onOpen = (e: Event) => {
      const n = useNotebookStore.getState().notes.find(x => x.id === (e as CustomEvent<{ id: string }>).detail?.id);
      if (n) { setSearch(''); setTab('notes'); setView(n.folderId); live.current.openNote(n.id); }
    };
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      if (mod && !e.shiftKey && k === 'n') { e.preventDefault(); setDialog('templates'); }
      else if (mod && e.shiftKey && k === 'f') { e.preventDefault(); setOverlay(o => (o === 'focus' ? null : 'focus')); }
      else if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.n-modal-backdrop, .n-pop, [role="dialog"]:not(.nb-over)')) setOverlay(null);
    };
    window.addEventListener('trace:new-note', onNew);
    window.addEventListener('trace:open-note', onOpen);
    window.addEventListener('keydown', onKey);
    consumeNoteIntent();
    return () => { window.removeEventListener('trace:new-note', onNew); window.removeEventListener('trace:open-note', onOpen); window.removeEventListener('keydown', onKey); };
  }, []);
  // The page behind a full-screen note stays still.
  useEffect(() => { if (!overlay) return; document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, [overlay]);

  const allTags = useMemo(() => [...new Set(notes.flatMap(n => n.tags))], [notes]);
  const covers = useMemo(() => [...new Set(notes.flatMap(n => (n.cover?.type === 'image' && n.cover.url ? [n.cover.url] : [])))], [notes]);
  const folderOf = folders.find(f => f.id === note?.folderId), viewFolder = folders.find(f => f.id === view);
  const viewName = view === 'all' ? t('nb.all') : view === 'favorites' ? t('nb.fav') : viewFolder ? notebookText(t, viewFolder.name) : '—';
  const nTrades = blocks.filter(b => b.type === 'trade').length;
  const menuNote = notes.find(n => n.id === menu?.id);

  const paper = note && (
    <>
      <div className="nb-bar">
        {!overlay && <Btn variant="ghost" size="sm" className="nb-back" onClick={() => setReading(false)}><Icon name="chevron" size={16} className="n-icon n-rot-l" />{t('nb.back')}</Btn>}
        <span className="n-mut-card n-small" role="status">{saveState && t(`nb.${saveState}`)}</span>
        {overlay !== 'focus' && (
          <>
            <Btn variant="ghost" size="sm" className="nb-jump" onClick={() => details.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{t('nb.act.details')}</Btn>
            <Btn variant="ghost" size="sm" onClick={() => setDialog('share')}>{t('nb.act.share')}</Btn>
            <Btn variant="ghost" size="sm" icon aria-pressed={!!note.favorite} aria-label={t(note.favorite ? 'nb.act.unfav' : 'nb.act.fav')} title={t(note.favorite ? 'nb.act.unfav' : 'nb.act.fav')} onClick={() => store.toggleFavorite(note.id)}><Star size={17} strokeWidth={1.7} fill={note.favorite ? 'currentColor' : 'none'} /></Btn>
          </>
        )}
        {!overlay && <Btn variant="ghost" size="sm" icon className="nb-desk" aria-label={t('nb.act.focus')} title={t('nb.act.focus')} onClick={() => setOverlay('focus')}><Minimize2 size={17} strokeWidth={1.7} /></Btn>}
        {!overlay && <Btn variant="ghost" size="sm" icon className="nb-desk" aria-label={t('nb.act.full')} title={t('nb.act.full')} onClick={() => setOverlay('full')}><Maximize2 size={17} strokeWidth={1.7} /></Btn>}
        <Btn variant="ghost" size="sm" icon aria-label={t('nb.act.more')} title={t('nb.act.more')} aria-haspopup="menu" onClick={e => setMenu({ id: note.id, at: below(e.currentTarget) })}><MoreHorizontal size={17} /></Btn>
        {overlay && <Btn variant="secondary" size="sm" onClick={() => setOverlay(null)}>{t('nb.act.exit')}</Btn>}
      </div>

      <div ref={content} className="nb-sheet">
        {note.cover && <CoverBar key={note.id} cover={note.cover} onReposition={position => store.updateNote(note.id, { cover: { ...note.cover!, position } })} onChange={() => setDialog('cover')} onRemove={() => store.updateNote(note.id, { cover: undefined })} />}
        <div className="nb-col">
          <EditableText key={`t-${note.id}`} className="nb-title" value={title} onChange={v => { setTitle(v); save({ title: v }); }} placeholder={t('nb.untitled')} />
          <p className="nb-meta">{[shortDate(localDateKey(new Date(note.createdAt))), t('nb.edited', { v: relTime(t, note.updatedAt) }), note.meta?.session, nTrades > 0 && t('nb.nOps', { count: nTrades })].filter(Boolean).join(', ')}</p>
          <div className="nb-chiprow">
            <button type="button" className="nb-tag nb-tag--folder" aria-haspopup="menu" aria-label={`${t('nb.act.move')}: ${folderOf ? notebookText(t, folderOf.name) : ''}`} onClick={e => setMenu({ id: note.id, at: below(e.currentTarget), move: true })}><NotebookIcon name={folderOf?.icon ?? 'Folder'} size={14} />{folderOf ? notebookText(t, folderOf.name) : '—'}</button>
            <TagEditor key={note.id} tags={note.tags} all={allTags} onChange={tags => store.updateNote(note.id, { tags })} />
            {!note.cover && <button type="button" className="nb-tag nb-tag--folder nb-addcover" onClick={() => setDialog('cover')}><Icon name="plus" size={14} />{t('nb.cover.add')}</button>}
          </div>
          <EditableText key={`s-${note.id}`} className="nb-sub" value={subtitle} onChange={v => { setSubtitle(v); save({ subtitle: v }); }} placeholder={t('nb.subtitle')} multiline />
          <BlockList key={note.id} blocks={blocks} trades={trades} calm={overlay === 'focus'} onChange={saveBlocks} onPick={startPick}
            onOpenTrade={setDetail} onOpenImage={openImage} onOpenGoal={openGoal} focusId={focusId} onFocusHandled={() => setFocusId(null)} />
        </div>
      </div>
      <div className="nb-col">
        <div className="nb-tools" role="toolbar" aria-label={t('nb.insert')}>
          {BLOCK_OPTIONS.map(o => <button key={o.key} type="button" title={t(`nb.b.${o.key}`)} aria-label={t(`nb.b.${o.key}`)} onClick={() => addBlock(o.type, o.level)}><o.Icon size={18} strokeWidth={1.7} /></button>)}
        </div>
        {overlay !== 'focus' && (
          <div ref={details} className="nb-details">
            <NoteSidebar key={note.id} note={note} folders={folders} allTags={allTags} onUpdate={patch => store.updateNote(note.id, patch)} onMove={fid => move(note.id, fid)}
              onOpenAttachment={openAttachment} onOpenGoal={openGoal} onError={text => push({ kind: 'error', text })} />
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="nb" data-reading={reading || undefined}>
      <Library tab={tab} onTab={setTab} view={view} onView={showView} viewName={viewName} search={search} onSearch={setSearch} list={list} notes={notes} folders={folders}
        activeNoteId={noteId} activeGoalId={goalId} onOpenNote={openNote} onNoteMenu={(id, at) => setMenu({ id, at })} onOpenGoal={openGoal} onNew={() => setDialog('templates')} onBlank={() => createNote()} />
      <div className="nb-main">
        {goalId ? <GoalDetail key={goalId} goalId={goalId} notes={notes} onOpenNote={openNote} onBack={() => { setGoalId(null); setReading(false); }} />
          : paper && !overlay ? <Card as="article" className="nb-paper" index={2} aria-label={title || t('nb.untitled')}>{paper}</Card>
          : !note && (
            <Card className="nb-paper" index={2}>
              <EmptyState icon={<Icon name="note" size={24} />} title={view === 'favorites' ? t('nb.empty.fav') : notes.length ? t('nb.empty.folder', { v: viewName }) : t('nb.empty.t')} text={t(view === 'favorites' ? 'nb.empty.favText' : 'nb.empty.d')}
                action={view !== 'favorites' && <Btn onClick={() => setDialog('templates')}><Icon name="plus" />{t('nb.newNote')}</Btn>} />
            </Card>
          )}
      </div>
      {overlay && paper && createPortal(<div className="nb-over" data-mode={overlay} role="dialog" aria-modal="true" aria-label={title || t('nb.untitled')}><div className="nb-over__in">{paper}</div></div>, document.body)}

      {menu && menuNote && (
        <Menu key={menu.move ? 'move' : 'menu'} at={menu.at} width={250} label={t(menu.move ? 'nb.act.move' : 'nb.act.more')} onClose={() => setMenu(null)}>
          {menu.move ? folders.filter(f => f.id !== menuNote.folderId).map(f => <MenuItem key={f.id} icon={<NotebookIcon name={f.icon} />} onClick={() => { move(menuNote.id, f.id); ok('nb.done.moved'); setMenu(null); }}>{notebookText(t, f.name)}</MenuItem>) : (
            <>
              {menuNote.id !== noteId && <MenuItem onClick={() => { openNote(menuNote.id); setMenu(null); }}>{t('nb.act.open')}</MenuItem>}
              <MenuItem onClick={() => { duplicate(menuNote.id); setMenu(null); }}>{t('nb.act.duplicate')}</MenuItem>
              <MenuItem onClick={() => { store.toggleFavorite(menuNote.id); setMenu(null); }}>{t(menuNote.favorite ? 'nb.act.unfav' : 'nb.act.fav')}</MenuItem>
              <MenuItem onClick={() => setMenu({ ...menu, move: true })}>{t('nb.act.move')}</MenuItem>
              <MenuItem onClick={() => { flush(); store.saveAsTemplate(menuNote.id); ok('nb.done.tpl'); setMenu(null); }}>{t('nb.act.tpl')}</MenuItem>
              <MenuItem onClick={() => { exportMd(menuNote.id); setMenu(null); }}>{t('nb.act.md')}</MenuItem>
              <div className="n-pop__sep" />
              <MenuItem danger onClick={() => { setDel(menuNote.id); setMenu(null); }}>{t('lbl.delete')}</MenuItem>
            </>
          )}
        </Menu>
      )}

      <TemplatePicker open={dialog === 'templates'} onCreate={createNote} onBlank={() => createNote()} onClose={() => setDialog(null)} />
      <CoverImagePicker open={dialog === 'cover'} recent={covers} onPick={cover => { if (note) store.updateNote(note.id, { cover }); setDialog(null); }} onClose={() => setDialog(null)} />
      <Modal open={dialog === 'share'} onClose={() => setDialog(null)} label={t('nb.shareTitle')} width={420}>
        <ModalHead title={t('nb.shareTitle')} onClose={() => setDialog(null)} closeLabel={t('lbl.close')} />
        <p className="n-mut-card" style={{ marginTop: 8 }}>{t('nb.shareText')}</p>
        <div className="n-modal__foot"><Btn variant="ghost" disabled={sharing} onClick={() => share('copy')}>{t('nb.copyImg')}</Btn><Btn disabled={sharing} onClick={() => share('download')}>{t(sharing ? 'nb.busy' : 'nb.dlImg')}</Btn></div>
      </Modal>
      <PickTrade open={pick?.type === 'trade'} trades={trades} sym={sym} onPick={tradeId => insertPicked({ tradeId })} onClose={() => setPick(null)} />
      <TradesTableConfigModal open={pick?.type === 'trades_table'} trades={trades} onInsert={config => insertPicked({ config })} onClose={() => setPick(null)} />
      <Modal open={pick?.type === 'goal'} onClose={() => setPick(null)} label={t('nb.goals.insert')} width={440}>
        <ModalHead title={t('nb.goals.insert')} onClose={() => setPick(null)} closeLabel={t('lbl.close')} />
        <div className="nb-picklist nb-gap">
          {goals.map(g => <button key={g.id} type="button" className="n-pop__item" onClick={() => insertGoal(g.id)}><Icon name="goal" /><span className="n-ellipsis" style={{ flex: 1 }}>{notebookText(t, g.title)}</span><span className="n-mut-card">{goalPct(g)}%</span></button>)}
          <button type="button" className="n-pop__item n-pos" onClick={() => insertGoal(addGoal({ title: t('nb.goals.def'), category: 'personal', type: 'milestone' }).id)}><Icon name="plus" />{t('nb.goals.newOne')}</button>
        </div>
      </Modal>
      {lightbox && <ImageLightbox images={lightbox.images} initialIndex={lightbox.index} isOpen onClose={() => setLightbox(null)} caption={title} />}
      <TradeDetailModal trade={trades.find(x => x.id === detail) ?? null} onClose={() => setDetail(null)} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { onImage(e.target.files); e.target.value = ''; }} />
      <ConfirmDialog open={!!del} title={t('nb.delTitle')} description={t('nb.delText')} confirmText={t('lbl.delete')} destructive onCancel={() => setDel(null)}
        onConfirm={() => { if (del) { flush(); store.deleteNote(del); if (del === noteId) { setOverlay(null); setReading(false); } } setDel(null); }} />
    </div>
  );
}

function PickTrade({ open, trades, sym, onPick, onClose }: { open: boolean; trades: ReturnType<typeof useUserTrades>; sym: string; onPick: (id: string) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const found = trades.filter(x => `${x.asset} ${x.setup} ${x.date} ${dayMonth(x.date)}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40);
  return (
    <Modal open={open} onClose={onClose} label={t('nb.pick.t')} width={500} className="n-modal--tall">
      <ModalHead title={t('nb.pick.t')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body">
        <Input data-autofocus type="search" aria-label={t('nb.pick.search')} placeholder={t('nb.pick.search')} value={q} onChange={e => setQ(e.target.value)} />
        <div className="nb-gap">{found.map(x => <TradeLine key={x.id} trade={x} symbol={sym} when={dayMonth(x.date)} onOpen={() => onPick(x.id)} />)}</div>
        {!found.length && <EmptyState title={t('nb.pick.none')} />}
      </div>
    </Modal>
  );
}

export default Notebook;
