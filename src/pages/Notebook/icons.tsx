import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { Input } from '../../components/noche/ui';
import {
  BookOpen, BookMarked, Book, FileText, Notebook, StickyNote,
  Brain, Target, TrendingUp, TrendingDown, LineChart, BarChart3,
  Activity, Zap, Flame, Star, Award, Trophy,
  Calendar, CalendarDays, Clock, Timer,
  AlertTriangle, AlertCircle, Info, HelpCircle,
  CheckSquare, ListChecks, ClipboardList,
  Lightbulb, Sparkles, Compass, Map, Flag,
  Folder, FolderOpen, Archive, Bookmark,
  Coffee, Sunrise, Sunset, Moon,
  type LucideIcon,
} from 'lucide-react';

/** Curated lucide set for collections (order shown in the picker grid). */
export const NB_ICON_SET: Record<string, LucideIcon> = {
  BookOpen, BookMarked, Book, FileText, Notebook, StickyNote,
  Brain, Target, TrendingUp, TrendingDown, LineChart, BarChart3,
  Activity, Zap, Flame, Star, Award, Trophy,
  Calendar, CalendarDays, Clock, Timer,
  AlertTriangle, AlertCircle, Info, HelpCircle,
  CheckSquare, ListChecks, ClipboardList,
  Lightbulb, Sparkles, Compass, Map, Flag,
  Folder, FolderOpen, Archive, Bookmark,
  Coffee, Sunrise, Sunset, Moon,
};

/** Best-effort emoji → lucide-name mapping for migrating legacy collections. */
const EMOJI_TO_NAME: Record<string, string> = {
  '📓': 'BookOpen', '📖': 'BookMarked', '📕': 'Book', '📗': 'Book', '📘': 'Book',
  '🧠': 'Brain', '🎯': 'Target', '📈': 'TrendingUp', '📉': 'TrendingDown',
  '📊': 'BarChart3', '⚡': 'Zap', '🔥': 'Flame', '⭐': 'Star', '🌟': 'Star',
  '🏆': 'Trophy', '🥇': 'Award', '📅': 'CalendarDays', '📆': 'Calendar',
  '⏰': 'Clock', '⏱️': 'Timer', '⚠️': 'AlertTriangle', 'ℹ️': 'Info',
  '✅': 'CheckSquare', '📋': 'ClipboardList', '💡': 'Lightbulb', '✨': 'Sparkles',
  '🧭': 'Compass', '🗺️': 'Map', '🚩': 'Flag', '🗂️': 'Folder', '🗂': 'Folder',
  '📁': 'Folder', '📂': 'FolderOpen', '🗄️': 'Archive', '🔖': 'Bookmark',
  '☕': 'Coffee', '🌅': 'Sunrise', '🌇': 'Sunset', '🌙': 'Moon', '📎': 'FileText',
  '📌': 'Bookmark', '📝': 'StickyNote',
};

/** Convert any stored icon value to a lucide icon name (used by store migration). */
export function toIconName(raw: string | undefined): string {
  if (!raw) return 'Folder';
  if (NB_ICON_SET[raw]) return raw;
  return EMOJI_TO_NAME[raw] ?? 'Folder';
}

/** Renders a collection icon: a lucide glyph when known, else the raw emoji. */
export function NotebookIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Cmp = NB_ICON_SET[name];
  if (Cmp) return <Cmp size={size} strokeWidth={1.7} aria-hidden="true" />;
  // Legacy emoji fallback (never breaks on old data).
  return <span aria-hidden="true" style={{ fontSize: size, lineHeight: 1 }}>{name}</span>;
}

/** Grid to pick a collection icon (goes inside a Menu). */
export function IconPicker({ onSelect, current }: { onSelect: (name: string) => void; current?: string }) {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const names = Object.keys(NB_ICON_SET).filter(n => n.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Input data-autofocus aria-label={t('nb.findIcon')} placeholder={t('nb.findIcon')} value={q} onChange={e => setQ(e.target.value)} />
      <div className="nb-icons">
        {names.map(n => <button key={n} type="button" title={n} aria-label={n} aria-pressed={n === current} onClick={() => onSelect(n)}><NotebookIcon name={n} /></button>)}
      </div>
      {names.length === 0 && <p className="n-pop__label">{t('nb.nothing')}</p>}
    </>
  );
}
