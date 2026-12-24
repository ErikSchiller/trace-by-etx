import { useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, LayoutGrid, LayoutList, MoreHorizontal, Star } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, notebookText } from '../../i18n/labels';
import { useNotebookStore, DEFAULT_FOLDER_NAMES, type Folder, type Note } from '../../store/notebookStore';
import { useGoalsStore, useUserGoals } from '../../store/goalsStore';
import { usePlan } from '../../hooks/usePlan';
import { useUpgradeModal } from '../../store/upgradeModalStore';
import { useToast } from '../../components/UI/ToastProvider';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { Bar, Btn, Card, EmptyState, Input, Segmented } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { Menu, MenuItem, below, type Point } from '../../components/Notebook/Menu';
import { coverStyle } from '../../components/Notebook/CoverImagePicker';
import { goalPct } from '../../components/Notebook/GoalDetail';
import { localDateKey } from '../../utils/dates';
import { NotebookIcon, IconPicker } from './icons';

export type View = 'all' | 'favorites' | string;
export type LibraryTab = 'notes' | 'folders' | 'goals';

interface Props {
  tab: LibraryTab;
  onTab: (t: LibraryTab) => void;
  view: View;
  onView: (v: View) => void;
  viewName: string;
  search: string;
  onSearch: (q: string) => void;
  /** Already filtered by collection or search. */
  list: Note[];
  notes: Note[];
  folders: Folder[];
  activeNoteId: string | null;
  activeGoalId: string | null;
  onOpenNote: (id: string) => void;
  onNoteMenu: (id: string, at: Point) => void;
  onOpenGoal: (id: string) => void;
  onNew: () => void;
  onBlank: () => void;
}

/** Left column: notes, collections and goals. */
export function Library(p: Props) {
  const { t } = useTranslation();
  const [layout, setLayout] = useState<'list' | 'grid'>(() => (localStorage.getItem('trace_nb_layout') === 'grid' ? 'grid' : 'list'));
  const flip = () => { const n = layout === 'list' ? 'grid' : 'list'; setLayout(n); localStorage.setItem('trace_nb_layout', n); };
  const searching = !!p.search.trim();
  return (
    <Card className="nb-lib" index={1} as="section" aria-label={t('nb.tabs.aria')}>
      <Segmented<LibraryTab> inner aria-label={t('nb.tabs.aria')} value={p.tab} onChange={p.onTab} options={(['notes', 'folders', 'goals'] as const).map(v => ({ value: v, label: t(`nb.tabs.${v}`) }))} />
      {p.tab === 'notes' && (
        <>
          <Btn block onClick={p.onNew}><Icon name="plus" />{t('nb.newNote')}</Btn>
          <div className="nb-lib__find">
            <Input type="search" aria-label={t('nb.search')} placeholder={t('nb.search')} value={p.search} onChange={e => p.onSearch(e.target.value)} />
            <Btn variant="ghost" icon aria-label={t(layout === 'list' ? 'nb.grid' : 'nb.list')} title={t(layout === 'list' ? 'nb.grid' : 'nb.list')} onClick={flip}>{layout === 'list' ? <LayoutGrid size={18} strokeWidth={1.7} /> : <LayoutList size={18} strokeWidth={1.7} />}</Btn>
          </div>
          <button type="button" className="nb-lib__view" onClick={() => (searching ? p.onSearch('') : p.onTab('folders'))}>
            <b className="n-ellipsis">{searching ? t('nb.results') : p.viewName}</b><span className="n-mut n-small">{searching ? t('nb.clear') : t('nb.n', { count: p.list.length })}</span>
          </button>
          {p.list.length === 0 ? (
            searching ? <p className="n-mut nb-none">{t('nb.noResults', { q: p.search })}</p>
              : <EmptyState title={p.view === 'all' ? t('nb.none') : t('nb.noNotes', { v: p.viewName })} action={<Btn variant="secondary" size="sm" onClick={p.onBlank}>{t('nb.first')}</Btn>} />
          ) : (
            <ul className="nb-notes" data-layout={layout}>
              {p.list.map(n => (
                <li key={n.id} className="nb-note" data-on={(!p.activeGoalId && n.id === p.activeNoteId) || undefined} onContextMenu={e => { e.preventDefault(); p.onNoteMenu(n.id, { x: e.clientX, y: e.clientY }); }}>
                  <button type="button" className="nb-note__go" aria-current={!p.activeGoalId && n.id === p.activeNoteId ? 'true' : undefined} onClick={() => p.onOpenNote(n.id)}>
                    {n.cover && (layout === 'grid' || n.cover.type === 'image') && <i style={coverStyle(n.cover)} />}
                    <span className="nb-note__t">
                      <b>{n.favorite && <Star size={13} fill="currentColor" aria-label={t('nb.fav')} />}{n.title || t('nb.untitled')}</b>
                      <span className="nb-note__p">{n.content.replace(/\s+/g, ' ').trim().slice(0, 120) || t('nb.noContent')}</span>
                      <span className="nb-note__m">{dayMonth(localDateKey(new Date(n.updatedAt)))}{n.tags.slice(0, 2).map(x => <em key={x}>{notebookText(t, x)}</em>)}{n.tags.length > 2 && <em>+{n.tags.length - 2}</em>}</span>
                    </span>
                  </button>
                  <button type="button" className="nb-dots" aria-label={`${t('nb.act.more')}: ${n.title || t('nb.untitled')}`} aria-haspopup="menu" onClick={e => p.onNoteMenu(n.id, below(e.currentTarget))}><MoreHorizontal size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {p.tab === 'folders' && <Folders {...p} />}
      {p.tab === 'goals' && <Goals {...p} />}
    </Card>
  );
}

function Goals({ activeGoalId, onOpenGoal }: Props) {
  const { t } = useTranslation();
  const goals = useUserGoals();
  const addGoal = useGoalsStore(s => s.addGoal);
  return (
    <>
      <Btn block onClick={() => onOpenGoal(addGoal({ title: t('nb.goals.def'), category: 'personal', type: 'milestone' }).id)}><Icon name="plus" />{t('nb.goals.def')}</Btn>
      {goals.length === 0 && <EmptyState title={t('nb.goals.empty')} />}
      {goals.map(g => { const pct = goalPct(g); return <button key={g.id} type="button" className="nb-goalrow" aria-current={g.id === activeGoalId ? 'true' : undefined} onClick={() => onOpenGoal(g.id)}><span className="n-sp"><b className="n-ellipsis">{notebookText(t, g.title)}</b><span className="n-mut-card n-small">{pct}%</span></span><Bar pct={pct} /></button>; })}
    </>
  );
}

function Folders({ folders, notes, view, onView }: Props) {
  const { t } = useTranslation();
  const { push } = useToast();
  const { isAtFolderLimit, isFree } = usePlan();
  const openUpgrade = useUpgradeModal(s => s.open);
  const store = useNotebookStore();
  const [menu, setMenu] = useState<{ id: string; at: Point; icons?: boolean } | null>(null);
  const [newIcons, setNewIcons] = useState<Point | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Folder');
  const [del, setDel] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const limit = isAtFolderLimit(folders.length);
  const count = (id: string) => notes.filter(n => n.folderId === id).length;
  const at = folders.find(f => f.id === menu?.id), gone = folders.find(f => f.id === del);
  const isProtected = (f: Folder) => !!f.system || !!f.isDefault || DEFAULT_FOLDER_NAMES.includes(f.name);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = folders.map(f => f.id);
    store.reorderFolders(arrayMove(ids, ids.indexOf(active.id as string), ids.indexOf(over.id as string)));
  };
  const create = () => {
    const n = name.trim();
    if (n) { const f = store.addFolder(n, icon); onView(f.id); push({ kind: 'success', text: t('nb.folder.created') }); }
    setCreating(false); setName(''); setIcon('Folder');
  };
  return (
    <>
      <Btn block disabled={limit || creating} onClick={() => setCreating(true)}><Icon name="plus" />{t('nb.folder.new')}</Btn>
      {limit && isFree && <div className="n-inner nb-limit"><span>{t('nb.folder.limit')}</span><button type="button" className="n-link" onClick={() => openUpgrade()}>{t('nb.folder.seePro')}</button></div>}
      {creating && (
        <form className="nb-addrow" onSubmit={e => { e.preventDefault(); create(); }}>
          <Btn variant="ghost" icon aria-label={t('nb.folder.icon')} onClick={e => setNewIcons(below(e.currentTarget))}><NotebookIcon name={icon} /></Btn>
          <Input autoFocus aria-label={t('nb.folder.name')} placeholder={t('nb.folder.name')} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setCreating(false); }} />
          <Btn type="submit" size="sm">{t('nb.folder.create')}</Btn>
        </form>
      )}
      <div>
        <Row icon={<Icon name="note" />} name={t('nb.all')} count={notes.length} on={view === 'all'} onClick={() => onView('all')} />
        <Row icon={<Star size={18} strokeWidth={1.7} />} name={t('nb.fav')} count={notes.filter(n => n.favorite).length} on={view === 'favorites'} onClick={() => onView('favorites')} />
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={folders.map(f => f.id)} strategy={verticalListSortingStrategy}>
            {folders.map(f => (renaming === f.id ? (
              <form key={f.id} className="nb-addrow" onSubmit={e => { e.preventDefault(); if (name.trim()) { store.updateFolder(f.id, { name: name.trim() }); push({ kind: 'success', text: t('nb.folder.renamed') }); } setRenaming(null); }}>
                <Input autoFocus aria-label={t('nb.folder.name')} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setRenaming(null); }} />
                <Btn type="submit" size="sm">{t('lbl.save')}</Btn>
              </form>
            ) : <FolderRow key={f.id} folder={f} count={count(f.id)} on={view === f.id} onClick={() => onView(f.id)} onMenu={at => setMenu({ id: f.id, at })} />))}
          </SortableContext>
        </DndContext>
      </div>
      {newIcons && <Menu at={newIcons} width={290} label={t('nb.folder.icon')} onClose={() => setNewIcons(null)}><IconPicker current={icon} onSelect={n => { setIcon(n); setNewIcons(null); }} /></Menu>}
      {menu && at && (menu.icons
        ? <Menu key="icons" at={menu.at} width={290} label={t('nb.folder.changeIcon')} onClose={() => setMenu(null)}><IconPicker current={at.icon} onSelect={n => { store.updateFolder(at.id, { icon: n }); setMenu(null); }} /></Menu>
        : (
          <Menu key="menu" at={menu.at} label={t('nb.folder.options')} onClose={() => setMenu(null)}>
            <MenuItem onClick={() => { setName(notebookText(t, at.name)); setRenaming(at.id); setMenu(null); }}>{t('nb.folder.rename')}</MenuItem>
            <MenuItem onClick={() => setMenu({ ...menu, icons: true })}>{t('nb.folder.changeIcon')}</MenuItem>
            {!isProtected(at) && <MenuItem danger onClick={() => { setDel(at.id); setMenu(null); }}>{t('lbl.delete')}</MenuItem>}
          </Menu>
        ))}
      <ConfirmDialog open={!!del} title={t('nb.folder.delTitle')} description={gone ? t('nb.folder.delText', { v: gone.name, n: count(gone.id) }) : ''} confirmText={t('lbl.delete')} destructive onCancel={() => setDel(null)}
        onConfirm={() => { if (del) { store.deleteFolder(del); if (view === del) onView('all'); } setDel(null); }} />
    </>
  );
}

function Row({ icon, name, count, on, onClick }: { icon: React.ReactNode; name: string; count: number; on: boolean; onClick: () => void }) {
  return <button type="button" className="nb-folder__go" aria-current={on ? 'true' : undefined} onClick={onClick}>{icon}<span className="n-ellipsis">{name}</span><span className="n-mut-card n-small">{count}</span></button>;
}

function FolderRow({ folder, count, on, onClick, onMenu }: { folder: Folder; count: number; on: boolean; onClick: () => void; onMenu: (at: Point) => void }) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: folder.id });
  const name = notebookText(t, folder.name);
  return (
    <div ref={setNodeRef} className="nb-folder" data-drag={isDragging || undefined} style={{ transform: CSS.Translate.toString(transform), transition }} onContextMenu={e => { e.preventDefault(); onMenu({ x: e.clientX, y: e.clientY }); }}>
      <Row icon={<NotebookIcon name={folder.icon} />} name={name} count={count} on={on} onClick={onClick} />
      <button type="button" {...attributes} {...listeners} className="nb-dots nb-dots--grip" aria-label={`${t('nb.folder.move')}: ${name}`}><GripVertical size={16} /></button>
      <button type="button" className="nb-dots" aria-label={`${t('nb.folder.options')}: ${name}`} aria-haspopup="menu" onClick={e => onMenu(below(e.currentTarget))}><MoreHorizontal size={16} /></button>
    </div>
  );
}
