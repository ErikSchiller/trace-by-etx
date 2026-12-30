import { useTranslation } from '../../i18n/i18n';
import { directionLabel } from '../../i18n/labels';
import type { Direction, Trade } from '../../store/tradeStore';
import { fmtMoney } from '../../pages/Dashboard/format';
import { Icon } from './icons';

export function DirTag({ direction }: { direction: Direction }) {
  const { t } = useTranslation();
  return <span className="n-tag" data-tone={direction === 'long' ? 'win' : 'loss'}>{directionLabel(t, direction)}</span>;
}

export function ResultTag({ pnl }: { pnl: number }) {
  const { t } = useTranslation();
  return <span className="n-tag" data-tone={pnl > 0 ? 'win' : pnl < 0 ? 'loss' : undefined}>{t(`dash.recent.${pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'be'}`)}</span>;
}

/** Marks a trade that was logged in several accounts at once. */
export function GroupMark() {
  const { t } = useTranslation();
  return <span className="n-mut-card" style={{ display: 'inline-flex' }}><Icon name="copy" size={14} title={t('lbl.copied')} /></span>;
}

/** A quick trade still waiting for its details: opens the edit form. */
export function DetailsMark({ id }: { id: string }) {
  const { t } = useTranslation();
  return <button type="button" className="n-need" onClick={e => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('trace:edit-trade', { detail: { id } })); }}>{t('ql.complete')}</button>;
}

/** One clickable trade line: symbol, side, setup, PnL. */
export function TradeLine({ trade, symbol, onOpen, time, when }: { trade: Trade; symbol: string; onOpen: () => void; time?: boolean; when?: string }) {
  const line = (
    <button type="button" className="n-row n-tradeline" onClick={onOpen}>
      {when && <span className="n-mut n-small n-tradeline__when">{when}</span>}
      {time && <span className="n-mut n-small n-tradeline__time">{trade.time}</span>}
      <b>{trade.asset}</b>
      <DirTag direction={trade.direction} />
      {trade.groupId && <GroupMark />}
      <span className="n-mut n-small n-ellipsis">{trade.setup}</span>
      <b className={`n-tradeline__pnl ${trade.pnl >= 0 ? 'n-pos' : 'n-neg'}`}>{fmtMoney(trade.pnl, symbol)}</b>
    </button>
  );
  return trade.needsDetails ? <div className="n-needline">{line}<DetailsMark id={trade.id} /></div> : line;
}
