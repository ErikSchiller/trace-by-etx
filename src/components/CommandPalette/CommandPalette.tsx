import { useEffect, useMemo, useState, type KeyboardEvent as ReactKey } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth } from '../../i18n/labels';
import { strategyPath, useStrategies } from '../../hooks/useStrategies';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { useUserNotes } from '../../store/notebookStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { goToNote } from '../../utils/noteIntent';
import { modKey } from '../../utils/platform';
import { fmtMoney } from '../../pages/Dashboard/format';
import { sizeK } from '../../pages/PropFirms/shared';
import { useDayPanel } from '../../store/dayPanelStore';
import { usePrivacy } from '../../store/privacyStore';
import { TradeDetailModal } from '../Modals/TradeDetailModal';
import { openLooks } from '../../looks/lookStore';
import { openWeeklyRecap } from '../WeeklyRecap/RecapPrompt';
import { Modal } from '../noche/ui';
import { Icon, type IconName } from '../noche/icons';
import './palette.css';

const RECENT_KEY = 'cmd_palette_recent';
const ACCENTS = ['#4f8fff', '#7861ff', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444'];

interface CmdItem {
  id: string;
  icon: IconName;
  label: string;
  subtitle?: string;
  shortcut?: string;
  keywords?: string;
  tone?: 'win' | 'loss';
  run: () => void;
  recordable?: boolean; // stored in recents
}
interface Group { id: string; items: CmdItem[] }

/** Best fuzzy score of query against text, or null when there is no match. */
function fuzzy(q: string, text: string): number | null {
  if (!q) return 0;
  const s = text.toLowerCase(), query = q.toLowerCase();
  const idx = s.indexOf(query);
  if (idx >= 0) return 1000 - idx;
  let ti = 0, score = 0, last = -1;
  for (const ch of query) {
    const found = s.indexOf(ch, ti);
    if (found < 0) return null;
    score += found === last + 1 ? 5 : 1;
    last = found; ti = found + 1;
  }
  return score;
}
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').trim();

function loadRecent(): string[] { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } }
function pushRecent(id: string) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...loadRecent().filter(x => x !== id)].slice(0, 5))); } catch { /* ignore */ }
}

export function CommandPalette() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Trade | null>(null);

  // Global open triggers: Cmd/Ctrl+K, "/", and a window event (topbar button).
  useEffect(() => {
    const isTyping = (el: EventTarget | null) => { const n = el as HTMLElement | null; return !!n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.isContentEditable); };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o); return; }
      if (e.key === '/' && !isTyping(e.target)) { e.preventDefault(); setOpen(true); }
    };
    const onEvent = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('trace:open-command-palette', onEvent);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('trace:open-command-palette', onEvent); };
  }, []);

  return (
    <>
      <Modal open={open} onClose={() => setOpen(false)} label={t('cp.label')} width={640} className="cmd"><Body close={() => setOpen(false)} onTrade={setDetail} /></Modal>
      <TradeDetailModal trade={detail} onClose={() => setDetail(null)} />
    </>
  );
}

/** Mounted with the dialog, so every opening starts clean. */
function Body({ close, onTrade }: { close: () => void; onTrade: (t: Trade) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const trades = useUserTrades();
  const notes = useUserNotes();
  const accounts = useUserAccounts();
  const strategies = useStrategies();
  const { compactMode, soundsEnabled, accentColor, currencySymbol: sym, updateSettings } = useSettingsStore();
  const hidden = usePrivacy(s => s.hidden);
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState(0);
  const [colors, setColors] = useState(false);

  const groups = useMemo<Group[]>(() => {
    const go = (path: string) => () => { close(); navigate(path); };
    const then = (fn: () => void, ms = 60) => () => { close(); setTimeout(fn, ms); };
    const emit = (name: string, detail?: unknown) => () => window.dispatchEvent(new CustomEvent(name, { detail }));
    const a = (id: string, icon: IconName, key: string, keywords: string, run: () => void, shortcut?: string): CmdItem => ({ id, icon, label: t(`cp.a.${key}`), keywords, run, recordable: true, shortcut: shortcut && `${modKey} ${shortcut}` });
    const actions: CmdItem[] = [
      a('act-add-trade', 'plus', 'add', 'nueva trade operacion registrar new', then(emit('trace:open-add-trade')), 'N'),
      { ...a('act-quick-log', 'plus', 'quick', 'rapido quick log registrar trade operacion', then(emit('trace:open-quick-log'))), shortcut: 'Q' },
      { ...a('act-day-panel', 'panel', 'panel', 'panel dia sesiones plan sidebar day sessions', then(() => useDayPanel.getState().toggle())), shortcut: 'D' },
      a('act-new-note', 'note', 'note', 'notebook nota crear new', then(() => goToNote(navigate, { type: 'new' }), 200)),
      a('act-payout', 'money', 'payout', 'prop firm cobro payout', go('/prop-firms')),
      a('act-recap', 'calendar', 'recap', 'resumen semana recap week', then(openWeeklyRecap)),
      a('nav-dashboard', 'dash', 'dash', 'inicio home', go('/dashboard'), '1'),
      a('nav-journal', 'day', 'journal', 'diario journal daily', go('/journal'), '2'),
      a('nav-trades', 'day', 'trades', 'trades operaciones lista', go('/trades'), '3'),
      a('nav-notebook', 'note', 'book', 'notas notebook', go('/notebook'), '4'),
      a('nav-strategies', 'goal', 'strat', 'estrategias setups reglas strategies rules', go('/strategies')),
      a('nav-flow', 'flow', 'flow', 'daily flow rutina premarket', go('/daily-flow')),
      a('nav-calendar', 'calendar', 'cal', 'calendario calendar eventos', go('/calendar')),
      a('nav-reports', 'rep', 'rep', 'reportes analisis', go('/reports')),
      a('nav-progress', 'trend', 'prog', 'progreso rutina rachas', go('/progress')),
      a('nav-propfirms', 'prop', 'prop', 'prop firm cuentas', go('/prop-firms')),
      a('nav-simulator', 'rep', 'sim', 'simulador montecarlo', go('/simulator')),
      a('nav-replay', 'replay', 'replay', 'replay repetir', go('/replay')),
      a('nav-gallery', 'cards', 'gal', 'galeria cards', go('/gallery')),
      a('nav-brokers', 'brokers', 'brk', 'brokers importar csv import', go('/brokers')),
      ...(trades[0] ? [a('card-last', 'cards', 'last', 'compartir card imagen pnl story share', then(emit('trace:open-pnl-card', { tradeId: trades[0].id })))] : []),
      a('card-custom', 'cards', 'card', 'compartir card imagen pnl personalizar share', then(emit('trace:open-pnl-card', {}))),
      a('nav-settings', 'settings', 'set', 'settings configuracion ajustes', go('/settings'), ','),
    ];
    const theme: CmdItem[] = [
      { id: 'privacy', icon: hidden ? 'eye' : 'eyeOff', label: t(hidden ? 'privacy.show' : 'privacy.hide'), keywords: 'ocultar mostrar dinero pnl importes privacidad ojo hide show money privacy', shortcut: 'P', run: () => { usePrivacy.getState().toggle(); close(); } },
      { id: 'theme-look', icon: 'look', label: t('look.cmd'), keywords: 'aspecto look tema theme noche niebla cristal claro light fondo', run: then(openLooks) },
      { id: 'theme-accent', icon: 'spark', label: t('cp.a.accent'), keywords: 'color tema', run: () => setColors(c => !c) },
      { id: 'theme-compact', icon: 'dash', label: t(compactMode ? 'cp.a.compactOff' : 'cp.a.compactOn'), run: () => { updateSettings({ compactMode: !compactMode }); close(); } },
      { id: 'theme-sounds', icon: 'chat', label: t(soundsEnabled ? 'cp.a.soundOff' : 'cp.a.soundOn'), run: () => { updateSettings({ soundsEnabled: !soundsEnabled }); close(); } },
    ];
    const q = query.trim();
    if (!q) {
      const byId = new Map(actions.map(i => [i.id, i]));
      const recent = loadRecent().flatMap(id => byId.get(id) ?? []);
      return [{ id: 'recent', items: recent }, { id: 'actions', items: actions }, { id: 'theme', items: theme }].filter(g => g.items.length);
    }
    const has = (text: string) => fuzzy(q, text) !== null;
    return [
      { id: 'actions', items: [...actions, ...theme].map(it => ({ it, s: fuzzy(q, `${it.label} ${it.keywords ?? ''}`) })).filter((x): x is { it: CmdItem; s: number } => x.s !== null).sort((x, y) => y.s - x.s).map(x => x.it) },
      { id: 'trades', items: trades.filter(x => has(`${x.asset} ${x.setup} ${x.quickNote ?? ''} ${x.postTradeNotes ?? ''}`)).slice(0, 6).map((x): CmdItem => ({ id: `trade-${x.id}`, icon: 'trend', tone: x.pnl >= 0 ? 'win' : 'loss', label: `${x.asset} ${x.direction === 'long' ? 'Long' : 'Short'} ${fmtMoney(x.pnl, sym)}`, subtitle: [dayMonth(x.date), x.setup].filter(Boolean).join(', '), run: () => { close(); onTrade(x); } })) },
      { id: 'strategies', items: strategies.filter(s => has(s.name)).slice(0, 6).map((s): CmdItem => ({ id: `strat-${s.key}`, icon: 'goal', label: s.name, subtitle: t('rep.nOps', { count: s.trades.length }), run: go(strategyPath(s.name)) })) },
      { id: 'notes', items: notes.filter(n => has(`${n.title} ${plain(n.content)}`)).slice(0, 6).map((n): CmdItem => ({ id: `note-${n.id}`, icon: 'note', label: n.title || t('cp.noTitle'), subtitle: plain(n.content).slice(0, 60) || undefined, run: then(() => goToNote(navigate, { type: 'open', id: n.id }), 200) })) },
      { id: 'accounts', items: accounts.filter(x => has(`${x.firm} ${Math.round(x.accountSize / 1000)}K`)).slice(0, 6).map((x): CmdItem => ({ id: `acc-${x.id}`, icon: 'prop', label: `${x.firm} ${sizeK(x.accountSize)}`, subtitle: t(`lbl.phaseType.${x.phase}`, { defaultValue: x.phase }), run: go(`/prop-firms/${x.id}`) })) },
    ].filter(g => g.items.length);
  }, [query, trades, notes, accounts, strategies, compactMode, soundsEnabled, hidden, sym, updateSettings, navigate, close, onTrade, t]);

  const flat = useMemo(() => groups.flatMap(g => g.items), [groups]);
  const run = (it: CmdItem) => { if (it.recordable) pushRecent(it.id); it.run(); };
  const move = (d: number) => setSel(s => {
    const n = flat.length ? (s + d + flat.length) % flat.length : 0;
    document.getElementById(`cmd-${n}`)?.scrollIntoView({ block: 'nearest' });
    return n;
  });
  const onKeyDown = (e: ReactKey) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (flat[sel]) run(flat[sel]); }
  };

  let i = -1;
  return (
    <>
      <div className="cmd-head">
        <Icon name="search" />
        <input className="cmd-in" data-autofocus role="combobox" aria-expanded aria-controls="cmd-list" aria-activedescendant={flat.length ? `cmd-${sel}` : undefined} aria-label={t('cp.label')} placeholder={t('cp.ph')} value={query} onChange={e => { setQuery(e.target.value); setSel(0); }} onKeyDown={onKeyDown} />
        <kbd>Esc</kbd>
      </div>
      {colors && (
        <div className="cmd-colors"><span className="n-mut-card">{t('cp.accent')}</span>
          {ACCENTS.map(hex => <button key={hex} type="button" aria-label={t('set.color', { c: hex })} aria-pressed={accentColor.toLowerCase() === hex} style={{ background: hex }} onClick={() => { updateSettings({ accentColor: hex }); close(); }} />)}
        </div>
      )}
      <div id="cmd-list" role="listbox" aria-label={t('cp.res')} className="cmd-list">
        {flat.length === 0 && <p className="n-mut-card cmd-none">{t('cp.none', { q: query })}</p>}
        {groups.map(g => (
          <div key={g.id} role="group" aria-label={t(`cp.g.${g.id}`)}>
            <p className="cmd-g">{t(`cp.g.${g.id}`)}</p>
            {g.items.map(it => {
              i += 1;
              const n = i;
              return (
                <div key={it.id} id={`cmd-${n}`} role="option" aria-selected={n === sel} onMouseMove={() => { if (n !== sel) setSel(n); }} onClick={() => run(it)}>
                  <Icon name={it.icon} className={`n-icon ${it.tone === 'loss' ? 'n-neg' : it.tone === 'win' ? 'n-pos' : ''}`} />
                  <span><b className="n-ellipsis">{it.label}</b>{it.subtitle && <small className="n-ellipsis n-mut-card">{it.subtitle}</small>}</span>
                  {it.shortcut && <kbd>{it.shortcut}</kbd>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

export default CommandPalette;
