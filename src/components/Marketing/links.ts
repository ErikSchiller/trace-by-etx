import {
  Camera, CandlestickChart, ChartColumn, CircleHelp, Gauge, ListChecks, Mail, MessagesSquare, Mountain, Music2, NotebookPen, Rewind, SquarePlay,
  type LucideIcon,
} from 'lucide-react';
import { SOCIAL, SUPPORT_EMAIL } from '../../config/social';

export interface MenuItem { id: string; icon: LucideIcon; to?: string; href?: string }

/** Header menus. Texts: mk.nav.i.<id>. */
export const PRODUCT: MenuItem[] = [
  { id: 'diary', icon: CandlestickChart, to: '/funciones#diario' },
  { id: 'stats', icon: ChartColumn, to: '/#reportes' },
  { id: 'score', icon: Gauge, to: '/funciones#score' },
  { id: 'flow', icon: ListChecks, to: '/#flow' },
  { id: 'prop', icon: Mountain, to: '/#subida' },
  { id: 'notebook', icon: NotebookPen, to: '/funciones#notebook' },
  { id: 'replay', icon: Rewind, to: '/funciones#replay' },
];
export const RESOURCES: MenuItem[] = [
  { id: 'faq', icon: CircleHelp, to: '/faq' },
  ...(SUPPORT_EMAIL ? [{ id: 'support', icon: Mail, href: `mailto:${SUPPORT_EMAIL}` }] : []),
  { id: 'tiktok', icon: Music2, href: SOCIAL.tiktok },
  { id: 'instagram', icon: Camera, href: SOCIAL.instagram },
  { id: 'youtube', icon: SquarePlay, href: SOCIAL.youtube },
  { id: 'discord', icon: MessagesSquare, href: SOCIAL.discord },
];

/** Sections the old landing had: links already shared keep leading somewhere. */
export const OLD_SECTIONS: Record<string, string> = {
  '#diario': '/funciones#diario', '#analisis': '/#reportes', '#score': '/funciones#score',
  '#progress': '/funciones#progress', '#notebook': '/funciones#notebook', '#replay': '/funciones#replay',
};
