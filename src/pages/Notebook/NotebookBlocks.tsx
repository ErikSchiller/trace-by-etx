import { useEffect, useRef, useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { nanoid } from 'nanoid';
import { GripVertical, MoreHorizontal, Type, Heading2, Heading3, Quote, Lightbulb, ListChecks, TrendingUp, Image as ImageIcon, Minus, Code2, List, ListOrdered, BarChart3, Target, type LucideIcon } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth } from '../../i18n/labels';
import { type Block, type BlockType, type ChecklistItem, type ListItem, newBlock } from '../../store/notebookStore';
import type { Trade } from '../../store/tradeStore';
import { useGoalsStore } from '../../store/goalsStore';
import { useSettingsStore } from '../../store/settingsStore';
import { EmbeddedTradesTable } from '../../components/Notebook/EmbeddedTradesTable';
import { GoalBlockView } from '../../components/Notebook/GoalDetail';
import { Menu, MenuItem, below, type Point } from '../../components/Notebook/Menu';
import { DirTag } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { fmtMoney } from '../Dashboard/format';

export interface BlockOption { key: string; type: BlockType; Icon: LucideIcon; level?: 2 | 3 }
export const BLOCK_OPTIONS: BlockOption[] = [
  { key: 'h2', type: 'heading', Icon: Heading2, level: 2 },
  { key: 'h3', type: 'heading', Icon: Heading3, level: 3 },
  ...([['paragraph', Type], ['quote', Quote], ['callout', Lightbulb], ['bulleted_list', List], ['numbered_list', ListOrdered], ['checklist', ListChecks], ['trade', TrendingUp], ['trades_table', BarChart3], ['goal', Target], ['image', ImageIcon], ['divider', Minus], ['code', Code2]] as [BlockType, LucideIcon][]).map(([type, Icon]) => ({ key: type, type, Icon })),
];
/** These need something to be chosen first, so text cannot turn into them. */
const PICKED: BlockType[] = ['trade', 'trades_table', 'goal', 'image'];
export const isPicked = (type: BlockType) => PICKED.includes(type);

/** An empty block of any type, keeping the text it is made from. */
export function blockContent(type: BlockType, text = '', level?: 2 | 3): Block['content'] {
  if (type === 'heading') return { level: level ?? 2, text };
  if (type === 'checklist') return { items: [{ id: nanoid(), text, checked: false }] };
  if (type === 'bulleted_list' || type === 'numbered_list') return { listItems: [{ id: nanoid(), text }] };
  if (type === 'callout') return { heading: '', text };
  if (type === 'divider') return {};
  return { text };
}

function caretAtEnd(el: HTMLElement): boolean {
  const sel = window.getSelection();
  if (!sel?.rangeCount || !sel.isCollapsed) return false;
  const rest = document.createRange();
  rest.selectNodeContents(el);
  rest.setStart(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
  return !rest.toString().trim();
}

/* ── EditableText: uncontrolled contentEditable with key events ── */
interface EditableProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  multiline?: boolean;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onSlash?: (at: Point) => void;
  registerFocus?: (fn: () => void) => void;
}
export function EditableText({ value, onChange, placeholder, className, multiline, onEnter, onBackspaceEmpty, onSlash, registerFocus }: EditableProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Sync DOM to external value changes (note switch, block conversion), but never
  // while the user is typing in this element (would fight the caret).
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if ((document.activeElement !== el || value === '') && el.innerText !== value) el.innerText = value;
  }, [value]);
  useEffect(() => {
    registerFocus?.(() => {
      const el = ref.current; if (!el) return;
      el.focus();
      const range = document.createRange(); range.selectNodeContents(el); range.collapse(false);
      const sel = window.getSelection(); sel?.removeAllRanges(); sel?.addRange(range);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline={!!multiline} aria-label={placeholder} tabIndex={0}
      className={`nb-edit ${className ?? ''}`} data-placeholder={placeholder}
      onInput={e => {
        const text = e.currentTarget.innerText;
        if (text === '\n') e.currentTarget.innerText = ''; // lets the placeholder show again
        if (text === '/' && onSlash) onSlash(below(e.currentTarget));
        onChange(text.replace(/\n$/, ''));
      }}
      onPaste={e => { e.preventDefault(); const text = e.clipboardData.getData('text/plain'); document.execCommand('insertText', false, multiline ? text : text.replace(/\s*\n\s*/g, ' ')); }}
      onKeyDown={e => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing && (!multiline || (onEnter && !e.shiftKey && caretAtEnd(e.currentTarget)))) { e.preventDefault(); onEnter?.(); }
        if (e.key === 'Backspace' && onBackspaceEmpty && !e.currentTarget.innerText.trim()) { e.preventDefault(); onBackspaceEmpty(); }
      }}
    />
  );
}

/* ── Trade block ── */
function TradeBlock({ trade, onOpen }: { trade?: Trade; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  if (!trade) return <p className="n-inner nb-embed n-mut-card">{t('nb.b.gone')}</p>;
  return (
    <button type="button" className="n-inner nb-embed" onClick={() => onOpen(trade.id)}>
      <Icon name="rep" />
      <span className="nb-embed__t">
        <span className="nb-embed__h"><b>{trade.asset}</b><DirTag direction={trade.direction} /></span>
        <span className="n-mut-card n-small">{[dayMonth(trade.date), trade.time, `R:R ${(trade.realRR ?? 0).toFixed(2)}`, trade.setup].filter(Boolean).join(', ')}</span>
        {trade.quickNote && <span className="n-small nb-embed__q">{trade.quickNote}</span>}
      </span>
      <b className={trade.pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(trade.pnl, sym)}</b>
    </button>
  );
}

/* ── Single sortable block ── */
interface BlockRowProps {
  block: Block;
  trades: Trade[];
  calm: boolean;
  onChange: (block: Block) => void;
  onEnterAfter: () => void;
  onDelete: () => void;
  onSlash: (at: Point) => void;
  onDuplicate: () => void;
  onConvert: (type: BlockType, level?: 2 | 3) => void;
  onOpenTrade: (id: string) => void;
  onOpenImage: (dataUrl: string) => void;
  onOpenGoal: (id: string) => void;
  registerFocus: (fn: () => void) => void;
}
function BlockRow(p: BlockRowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.block.id });
  const goals = useGoalsStore(s => s.goals);
  const [menu, setMenu] = useState<Point | null>(null);
  const [convert, setConvert] = useState(false);
  const b = p.block, c = b.content;
  const set = (patch: Block['content']) => p.onChange({ ...b, content: { ...c, ...patch } });
  const text = (cls: string, placeholder: string, multiline = true) => (
    <EditableText className={cls} value={c.text ?? ''} placeholder={placeholder} multiline={multiline} onChange={v => set({ text: v })}
      onEnter={multiline && b.type !== 'paragraph' ? undefined : p.onEnterAfter} onBackspaceEmpty={p.onDelete} onSlash={b.type === 'code' ? undefined : p.onSlash} registerFocus={p.registerFocus} />
  );
  /** Shared behaviour of lists and checklists: Enter adds a row, Backspace on an empty one removes it. */
  const row = <T extends ListItem>(items: T[], it: T, i: number, save: (next: T[]) => void, blank: () => T, cls = '') => (
    <EditableText className={`nb-li ${cls}`} value={it.text} placeholder={t('nb.b.ph.item')} registerFocus={i === items.length - 1 ? p.registerFocus : undefined}
      onChange={v => save(items.map(x => (x.id === it.id ? { ...x, text: v } : x)))}
      onEnter={() => { save([...items.slice(0, i + 1), blank(), ...items.slice(i + 1)]); focusRow(i + 1); }}
      onBackspaceEmpty={() => { if (items.length === 1) p.onDelete(); else { save(items.filter(x => x.id !== it.id)); focusRow(Math.max(0, i - 1)); } }} />
  );
  const el = useRef<HTMLDivElement | null>(null);
  const focusRow = (i: number) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const target = el.current?.querySelectorAll<HTMLElement>('.nb-li')[i]; if (!target) return;
    target.focus(); window.getSelection()?.selectAllChildren(target); window.getSelection()?.collapseToEnd();
  }));

  const body = (() => {
    switch (b.type) {
      case 'heading': return text(c.level === 3 ? 'nb-h3' : 'nb-h2', t(c.level === 3 ? 'nb.b.h3' : 'nb.b.h2'), false);
      case 'paragraph': return text('nb-p', t('nb.b.ph.p'));
      case 'quote': return text('nb-quote', t('nb.b.ph.quote'));
      case 'code': return text('nb-code', t('nb.b.ph.code'));
      case 'callout': return (
        <div className="n-inner nb-callout">
          <EditableText className="nb-callout__t" value={c.heading ?? ''} placeholder={t('nb.b.ph.callT')} onChange={v => set({ heading: v })} registerFocus={p.registerFocus} />
          <EditableText className="nb-callout__d" value={c.text ?? ''} placeholder={t('nb.b.ph.callD')} multiline onChange={v => set({ text: v })} onBackspaceEmpty={!c.heading && !c.text ? p.onDelete : undefined} />
        </div>
      );
      case 'checklist': {
        const items = c.items ?? [], save = (next: ChecklistItem[]) => set({ items: next }), blank = () => ({ id: nanoid(), text: '', checked: false });
        return (
          <div className="nb-list">
            {items.map((it, i) => (
              <div key={it.id} className="nb-list__row" data-on={it.checked || undefined}>
                <button type="button" role="checkbox" aria-checked={it.checked} aria-label={it.text || t('nb.b.ph.item')} className="nb-tick" onClick={() => save(items.map(x => (x.id === it.id ? { ...x, checked: !x.checked } : x)))}><span className="n-check" data-on={it.checked || undefined} aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M3 9.5l4 4L15 5" /></svg></span></button>
                {row(items, it, i, save, blank)}
              </div>
            ))}
            <button type="button" className="n-link" onClick={() => { save([...items, blank()]); focusRow(items.length); }}>{t('nb.b.addItem')}</button>
          </div>
        );
      }
      case 'bulleted_list':
      case 'numbered_list': {
        const items = c.listItems ?? [], save = (next: ListItem[]) => set({ listItems: next });
        return <div className="nb-list">{items.map((it, i) => <div key={it.id} className="nb-list__row"><span className="nb-list__m" aria-hidden="true">{b.type === 'numbered_list' ? `${i + 1}.` : '•'}</span>{row(items, it, i, save, () => ({ id: nanoid(), text: '' }))}</div>)}</div>;
      }
      case 'trade': return <TradeBlock trade={p.trades.find(x => x.id === c.tradeId)} onOpen={p.onOpenTrade} />;
      case 'trades_table': return <EmbeddedTradesTable config={c.config} trades={p.trades} onConfigChange={config => set({ config })} onRemove={p.onDelete} onOpenTrade={p.onOpenTrade} />;
      case 'goal': return <GoalBlockView goal={goals.find(g => g.id === c.goalId)} onOpen={() => c.goalId && p.onOpenGoal(c.goalId)} />;
      case 'image': return c.dataUrl ? (
        <figure className="nb-fig">
          <button type="button" aria-label={t('nb.b.zoom')} onClick={() => p.onOpenImage(c.dataUrl!)}><img src={c.dataUrl} alt={c.caption ?? ''} /></button>
          <EditableText className="nb-cap" value={c.caption ?? ''} placeholder={t('nb.b.ph.caption')} onChange={v => set({ caption: v })} />
        </figure>
      ) : <p className="n-mut-card">{t('nb.b.noImg')}</p>;
      case 'divider': return <hr className="nb-hr" />;
      default: return null;
    }
  })();
  if (!body) return null;

  return (
    <div ref={n => { setNodeRef(n); el.current = n; }} className="nb-block" data-type={b.type} data-drag={isDragging || undefined} style={{ transform: CSS.Translate.toString(transform), transition }}>
      {!p.calm && (
        <div className="nb-gutter" data-open={!!menu || undefined}>
          <button type="button" {...attributes} {...listeners} aria-label={t('nb.b.drag')} title={t('nb.b.drag')} className="nb-gutter__grip"><GripVertical size={16} /></button>
          <button type="button" aria-label={t('nb.b.options')} title={t('nb.b.options')} aria-haspopup="menu" aria-expanded={!!menu} onClick={e => { setConvert(false); setMenu(below(e.currentTarget)); }}><MoreHorizontal size={16} /></button>
        </div>
      )}
      {menu && (
        <Menu at={menu} label={t('nb.b.options')} onClose={() => setMenu(null)}>
          <MenuItem onClick={() => { p.onDuplicate(); setMenu(null); }}>{t('nb.act.duplicate')}</MenuItem>
          {!isPicked(b.type) && <button type="button" className="n-pop__item" aria-expanded={convert} onClick={() => setConvert(v => !v)}>{t('nb.b.convert')}<Icon name="chevron" size={16} className={`n-icon${convert ? ' n-flip' : ''}`} /></button>}
          {convert && <div className="nb-menu__sub">{BLOCK_OPTIONS.filter(o => !isPicked(o.type)).map(o => <MenuItem key={o.key} icon={<o.Icon size={17} strokeWidth={1.7} />} onClick={() => { p.onConvert(o.type, o.level); setMenu(null); }}>{t(`nb.b.${o.key}`)}</MenuItem>)}</div>}
          <MenuItem danger onClick={() => { p.onDelete(); setMenu(null); }}>{t('lbl.delete')}</MenuItem>
        </Menu>
      )}
      {body}
    </div>
  );
}

/* ── BlockList: owns the block sequence ── */
export interface BlockListProps {
  blocks: Block[];
  trades: Trade[];
  /** Focus mode: no handles, only text. */
  calm: boolean;
  onChange: (blocks: Block[]) => void;
  onOpenTrade: (id: string) => void;
  onOpenImage: (dataUrl: string) => void;
  onOpenGoal: (id: string) => void;
  /** Trades, tables, goals and images are chosen first and inserted at an index. */
  onPick: (type: BlockType, index: number, blocks: Block[]) => void;
  /** External focus request (e.g. a toolbar-inserted block). */
  focusId?: string | null;
  onFocusHandled?: () => void;
}
export function BlockList(p: BlockListProps) {
  const { t } = useTranslation();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const focusMap = useRef<Record<string, () => void>>({});
  const [slash, setSlash] = useState<{ index: number; at: Point } | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (pending && focusMap.current[pending]) { focusMap.current[pending](); setPending(null); }
  }, [pending, p.blocks]);
  useEffect(() => {
    if (p.focusId && focusMap.current[p.focusId]) { focusMap.current[p.focusId](); p.onFocusHandled?.(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.focusId, p.blocks]);

  const updateAt = (i: number, block: Block) => p.blocks.map((b, j) => (j === i ? block : b));
  const insertAt = (i: number, block: Block, focus = true) => { p.onChange([...p.blocks.slice(0, i), block, ...p.blocks.slice(i)]); if (focus) setPending(block.id); };
  const removeAt = (i: number) => {
    if (p.blocks.length === 1) { p.onChange([newBlock('paragraph', { text: '' })]); return; }
    p.onChange(p.blocks.filter((_, j) => j !== i));
    if (p.blocks[i - 1]) setPending(p.blocks[i - 1].id);
  };
  const convertAt = (i: number, type: BlockType, level?: 2 | 3) => {
    const b = p.blocks[i], c = b.content;
    // Lists keep all their rows as text; a leading "/" is what opened the menu.
    const text = (c.items ?? c.listItems)?.map(x => x.text).filter(Boolean).join('\n') ?? [c.heading, c.text].filter(Boolean).join('\n').replace(/^\//, '');
    const rows = text.split('\n').filter(Boolean);
    let content = blockContent(type, type === 'heading' ? rows.join(' ') : text, level);
    if (rows.length > 1 && type === 'checklist') content = { items: rows.map((r, j) => ({ id: nanoid(), text: r, checked: c.items?.[j]?.checked ?? false })) };
    if (rows.length > 1 && (type === 'bulleted_list' || type === 'numbered_list')) content = { listItems: rows.map(r => ({ id: nanoid(), text: r })) };
    p.onChange(updateAt(i, { ...b, type, content }));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = p.blocks.map(b => b.id);
    p.onChange(arrayMove(p.blocks, ids.indexOf(active.id as string), ids.indexOf(over.id as string)));
  };
  const pickSlash = (o: BlockOption) => {
    const i = slash!.index;
    setSlash(null);
    if (isPicked(o.type)) {
      const next = updateAt(i, { ...p.blocks[i], content: { ...p.blocks[i].content, text: '' } });
      p.onChange(next); p.onPick(o.type, i, next); return;
    }
    convertAt(i, o.type, o.level);
    setPending(p.blocks[i].id);
  };

  return (
    <div className="nb-blocks">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={p.blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
          {p.blocks.map((b, i) => (
            <BlockRow key={`${b.id}-${b.type}`} block={b} trades={p.trades} calm={p.calm}
              onChange={block => p.onChange(updateAt(i, block))}
              onEnterAfter={() => insertAt(i + 1, newBlock('paragraph', { text: '' }))}
              onDelete={() => removeAt(i)} onSlash={at => setSlash({ index: i, at })}
              onDuplicate={() => insertAt(i + 1, { ...b, id: nanoid() }, false)}
              onConvert={(type, level) => convertAt(i, type, level)}
              onOpenTrade={p.onOpenTrade} onOpenImage={p.onOpenImage} onOpenGoal={p.onOpenGoal}
              registerFocus={fn => { focusMap.current[b.id] = fn; }} />
          ))}
        </SortableContext>
      </DndContext>
      {slash && (
        <Menu at={slash.at} label={t('nb.insert')} onClose={() => setSlash(null)}>
          {BLOCK_OPTIONS.map(o => <MenuItem key={o.key} icon={<o.Icon size={17} strokeWidth={1.7} />} onClick={() => pickSlash(o)}>{t(`nb.b.${o.key}`)}</MenuItem>)}
        </Menu>
      )}
    </div>
  );
}
