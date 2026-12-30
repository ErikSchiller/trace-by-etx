import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { relTime } from '../../i18n/labels';
import type { Trade } from '../../store/tradeStore';
import { useDailyFlowStore, type Grade, type TradeRecapEntry } from '../../store/dailyFlowStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Btn, Card, Check, EmptyState } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { DetailsMark, DirTag } from '../../components/noche/trade';
import { fmtMoney } from '../Dashboard/format';
import { StepHead } from './rows';

const GRADES: Grade[] = ['A', 'B', 'C', 'D', 'F'];

export function Recap({ date, trades }: { date: string; trades: Trade[] }) {
  const { t } = useTranslation();
  const recap = useDailyFlowStore(s => s.days[date]?.tradeRecap);
  const gradeTrade = useDailyFlowStore(s => s.gradeTrade);
  const complete = useDailyFlowStore(s => s.completeTradeRecap);
  const sym = useSettingsStore(s => s.currencySymbol);
  // Rules/notes typed before choosing a grade: an entry only exists once graded.
  const [drafts, setDrafts] = useState<Record<string, Partial<TradeRecapEntry>>>({});
  const of = (id: string): Partial<TradeRecapEntry> => ({ rulesFollowed: true, ...recap?.entries.find(e => e.tradeId === id), ...drafts[id] });

  const edit = (id: string, patch: Partial<TradeRecapEntry>) => {
    const next = { ...of(id), ...patch };
    setDrafts(d => ({ ...d, [id]: { ...d[id], ...patch } }));
    if (next.grade) gradeTrade(date, { tradeId: id, grade: next.grade, rulesFollowed: next.rulesFollowed ?? true, notes: next.notes?.trim() || undefined, gradedAt: new Date().toISOString() });
  };
  const all = trades.every(x => of(x.id).grade);

  return (
    <Card span={7} index={4} as="section" id="flow-trade_recap" className="flow-col">
      <StepHead title={t('flow.recap.title')} sub={t('flow.recap.sub')} done={recap?.completedAt && t('flow.status.done', { when: relTime(t, recap.completedAt) })} />
      {!trades.length ? (
        <EmptyState icon={<Icon name="flow" size={24} />} title={t('flow.recap.emptyTitle')} text={recap?.completedAt ? undefined : t('flow.recap.emptyText')}
          action={
            <div className="flow-empty">
              <Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('flow.recap.add')}</Btn>
              {!recap?.completedAt && <Btn variant="ghost" onClick={() => complete(date)}>{t('flow.recap.noTrades')}</Btn>}
            </div>
          } />
      ) : (
        <>
          <div className="flow-list">
            {trades.map(x => {
              const d = of(x.id);
              return (
                <div key={x.id} className="flow-trade">
                  <div className="flow-trade__top">
                    <span className="n-mut n-small">{x.time}</span><b>{x.asset}</b><DirTag direction={x.direction} />{x.needsDetails && <DetailsMark id={x.id} />}
                    <b className={x.pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(x.pnl, sym)}</b>
                  </div>
                  <div className="flow-grades" role="group" aria-label={t('flow.recap.title')}>
                    {GRADES.map(g => <button key={g} type="button" aria-pressed={d.grade === g} aria-label={t('flow.recap.gradeAria', { g, asset: x.asset })} onClick={() => edit(x.id, { grade: g })}>{g}</button>)}
                  </div>
                  <button type="button" className="flow-check__full flow-trade__rules" aria-pressed={d.rulesFollowed ?? true} onClick={() => edit(x.id, { rulesFollowed: !(d.rulesFollowed ?? true) })}>
                    <Check on={d.rulesFollowed ?? true} /><span>{t('flow.recap.followed')}</span>
                  </button>
                  <input className="n-input" value={d.notes ?? ''} maxLength={300} placeholder={t('flow.recap.note')} aria-label={`${t('flow.recap.note')} ${x.asset}`} onChange={e => edit(x.id, { notes: e.target.value })} />
                </div>
              );
            })}
          </div>
          {!recap?.completedAt && (
            <div className="flow-foot">
              {!all && <span className="n-mut n-small">{t('flow.recap.gradeAll')}</span>}
              <Btn disabled={!all} onClick={() => complete(date)}>{t('flow.recap.finish')}</Btn>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
