import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { longDay, monthYear, shortDate, weekdayDay } from '../../i18n/labels';
import { useUserTrades } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useCalendarStore, type CalendarEvent } from '../../store/calendarStore';
import { localDateKey, parseDateKey } from '../../utils/dates';
import { goToNote } from '../../utils/noteIntent';
import { monthWeeks, weekKeys } from '../../utils/monthGrid';
import { Card, Segmented } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { fmtCompact, fmtMoney } from '../Dashboard/format';
import { EMPTY_DAY, KIND_ICON, useCalendarDays, type CalDay } from './items';
import { DayPanel } from './DayPanel';
import { EventModal } from './EventModal';
import '../diary.css';

type View = 'month' | 'week' | 'day';
const tone = (d?: CalDay) => (!d?.trades.length ? undefined : d.pnl > 0 ? 'win' : d.pnl < 0 ? 'loss' : 'be');

export function Calendar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const symbol = useSettingsStore(s => s.currencySymbol);
  const money = useCallback((n: number) => fmtMoney(n, symbol), [symbol]);
  const allTrades = useUserTrades();
  const deleteEvent = useCalendarStore(s => s.deleteEvent);

  const today = localDateKey();
  // The selected day drives everything: the visible month, week or day follow it.
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<View>('month');
  const [weekend, setWeekend] = useState(false);
  const [tradeId, setTradeId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<CalendarEvent | null>(null);
  const [eventModal, setEventModal] = useState<{ n: number; open: boolean; date: string; event?: CalendarEvent }>({ n: 0, open: false, date: today });
  const panel = useRef<HTMLDivElement>(null);

  const at = parseDateKey(selected);
  const year = at.getFullYear(), month = at.getMonth();
  const weeks = useMemo(() => monthWeeks(year, month), [year, month]);
  const week = weekKeys(at);
  const from = view === 'month' ? weeks[0][0].key : view === 'week' ? week[0] : selected;
  const to = view === 'month' ? weeks[weeks.length - 1][6].key : view === 'week' ? week[6] : selected;
  const days = useCalendarDays(from, to, money);
  const of = (key: string) => days.get(key) ?? EMPTY_DAY;

  const inRange = view === 'month' ? weeks.flat().filter(d => d.inMonth).map(d => d.key) : view === 'week' ? week : [selected];
  const sum = (keys: string[]) => keys.reduce((s, k) => ({ pnl: s.pnl + of(k).pnl, count: s.count + of(k).trades.length, days: s.days + (of(k).trades.length ? 1 : 0) }), { pnl: 0, count: 0, days: 0 });
  const total = sum(inRange);

  const move = (by: number) => {
    if (view === 'month') {
      const last = new Date(year, month + by + 1, 0).getDate();
      setSelected(localDateKey(new Date(year, month + by, Math.min(at.getDate(), last))));
    } else setSelected(localDateKey(new Date(year, month, at.getDate() + by * (view === 'week' ? 7 : 1))));
  };
  const pick = (key: string) => {
    setSelected(key);
    // On phones the panel sits under the grid: bring it into view.
    if (window.matchMedia('(max-width: 899px)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };
  const openNote = (id: string) => goToNote(navigate, { type: 'open', id });
  const openEvent = (event?: CalendarEvent) => setEventModal(m => ({ n: m.n + 1, open: true, date: selected, event }));

  const hasWeekend = weeks.some(w => w.slice(5).some(d => d.inMonth && days.has(d.key)));
  const cols = weekend || hasWeekend || parseDateKey(selected).getDay() % 6 === 0 ? 7 : 5;
  const names = t('dash.cal.days').split(',');
  const title = view === 'month' ? monthYear(year, month) : view === 'week' ? `${shortDate(week[0])} – ${shortDate(week[6])}` : longDay(selected);
  const what = (d: CalDay) => [d.trades.length ? `${money(d.pnl)}, ${t('dash.cal.trades', { count: d.trades.length })}` : '', ...d.items.map(i => i.title)].filter(Boolean).join(', ') || t('cal.nothing');

  const dayPanel = (
    <DayPanel date={selected} day={of(selected)} symbol={symbol} money={money} onTrade={setTradeId} onNote={openNote} onEdit={openEvent} onDelete={setToDelete}
      onNew={() => openEvent()} onJournal={() => navigate(`/journal?date=${selected}`)} />
  );

  return (
    <div className="n-grid cal-page">
      <Card span={view === 'day' ? 12 : 8} index={1} as="section" aria-label={title}>
        <div className="cal-head">
          <div>
            <h2 className="n-card-title">{title}</h2>
            <p className="n-mut n-small">
              {total.count ? <><b className={total.pnl >= 0 ? 'n-pos' : 'n-neg'}>{money(total.pnl)}</b> · {t('cal.summary', { trades: t('dash.cal.trades', { count: total.count }), days: t('cal.inDays', { count: total.days }) })}</> : t('cal.none')}
            </p>
          </div>
          <Segmented<View> inner aria-label={t('cal.view.aria')} value={view} onChange={setView} options={(['month', 'week', 'day'] as const).map(v => ({ value: v, label: t(`cal.view.${v}`) }))} />
          <div className="cal-nav">
            <button type="button" className="n-btn n-btn--ghost n-btn--icon" aria-label={t('cal.prev')} onClick={() => move(-1)}><Icon name="chevron" className="n-icon n-rot-l" /></button>
            <button type="button" className="n-btn n-btn--ghost" onClick={() => setSelected(today)}>{t('dash.cal.today')}</button>
            <button type="button" className="n-btn n-btn--ghost n-btn--icon" aria-label={t('cal.next')} onClick={() => move(1)}><Icon name="chevron" className="n-icon n-rot-r" /></button>
          </div>
        </div>

        {view === 'month' && (
          <>
            <div className="n-cal" style={{ ['--cols' as string]: cols }}>
              {names.slice(0, cols).map(n => <span key={n} className="n-cal__dow">{n}</span>)}
              <span className="n-cal__dow n-cal__wk">{t('dash.cal.week')}</span>
              {weeks.filter(w => w.slice(0, cols).some(d => d.inMonth)).map(w => {
                const s = sum(w.filter(d => d.inMonth).map(d => d.key));
                return (
                  <div key={w[0].key} style={{ display: 'contents' }}>
                    {w.slice(0, cols).map(d => {
                      if (!d.inMonth) return <span key={d.key} />;
                      const x = of(d.key);
                      return (
                        <button key={d.key} type="button" className="n-cal__day" data-tone={tone(x)} data-now={d.key === today || undefined} aria-pressed={d.key === selected}
                          aria-label={t('cal.dayAria', { day: longDay(d.key), what: what(x) })} onClick={() => pick(d.key)}>
                          <span className="n-cal__top"><span className="cal-num">{d.day}</span><Marks day={x} /></span>
                          {x.trades.length > 0 && <span className="n-cal__val"><b>{fmtCompact(x.pnl, symbol)}</b></span>}
                        </button>
                      );
                    })}
                    <div className="n-cal__wk n-cal__sum">{s.count > 0 && <><b className={s.pnl >= 0 ? undefined : 'n-neg'}>{money(s.pnl)}</b><span>{t('dash.cal.trades', { count: s.count })}</span></>}</div>
                  </div>
                );
              })}
            </div>
            {!hasWeekend && <button type="button" className="n-link cal-weekend" aria-pressed={weekend} onClick={() => setWeekend(w => !w)}>{weekend ? '−' : '+'} {t('cal.weekend')}</button>}
          </>
        )}

        {view === 'week' && (
          <div className="cal-week">
            {week.map(k => {
              const x = of(k);
              return (
                <button key={k} type="button" className="cal-week__day" data-tone={tone(x)} aria-pressed={k === selected} data-now={k === today || undefined} aria-label={t('cal.dayAria', { day: longDay(k), what: what(x) })} onClick={() => pick(k)}>
                  <span>{weekdayDay(k)}</span>
                  {x.trades.length > 0 && <span><b className={x.pnl >= 0 ? 'n-pos' : 'n-neg'}>{money(x.pnl)}</b> · {t('dash.cal.trades', { count: x.trades.length })}</span>}
                  {x.items.length > 0 && <span className="cal-week__items">{x.items.map(i => <span key={i.id}><Icon name={KIND_ICON[i.kind]} size={14} />{i.time && `${i.time} `}{i.title}</span>)}</span>}
                </button>
              );
            })}
          </div>
        )}

        {view === 'day' && <div className="cal-day">{dayPanel}</div>}
      </Card>

      {view !== 'day' && <Card span={4} index={2} as="section" className="cal-panel" aria-label={longDay(selected)}><div ref={panel}>{dayPanel}</div></Card>}

      <TradeDetailModal trade={allTrades.find(x => x.id === tradeId) ?? null} onClose={() => setTradeId(null)} />
      <EventModal key={eventModal.n} open={eventModal.open} date={eventModal.date} event={eventModal.event} onClose={() => setEventModal(m => ({ ...m, open: false }))} />
      <ConfirmDialog open={!!toDelete} title={t('cal.ev.deleteAsk')} description={toDelete?.repeat && toDelete.repeat !== 'none' ? t('cal.ev.deleteText') : undefined} confirmText={t('lbl.delete')} destructive
        onConfirm={() => { deleteEvent(toDelete!.id); setToDelete(null); }} onCancel={() => setToDelete(null)} />
    </div>
  );
}

/** Up to three icons for what the day holds besides trades. */
function Marks({ day }: { day: CalDay }) {
  const kinds = [...new Set(day.items.map(i => i.kind))];
  if (!kinds.length) return null;
  return <span className="cal-marks">{kinds.slice(0, 3).map(k => <Icon key={k} name={KIND_ICON[k]} size={13} />)}{day.items.length > 3 && <small>+{day.items.length - 3}</small>}</span>;
}

export default Calendar;
