import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogoMark } from '../UI/LogoMark';
import { Icon, type IconName } from './icons';
import { DOCK, MORE, routeFor, type DockId } from '../../layouts/sections';
import { useTranslation } from '../../i18n/i18n';
import i18n from '../../i18n/i18n';
import { useSettingsStore } from '../../store/settingsStore';
import { usePrivacy } from '../../store/privacyStore';
import { useDayPanel } from '../../store/dayPanelStore';
import { openLooks } from '../../looks/lookStore';
import { SOCIAL, SUPPORT_EMAIL } from '../../config/social';

const DOCK_ICON: Record<DockId, IconName> = { dash: 'dash', flow: 'flow', day: 'day', prop: 'prop', rep: 'rep', note: 'note', more: 'more' };
const MORE_ICON: Record<string, IconName> = { '/replay': 'replay', '/gallery': 'cards', '/brokers': 'brokers', '/settings': 'settings' };

/** Last route visited inside each grouped dock item (Diario, Reportes). */
const lastInGroup: Partial<Record<DockId, string>> = {};

function useOutside(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [ref, open, close]);
}

export interface TopBarProps {
  userName: string;
  userEmail?: string;
  avatar?: string;
  initials: string;
  planLabel: string;
  isPro: boolean;
  isFree: boolean;
  syncText: string;
  filterCount: number;
  dateLabel: string | null;
  onAddTrade: () => void;
  onQuickLog: () => void;
  onSearch: () => void;
  onFilters: () => void;
  onDates: () => void;
  onUpgrade: () => void;
  onLogout: () => void;
  onTraceIA: () => void;
}

export function TopBar(p: TopBarProps) {
  const { t } = useTranslation();
  const { hidden, toggle } = usePrivacy();
  const dayOpen = useDayPanel(s => s.open);
  const eye = t(hidden ? 'privacy.show' : 'privacy.hide');
  return (
    <header className="n-top">
      <div className="n-top__left">
        <Link to="/dashboard" aria-label="TRACE — Dashboard" style={{ display: 'inline-flex', textDecoration: 'none' }}>
          <LogoMark size="md" showByEtx={false} color="var(--logo)" chevronColor="var(--logo-mark)" />
        </Link>
      </div>

      <Dock {...p} />

      <div className="n-top__right">
        <div className="n-top__desk" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="n-btn n-btn--glass n-btn--icon n-tip" data-tip={t('topbar.searchTitle')} aria-label={t('topbar.searchAria')} onClick={p.onSearch}>
            <Icon name="search" />
          </button>
          <button type="button" className="n-btn n-btn--glass n-top__pillbtn n-tip" data-tip={t('topbar.filters')} data-idle={!p.filterCount || undefined} onClick={p.onFilters} aria-label={t('topbar.filters')}>
            <Icon name="filter" /><span className="n-top__lbl">{t('topbar.filters')}</span>
            {p.filterCount > 0 && <span className="n-badge">{p.filterCount}</span>}
          </button>
          <button type="button" className="n-btn n-btn--glass n-top__pillbtn n-tip" data-tip={t('topbar.dates')} data-idle={!p.dateLabel || undefined} onClick={p.onDates} aria-label={p.dateLabel ? `${t('topbar.dates')}: ${p.dateLabel}` : t('topbar.dates')}>
            <Icon name="dates" /><span className="n-top__lbl">{p.dateLabel ?? t('topbar.dates')}</span>
            {p.dateLabel && <span className="n-top__dot" aria-hidden="true" />}
          </button>
          <UserMenu {...p} />
        </div>
        <button type="button" className="n-btn n-btn--glass n-btn--icon n-tip n-eye" data-tip={`${eye} (P)`} aria-label={eye} aria-pressed={hidden} onClick={toggle}>
          <Icon name={hidden ? 'eyeOff' : 'eye'} />
        </button>
        <button type="button" className="n-btn n-btn--glass n-btn--icon n-tip" data-tip={t('look.title')} aria-label={t('look.title')} onClick={openLooks}>
          <Icon name="look" />
        </button>
        <button type="button" className="n-btn n-btn--glass n-btn--icon n-tip n-top__day" data-tip={t('dp.toggle')} aria-label={t('dp.toggle')} aria-pressed={dayOpen} onClick={() => useDayPanel.getState().toggle()}>
          <Icon name="panel" />
        </button>
        <div className="n-split">
          <button type="button" className="n-btn" onClick={p.onAddTrade} aria-label={t('addTrade')}>
            <Icon name="plus" /><span>{t('shell.trade')}</span>
          </button>
          <button type="button" className="n-btn n-btn--icon n-tip" data-tip={t('ql.open')} aria-label={t('ql.open')} onClick={p.onQuickLog}><Icon name="chevron" size={16} /></button>
        </div>
      </div>
    </header>
  );
}

/* ── Dock ── */

function Dock(p: TopBarProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const meta = routeFor(pathname);
  const active: DockId | undefined = meta?.dock;
  if (active && meta) lastInGroup[active] = meta.path;
  useSettingsStore(s => s.language);

  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLElement>(null);
  const placed = useRef(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const place = useCallback(() => {
    const n = nav.current, el = pill.current;
    if (!n || !el) return;
    const b = n.querySelector<HTMLElement>('[data-active="true"]');
    if (!b) { el.style.opacity = '0'; return; }
    el.style.opacity = '1';
    if (!placed.current) el.dataset.instant = 'true';
    el.style.width = `${b.offsetWidth}px`;
    el.style.height = `${b.offsetHeight}px`;
    // The "more" button sits in its own positioned wrapper: add up to the dock.
    let x = b.offsetLeft, y = b.offsetTop;
    for (let o = b.offsetParent; o instanceof HTMLElement && o !== n; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; }
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (!placed.current) { void el.offsetWidth; delete el.dataset.instant; placed.current = true; }
  }, []);

  useLayoutEffect(place, [place, active, moreOpen, i18n.language]);
  useEffect(() => {
    const n = nav.current;
    if (!n) return;
    const ro = new ResizeObserver(() => place());
    ro.observe(n);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [place]);

  const moreRef = useRef<HTMLDivElement>(null);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  useOutside(moreRef, moreOpen, closeMore);

  return (
    <nav ref={nav} className="n-dock" aria-label={t('shell.sections')}>
      <i ref={pill} className="n-dock__pill" aria-hidden="true" />
      {DOCK.map(d => {
        const isActive = active === d.id;
        const label = t(d.labelKey);
        const to = d.group ? (lastInGroup[d.id] ?? d.to) : d.to;
        return (
          <Link
            key={d.id}
            to={to}
            className="n-dock__item n-tip"
            data-active={isActive ? 'true' : undefined}
            data-tip={label}
            aria-label={label}
            aria-current={isActive ? (meta?.path === pathname ? 'page' : 'true') : undefined}
          >
            <Icon name={DOCK_ICON[d.id]} />
            <span className="n-dock__label">{label}</span>
          </Link>
        );
      })}
      <div ref={moreRef} style={{ position: 'relative', display: 'flex' }} className="n-dock__morewrap">
        <button
          type="button"
          className="n-dock__item n-tip"
          data-active={active === 'more' ? 'true' : undefined}
          data-tip={t('shell.more')}
          aria-label={t('shell.more')}
          aria-haspopup="menu"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(o => !o)}
        >
          <Icon name="more" />
          <span className="n-dock__label">{active === 'more' && meta ? t(meta.titleKey) : t('shell.more')}</span>
        </button>
        {moreOpen && <MoreMenu {...p} close={closeMore} pathname={pathname} />}
      </div>
    </nav>
  );
}

function MoreMenu(p: TopBarProps & { close: () => void; pathname: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const go = (to: string) => { p.close(); navigate(to); };
  const act = (fn: () => void) => () => { p.close(); fn(); };
  return (
    <div className="n-pop n-more" role="menu" aria-label={t('shell.more')}>
      {MORE.map(m => (
        <button key={m.to} type="button" role="menuitem" className="n-pop__item" aria-current={p.pathname === m.to ? 'page' : undefined} onClick={() => go(m.to)}>
          <Icon name={MORE_ICON[m.to]} />{t(m.labelKey)}
        </button>
      ))}
      <button type="button" role="menuitem" className="n-pop__item n-pop__item--ai" onClick={act(p.onTraceIA)}>
        <Icon name="ai" />TRACE IA
      </button>
      {/* On phones the top bar has no room: global controls live here too. */}
      <div className="n-top__phone">
        <div className="n-pop__sep" />
        <button type="button" role="menuitem" className="n-pop__item" onClick={act(() => useDayPanel.getState().toggle())}><Icon name="panel" />{t('dp.title')}</button>
        <button type="button" role="menuitem" className="n-pop__item" onClick={act(p.onSearch)}><Icon name="search" />{t('topbar.searchAria')}</button>
        <button type="button" role="menuitem" className="n-pop__item" onClick={act(p.onFilters)}>
          <Icon name="filter" />{t('topbar.filters')}{p.filterCount > 0 && <span className="n-badge" style={{ marginLeft: 'auto' }}>{p.filterCount}</span>}
        </button>
        <button type="button" role="menuitem" className="n-pop__item" onClick={act(p.onDates)}>
          <Icon name="dates" />{t('topbar.dates')}{p.dateLabel && <span className="n-mut-card" style={{ marginLeft: 'auto', fontSize: 13 }}>{p.dateLabel}</span>}
        </button>
        <div className="n-pop__sep" />
        <UserMenuItems {...p} close={p.close} />
        <div className="n-pop__sep" />
        {SUPPORT_EMAIL && <a role="menuitem" className="n-pop__item" style={{ textDecoration: 'none' }} href={`mailto:${SUPPORT_EMAIL}`}><Icon name="chat" />{t('shell.help.contact')}</a>}
        <button type="button" role="menuitem" className="n-pop__item" onClick={() => go('/funciones')}><Icon name="spark" />{t('shell.help.guide')}</button>
      </div>
    </div>
  );
}

/* ── User menu ── */

function Avatar({ avatar, initials, size }: { avatar?: string; initials: string; size: number }) {
  if (avatar) return <img src={avatar} alt="" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />;
  return (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', background: 'color-mix(in srgb, var(--blue) 22%, transparent)', color: 'var(--ink)', display: 'grid', placeItems: 'center', fontSize: Math.max(12, size * 0.4), fontWeight: 600, flex: 'none' }}>
      {initials}
    </span>
  );
}

function UserMenu(p: TopBarProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOutside(ref, open, close);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className="n-btn n-btn--glass n-btn--icon"
        aria-label={t('shell.account', { name: p.userName })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <Avatar avatar={p.avatar} initials={p.initials} size={30} />
      </button>
      {open && (
        <div className="n-pop" role="menu" aria-label={t('shell.account', { name: p.userName })} style={{ right: 0, top: 'calc(100% + 10px)', minWidth: 280 }}>
          <UserMenuItems {...p} close={close} />
        </div>
      )}
    </div>
  );
}

function Item({ icon, children, onClick, danger }: { icon: IconName; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" className={`n-pop__item${danger ? ' n-pop__item--danger' : ''}`} onClick={onClick}>
      <Icon name={icon} />{children}
    </button>
  );
}

function UserMenuItems(p: TopBarProps & { close: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useSettingsStore(s => s.language);
  const updateSettings = useSettingsStore(s => s.updateSettings);
  const go = (to: string) => { p.close(); navigate(to); };
  const setLang = (l: 'es' | 'en') => { updateSettings({ language: l }); void i18n.changeLanguage(l); };
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px 10px' }}>
        <Avatar avatar={p.avatar} initials={p.initials} size={38} />
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <b style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.userName}</b>
            <span className="n-tag">{p.isPro ? t('plan.proBadge') : t('plan.freeShort')}</span>
          </div>
          {p.userEmail && <div className="n-mut-card" style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.userEmail}</div>}
          <div className="n-mut-card" style={{ fontSize: 12 }}>{p.planLabel} · {p.syncText}</div>
        </div>
      </div>
      <div className="n-pop__sep" />
      <Item icon="user" onClick={() => go('/settings?s=profile')}>{t('userMenu.profile')}</Item>
      <Item icon="spark" onClick={() => go('/settings?s=appearance')}>{t('userMenu.appearance')}</Item>
      <Item icon="cards" onClick={() => go('/settings?s=plan')}>{t('userMenu.plan')}</Item>
      <Item icon="rep" onClick={() => go('/settings?s=data')}>{t('userMenu.data')}</Item>
      <Item icon="settings" onClick={() => go('/settings')}>{t('userMenu.settings')}</Item>
      <div className="n-sp" style={{ padding: '6px 12px', minHeight: 44 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name="globe" />{t('shell.language')}</span>
        <div role="group" aria-label={t('shell.language')} className="n-seg n-seg--inner">
          {(['es', 'en'] as const).map(l => (
            <button key={l} type="button" className="n-seg__btn" style={{ height: 30, padding: '0 12px' }} aria-pressed={language === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <div className="n-pop__sep" />
      {p.isFree && (
        <>
          <button type="button" role="menuitem" className="n-pop__item" onClick={() => { p.close(); p.onUpgrade(); }} style={{ alignItems: 'flex-start', paddingTop: 10, paddingBottom: 10 }}>
            <Icon name="spark" />
            <span><b style={{ fontWeight: 600, color: 'var(--blue-text)' }}>{t('userMenu.upgrade')}</b><br /><span className="n-mut-card" style={{ fontSize: 13 }}>{t('upgrade.sub')}</span></span>
          </button>
          <Item icon="cards" onClick={() => go('/precios')}>{t('upgrade.seePlans')}</Item>
          <div className="n-pop__sep" />
        </>
      )}
      <Item icon="help" onClick={() => go('/faq')}>{t('userMenu.help')}</Item>
      <Item icon="chat" onClick={() => { p.close(); window.open(SOCIAL.discord, '_blank', 'noopener'); }}>{t('userMenu.discord')}</Item>
      <Item icon="spark" onClick={() => go('/changelog')}>{t('chrome.version')}</Item>
      <div className="n-pop__sep" />
      <Item icon="logout" danger onClick={() => { p.close(); p.onLogout(); }}>{t('userMenu.logout')}</Item>
    </>
  );
}
