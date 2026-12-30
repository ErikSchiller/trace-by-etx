import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { longDay, monthYear, sessionLabel, shortDate } from '../../i18n/labels';
import { useFilteredTrades, groupTradesByDate, type Trade } from '../../store/tradeStore';
import { useNotebookStore, useUserNotes } from '../../store/notebookStore';
import { useSettingsStore } from '../../store/settingsStore';
import { localDateKey, parseDateKey } from '../../utils/dates';
import { monthWeeks } from '../../utils/monthGrid';
import { LineChart } from '../../components/Charts/LineChart';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { useToast } from '../../components/UI/ToastProvider';
import { Btn, Card, EmptyState } from '../../components/noche/ui';
import { CountUp, Reveal } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { TradeLine } from '../../components/noche/trade';
import { fmtMoney, fmtMoneyRaw } from '../Dashboard/format';
import '../diary.css';

const isKey = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function Journal() {
  const { t } = useTranslation();
  const trades = useFilteredTrades();
  const notes = useUserNotes();
  const sym = useSettingsStore(s => s.currencySymbol);
  const ensureDiarioFolder = useNotebookStore(s => s.ensureDiarioFolder);
  const addNote = useNotebookStore(s => s.addNote);
  const updateNote = useNotebookStore(s => s.updateNote);
  const { push } = useToast();
  const [params] = useSearchParams();
  const focusDate = params.get('date');
  const money = (n: number) => fmtMoney(n, sym);
  const today = localDateKey();

  const grouped = useMemo(() => groupTradesByDate(trades), [trades]);
  const noteByDay = useMemo(() => new Map(notes.filter(n => n.noteDate).map(n => [n.noteDate!, n] as const).reverse()), [notes]);
  // Days with activity (trades or a day note), newest first.
  const activeDays = useMemo(() => [...new Set([...Object.keys(grouped), ...noteByDay.keys()])].sort((a, b) => b.localeCompare(a)), [grouped, noteByDay]);

  const [date, setDate] = useState<string>(isKey(focusDate) ? focusDate : activeDays[0] ?? today);
  const [month, setMonth] = useState(() => { const d = parseDateKey(date); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [calOpen, setCalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const editor = useRef<HTMLDivElement>(null);

  const dayTrades = useMemo(() => [...(grouped[date] ?? [])].sort((a, b) => a.time.localeCompare(b.time)), [grouped, date]);
  const note = noteByDay.get(date) ?? null;
  const pnl = dayTrades.reduce((s, x) => s + x.pnl, 0);
  const win = dayTrades.filter(x => x.pnl > 0).length, lose = dayTrades.filter(x => x.pnl < 0).length;
  const prevDay = activeDays.find(d => d < date);
  const nextDay = activeDays.findLast(d => d > date);

  const buildHeader = () => `<p><strong>${t('jour.head', { date: shortDate(date) })}</strong></p>`
    + `<p>${t('jour.headPnl', { v: fmtMoneyRaw(pnl, sym) })}</p><p>${t('jour.headTrades', { n: dayTrades.length, w: win, l: lose })}</p>`
    + `<p><br></p><p>${t('jour.headRefl').trim()}&nbsp;</p>`;
  const create = (content: string) => {
    const n = addNote(ensureDiarioFolder().id, t('jour.noteTitle', { date: shortDate(date) }), content, date);
    updateNote(n.id, { noteDate: date });
  };
  const startNote = () => {
    if (!note) { create(buildHeader()); push({ kind: 'success', text: t('jour.created') }); }
    setEditing(true);
  };
  const saveNote = () => {
    const content = editor.current?.innerHTML;
    if (content !== undefined && content !== note?.content) {
      if (note) updateNote(note.id, { content }); else create(content);
      push({ kind: 'success', text: t('jour.saved') });
    }
    setEditing(false);
  };
  const goTo = (d: string) => {
    if (editing) saveNote(); // leaving the day keeps what was written
    setDate(d); setCalOpen(false);
    const x = parseDateKey(d); setMonth({ y: x.getFullYear(), m: x.getMonth() });
  };

  // Follow ?date= when it changes (links from the Dashboard and Calendar).
  const lastFocus = useRef(focusDate);
  useEffect(() => {
    if (focusDate === lastFocus.current) return;
    lastFocus.current = focusDate;
    if (isKey(focusDate)) goTo(focusDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusDate]);

  // Fill the editor when it opens; typing never goes through React.
  useEffect(() => {
    if (!editing || !editor.current) return;
    editor.current.innerHTML = note?.content ?? buildHeader();
    editor.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, note?.id]);

  const vol = dayTrades.reduce((s, x) => s + x.positionSize, 0);
  const sessions = [...new Set(dayTrades.map(x => sessionLabel(t, x.session)))].join(', ');
  const shiftMonth = (by: number) => setMonth(c => { const d = new Date(c.y, c.m + by, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  return (
    <div className="jr-stack">
      <Reveal index={0} className="jr-nav">
        <Btn variant="glass" className="jr-nav__step" disabled={!prevDay} aria-label={t('jour.prevDay')} onClick={() => prevDay && goTo(prevDay)}><Icon name="chevron" className="n-icon n-rot-l" /><span className="jr-nav__lbl">{t('jour.prevDay')}</span></Btn>
        <span className="jr-nav__date n-scrim">{date === today ? `${t('jour.today')}, ` : ''}{shortDate(date)}</span>
        <Btn variant="glass" className="jr-nav__pick" aria-expanded={calOpen} aria-label={t('jour.showCal')} onClick={() => setCalOpen(o => !o)}><Icon name="calendar" />{shortDate(date)}</Btn>
        <Btn variant="glass" className="jr-nav__step" disabled={!nextDay} aria-label={t('jour.nextDay')} onClick={() => nextDay && goTo(nextDay)}><span className="jr-nav__lbl">{t('jour.nextDay')}</span><Icon name="chevron" className="n-icon n-rot-r" /></Btn>
        {date !== today && <Btn variant="glass" onClick={() => goTo(today)}>{t('jour.today')}</Btn>}
      </Reveal>

      <div className="n-grid jr-page">
        <Card span={4} index={1} as="section" className={calOpen ? 'jr-cal is-open' : 'jr-cal'} aria-label={monthYear(month.y, month.m)}>
          <div className="n-sp jr-cal__head">
            <h2 className="n-card-title">{monthYear(month.y, month.m)}</h2>
            <span>
              <Btn variant="ghost" icon aria-label={t('dash.cal.prev')} onClick={() => shiftMonth(-1)}><Icon name="chevron" className="n-icon n-rot-l" /></Btn>
              <Btn variant="ghost" icon aria-label={t('dash.cal.next')} onClick={() => shiftMonth(1)}><Icon name="chevron" className="n-icon n-rot-r" /></Btn>
            </span>
          </div>
          <div className="jr-grid">
            {t('dash.cal.days').split(',').map(d => <span key={d}>{d}</span>)}
            {monthWeeks(month.y, month.m).flat().map(d => {
              if (!d.inMonth) return <span key={d.key} />;
              const list = grouped[d.key];
              const sum = list?.reduce((s, x) => s + x.pnl, 0) ?? 0;
              return (
                <button key={d.key} type="button" data-tone={list ? (sum > 0 ? 'win' : sum < 0 ? 'loss' : 'be') : undefined} data-note={noteByDay.has(d.key) || undefined} data-now={d.key === today || undefined} aria-pressed={d.key === date}
                  aria-label={`${longDay(d.key)}${list ? `: ${money(sum)}` : ''}${noteByDay.has(d.key) ? `, ${t('jour.note')}` : ''}`} onClick={() => goTo(d.key)}>{d.day}</button>
              );
            })}
          </div>
        </Card>

        <div className="n-span-8 jr-stack">
          <Card index={2} as="section" aria-label={longDay(date)}>
            <p className="n-mut" style={{ margin: 0 }}>{longDay(date)}</p>
            {dayTrades.length ? (
              <>
                <div className="n-big cal-pnl"><CountUp value={pnl} format={money} className={pnl >= 0 ? 'n-pos' : 'n-neg'} index={2} /></div>
                <div className="n-inner jr-stats">
                  <div><span>{t('jour.result')}</span><b>{t('dash.kpi.wbl', { w: win, l: lose, be: dayTrades.length - win - lose })}</b></div>
                  <div><span>{t('jour.winRate')}</span><b>{(win / dayTrades.length * 100).toFixed(0)}%</b></div>
                  <div><span>{t('jour.volume')}</span><b>{t('jour.contracts', { n: vol })}</b></div>
                  <div><span>{t('jour.sessions')}</span><b>{sessions || '—'}</b></div>
                </div>
                <DayCurve trades={dayTrades} up={pnl >= 0} />
                <button type="button" className="n-link jr-toggle" aria-expanded={expanded} onClick={() => setExpanded(e => !e)}>{t('jour.nTrades', { count: dayTrades.length })}<Icon name="chevron" size={14} /></button>
                {expanded && <div>{dayTrades.map(x => <TradeLine key={x.id} trade={x} symbol={sym} time onOpen={() => setDetailId(x.id)} />)}</div>}
              </>
            ) : note || editing ? (
              <p className="n-mut" style={{ margin: '8px 0 0' }}>{t('jour.noTrades')}</p>
            ) : (
              <EmptyState icon={<Icon name="calendar" size={24} />} title={t('jour.noActivity')} text={t('jour.noActivityText')} action={<Btn onClick={startNote}>{t('jour.addNote')}</Btn>} />
            )}
          </Card>

          {(dayTrades.length > 0 || note || editing) && (
            <Card index={3} as="section">
              <div className="n-sp">
                <h2 className="n-card-title">{t('jour.note')}</h2>
                {editing ? (
                  <div className="jr-tools">
                    {([['bold', 'B'], ['italic', 'I'], ['insertUnorderedList', '•']] as const).map(([cmd, glyph]) => (
                      <Btn key={cmd} variant="ghost" icon aria-label={t(`jour.${cmd === 'insertUnorderedList' ? 'list' : cmd}`)} style={cmd === 'italic' ? { fontStyle: 'italic' } : undefined}
                        onMouseDown={e => e.preventDefault()} onClick={() => document.execCommand(cmd, false)}>{glyph}</Btn>
                    ))}
                  </div>
                ) : note && <button type="button" className="n-link" onClick={startNote}>{t('lbl.edit')}</button>}
              </div>
              {editing ? (
                <>
                  <div ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={t('jour.note')} className="nb-editor jr-note jr-note--edit" data-placeholder={t('jour.notePh')} />
                  <div className="n-modal__foot" style={{ marginTop: 14 }}>
                    <Btn variant="ghost" onClick={() => setEditing(false)}>{t('lbl.cancel')}</Btn>
                    <Btn onClick={saveNote}>{t('lbl.save')}</Btn>
                  </div>
                </>
              ) : note
                ? <div className="nb-editor jr-note" dangerouslySetInnerHTML={{ __html: note.content }} />
                : <Btn variant="ghost" style={{ marginTop: 12 }} onClick={startNote}><Icon name="plus" size={16} />{t('jour.addNote')}</Btn>}
            </Card>
          )}
        </div>
      </div>

      <TradeDetailModal trade={trades.find(x => x.id === detailId) ?? null} onClose={() => setDetailId(null)} />
    </div>
  );
}

function DayCurve({ trades, up }: { trades: Trade[]; up: boolean }) {
  const { t } = useTranslation();
  if (trades.length < 2) return null;
  let sum = 0;
  const data = [{ value: 0 }, ...trades.map(x => ({ value: (sum += x.pnl) }))];
  return <div role="img" aria-label={t('jour.curve')}><LineChart data={data} height={64} color={up ? 'var(--blue)' : 'var(--red)'} showGrid={false} showPeak={false} /></div>;
}

export default Journal;
