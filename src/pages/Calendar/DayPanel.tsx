import { useTranslation } from '../../i18n/i18n';
import { weekdayDay } from '../../i18n/labels';
import type { CalendarEvent } from '../../store/calendarStore';
import { Btn } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { TradeLine } from '../../components/noche/trade';
import { fmtWinRate } from '../Dashboard/format';
import { KIND_ICON, KINDS, type CalDay } from './items';

interface Props {
  date: string; day: CalDay; symbol: string; money: (n: number) => string;
  onTrade: (id: string) => void; onNote: (id: string) => void; onEdit: (e: CalendarEvent) => void; onDelete: (e: CalendarEvent) => void;
  onNew: () => void; onJournal: () => void;
}

/** Everything about the selected day. */
export function DayPanel({ date, day, symbol, money, onTrade, onNote, onEdit, onDelete, onNew, onJournal }: Props) {
  const { t } = useTranslation();
  const { trades, items } = day;
  return (
    <>
      <p className="n-mut" style={{ margin: 0 }}>{weekdayDay(date)}</p>
      {trades.length > 0 && (
        <>
          <div className="n-big cal-pnl"><CountUp value={day.pnl} format={money} className={day.pnl >= 0 ? 'n-pos' : 'n-neg'} /></div>
          <div className="cal-trades">{trades.map(tr => <TradeLine key={tr.id} trade={tr} symbol={symbol} onOpen={() => onTrade(tr.id)} />)}</div>
          <div className="n-row"><span className="n-mut">{t('cal.winRate')}</span><b style={{ marginLeft: 'auto' }}>{fmtWinRate(day.wins, trades.length)}</b></div>
        </>
      )}
      {KINDS.map(kind => {
        const list = items.filter(i => i.kind === kind);
        if (!list.length) return null;
        return (
          <section key={kind} className="cal-kind">
            <h3>{t(`cal.kinds.${kind}`)}</h3>
            {list.map(it => (
              <div key={it.id} className="cal-item">
                <Icon name={KIND_ICON[kind]} size={16} />
                {it.event || it.noteId ? (
                  <button type="button" className="cal-item__main" onClick={() => (it.event ? onEdit(it.event) : onNote(it.noteId!))}><ItemText title={it.title} sub={[it.time, it.description]} /></button>
                ) : <span className="cal-item__main"><ItemText title={it.title} sub={[it.time, it.description]} /></span>}
                {it.event && it.noteId && <button type="button" className="n-btn n-btn--icon cal-x" aria-label={t('cal.openNote')} title={t('cal.openNote')} onClick={() => onNote(it.noteId!)}><Icon name="note" size={16} /></button>}
                {it.event && <button type="button" className="n-btn n-btn--icon cal-x" aria-label={`${t('lbl.delete')}: ${it.title}`} onClick={() => onDelete(it.event!)}><Icon name="trash" size={16} /></button>}
              </div>
            ))}
          </section>
        );
      })}
      {!trades.length && !items.length && <p className="n-mut cal-nothing">{t('cal.nothing')}</p>}
      <div className="cal-actions">
        <Btn variant="ghost" onClick={onNew}><Icon name="plus" size={16} />{t('cal.newEvent')}</Btn>
        <Btn variant="ghost" onClick={onJournal}>{t('cal.openJournal')}</Btn>
      </div>
    </>
  );
}

function ItemText({ title, sub }: { title: string; sub: (string | undefined)[] }) {
  const line = sub.filter(Boolean).join(' · ');
  return <><b>{title}</b>{line && <small>{line}</small>}</>;
}
