import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, sessionLabel, templateLabel } from '../../i18n/labels';
import { useDailyFlowStore, localDateKey } from '../../store/dailyFlowStore';
import { useDayPanel } from '../../store/dayPanelStore';
import { usePrivacy } from '../../store/privacyStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useTradeStore, useUserTrades, type Trade } from '../../store/tradeStore';
import { toggleRule, togglePlanItem, useFlowDraft } from '../../pages/DailyFlow/drafts';
import { fmtExact, fmtMoney } from '../../pages/Dashboard/format';
import { MARKETS, marketState } from '../../utils/markets';
import { TradeDetailModal } from '../Modals/TradeDetailModal';
import { Bar, Btn, Check } from '../noche/ui';
import { TradeLine } from '../noche/trade';
import { Icon } from '../noche/icons';
import './day-panel.css';

const LEAVE_MS = 340;

/** The day beside the work: sessions, plan, result and latest trades. */
export function DayPanel() {
  const { t } = useTranslation();
  const open = useDayPanel(s => s.open);
  const close = useDayPanel(s => s.close);
  const [here, setHere] = useState(open);
  // Already open when the app loads: it is simply there, without coming in.
  const [still, setStill] = useState(open);
  const [detail, setDetail] = useState<string | null>(null);
  const trade = useTradeStore(s => (detail ? s.trades.find(x => x.id === detail) ?? null : null));
  if (open && !here) setHere(true);
  if (!open && still) setStill(false);
  useEffect(() => {
    if (open) return;
    const id = setTimeout(() => setHere(false), LEAVE_MS);
    return () => clearTimeout(id);
  }, [open]);
  const box = useRef<HTMLElement>(null);
  return (
    <>
      {(open || here) && (
        <aside ref={box} className="dp" data-open={open || undefined} data-still={still || undefined} aria-label={t('dp.title')} inert={!open}
          onKeyDown={e => { if (e.key === 'Escape' && !e.defaultPrevented && box.current?.contains(e.target as Node)) close(); }}>
          <div className="dp-head"><h2 className="n-card-title">{t('dp.title')}</h2><Btn variant="ghost" icon aria-label={t('dp.close')} onClick={close}><Icon name="close" /></Btn></div>
          <Day live={open} onTrade={x => setDetail(x.id)} />
        </aside>
      )}
      <TradeDetailModal trade={trade} onClose={() => setDetail(null)} />
    </>
  );
}

function Day({ live, onTrade }: { live: boolean; onTrade: (t: Trade) => void }) {
  const [today, setToday] = useState(localDateKey);
  return (
    <div className="dp-body">
      <Sessions live={live} onDay={setToday} />
      <Plan key={today} date={today} />
      <Today date={today} onTrade={onTrade} />
    </div>
  );
}

function Part({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <section className="dp-part"><div className="n-sp"><h3>{title}</h3>{aside}</div>{children}</section>;
}

/* ── Sessions ── */
const pad = (n: number) => String(n).padStart(2, '0');
const states = () => { const now = Date.now(); return MARKETS.map(m => marketState(m, now)); };

function Sessions({ live, onDay }: { live: boolean; onDay: (key: string) => void }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(states);
  const texts = useRef<(HTMLElement | null)[]>([]);
  const dayWord = t('dp.d');
  // The second hand writes its own text; React only hears when a market opens or closes.
  useEffect(() => {
    if (!live) return;
    let id = 0, cur: ReturnType<typeof states> | null = null;
    const tick = () => {
      const at = Date.now();
      if (!cur || cur.some(s => at >= s.until)) { cur = states(); setNow(cur); }
      cur.forEach((s, i) => {
        const left = Math.max(0, Math.ceil((s.until - at) / 1000)), d = Math.floor(left / 86400);
        const text = `${d ? `${d} ${dayWord} ` : ''}${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
        const el = texts.current[i];
        if (el && el.textContent !== text) el.textContent = text;
      });
      onDay(localDateKey());
      id = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    const run = () => { clearTimeout(id); if (!document.hidden) tick(); };
    run();
    document.addEventListener('visibilitychange', run);
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', run); };
  }, [live, dayWord, onDay]);
  return (
    <Part title={t('dp.sessions')}>
      <ul className="dp-mk">
        {MARKETS.map((m, i) => (
          <li key={m.id} data-open={now[i].open || undefined}>
            <i aria-hidden="true" /><b>{sessionLabel(t, m.id)}</b><span className="n-mut-card n-small">{t(now[i].open ? 'dp.open' : 'dp.closed')}</span>
            <span className="dp-left"><span className="n-mut-card n-small">{t(now[i].open ? 'dp.closes' : 'dp.opens')}</span> <span role="timer" aria-live="off" ref={el => { texts.current[i] = el; }} /></span>
          </li>
        ))}
      </ul>
      <p className="n-mut-card dp-note">{t('dp.holidays')}</p>
    </Part>
  );
}

/* ── Plan ── */
function Plan({ date }: { date: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [draft] = useFlowDraft(date);
  const saved = useDailyFlowStore(s => s.days[date]?.discipline?.tasks);
  const template = useDailyFlowStore(s => s.defaultDisciplineTasks);
  const rules = saved ?? template.map(x => ({ ...x, done: false }));
  const list = (title: string, items: { id: string; label: string; on: boolean }[], toggle: (date: string, id: string) => void) => items.length > 0 && (
    <div className="dp-list">
      <div className="n-sp"><h4>{title}</h4><span className="n-mut-card n-small">{items.filter(x => x.on).length}/{items.length}</span></div>
      {items.map(x => <button key={x.id} type="button" className="dp-check" aria-pressed={x.on} onClick={() => toggle(date, x.id)}><Check on={x.on} /><span>{templateLabel(t, x.label)}</span></button>)}
    </div>
  );
  const notes = draft.notes.trim();
  return (
    <Part title={t('dp.plan')} aside={<button type="button" className="n-link n-small" onClick={() => navigate('/daily-flow')}>Daily Flow</button>}>
      <p className={notes ? 'dp-notes' : 'n-mut-card n-small dp-notes'}>{notes || t('dp.noNotes')}</p>
      {list(t('flow.pre.checklist'), draft.items.map(x => ({ id: x.id, label: x.label, on: x.checked })), togglePlanItem)}
      {list(t('flow.rules.title'), rules.map(x => ({ id: x.id, label: x.label, on: x.done })), toggleRule)}
      {!draft.items.length && !rules.length && <p className="n-mut-card n-small">{t('dp.noPlan')}</p>}
    </Part>
  );
}

/* ── Result and latest trades ── */
function Today({ date, onTrade }: { date: string; onTrade: (t: Trade) => void }) {
  const { t } = useTranslation();
  usePrivacy(s => s.hidden);
  const trades = useUserTrades();
  const sym = useSettingsStore(s => s.currencySymbol);
  const limit = Math.abs(useSettingsStore(s => s.dailyLossLimit) || 0);
  const today = useMemo(() => trades.filter(x => x.date === date), [trades, date]);
  const last = useMemo(() => [...trades].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [trades]);
  const pnl = today.reduce((s, x) => s + x.pnl, 0), room = limit + pnl, over = limit > 0 && room <= 0;
  return (
    <>
      <Part title={t('dp.today')} aside={<span className="n-mut-card n-small">{t('dp.n', { count: today.length })}</span>}>
        <p className={`n-big dp-pnl ${pnl > 0 ? 'n-pos' : pnl < 0 ? 'n-neg' : ''}`}>{pnl === 0 ? fmtMoney(0, sym).replace('+', '') : fmtMoney(pnl, sym)}</p>
        {limit > 0 ? (
          <>
            <Bar pct={Math.min(100, Math.max(0, -pnl / limit * 100))} negative label={t('dp.used')} />
            {over
              ? <p className="dp-over" role="status">{t('dp.over', { v: fmtExact(limit, sym).replace(/\.00$/, '') })}</p>
              : <p className="n-sp n-small dp-room"><span className="n-mut-card">{t('dp.room')}</span><b>{fmtExact(room, sym).replace(/\.00$/, '')}</b></p>}
          </>
        ) : <p className="n-mut-card n-small">{t('dp.noLimit')}</p>}
      </Part>
      <Part title={t('dp.last')}>
        {last.length ? <div className="dp-trades">{last.map(x => <TradeLine key={x.id} trade={x} symbol={sym} when={x.date === date ? x.time : dayMonth(x.date)} onOpen={() => onTrade(x)} />)}</div>
          : <p className="n-mut-card n-small">{t('dp.none')}</p>}
      </Part>
    </>
  );
}
