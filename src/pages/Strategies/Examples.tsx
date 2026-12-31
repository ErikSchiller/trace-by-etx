import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { shortDate } from '../../i18n/labels';
import type { StrategyItem } from '../../hooks/useStrategies';
import { useSettingsStore } from '../../store/settingsStore';
import { MAX_EXAMPLES, useStrategyStore, type StrategyExample } from '../../store/strategyStore';
import type { Trade } from '../../store/tradeStore';
import { Btn, Card, Input, Modal, ModalHead } from '../../components/noche/ui';
import { DirTag } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { fmtMoney } from '../Dashboard/format';

type Kind = StrategyExample['kind'];
const KINDS: Kind[] = ['good', 'bad'];
const noteOf = (x: Trade) => [x.quickNote, x.entryReason, x.postTradeNotes].find(s => s?.trim());

export function Examples({ item, onOpen }: { item: StrategyItem; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const write = useStrategyStore(s => s.write);
  const [picking, setPicking] = useState(false);
  const byId = new Map(item.trades.map(x => [x.id, x]));
  // A deleted trade is skipped, not forgotten: undoing brings it back here too.
  const shown = (item.page?.examples ?? []).filter(e => byId.has(e.tradeId));
  const set = (id: string, kind: Kind | null) => {
    const rest = (item.page?.examples ?? []).filter(e => e.tradeId !== id);
    // Room for a new one is made by the references to trades that no longer exist.
    const live = rest.filter(e => byId.has(e.tradeId));
    if (kind && live.length >= MAX_EXAMPLES) return;
    write(item.page?.setup ?? item.name, { examples: kind ? [...(rest.length >= MAX_EXAMPLES ? live : rest), { tradeId: id, kind }] : rest });
  };
  return (
    <Card span={12} index={8} as="section" aria-label={t('st.examples')}>
      <div className="n-sp"><h2 className="n-card-title">{t('st.examples')}</h2>{item.trades.length > 0 && <button type="button" className="n-link" onClick={() => setPicking(true)}>{t('st.pick')}</button>}</div>
      <div className="st-two">
        {KINDS.map(k => {
          const list = shown.filter(e => e.kind === k);
          return (
            <div key={k} className="st-group">
              <h3>{t(`st.ex.${k}`)}</h3>
              {!list.length && <p className="n-mut-card st-few">{t(`st.ex.${k}0`)}</p>}
              {list.map(e => {
                const x = byId.get(e.tradeId)!, note = noteOf(x), shots = x.screenshots.length;
                return (
                  <div key={x.id} className="n-inner st-ex">
                    <button type="button" onClick={() => onOpen(x.id)}>
                      {shots > 0 && <span className="st-ex__shot"><img src={x.screenshots[0]} alt="" loading="lazy" />{shots > 1 && <small>+{shots - 1}</small>}</span>}
                      <span className="n-sp"><span><b>{x.asset}</b> <DirTag direction={x.direction} /> <span className="n-small n-mut-card">{shortDate(x.date)}</span></span><b className={x.pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(x.pnl, sym)}</b></span>
                      <span className="n-small n-mut-card st-ex__note">{note || t('st.ex.noNote')}</span>
                    </button>
                    <button type="button" className="st-x" aria-label={t('st.ex.rm', { v: `${x.asset} ${shortDate(x.date)}` })} onClick={() => set(x.id, null)}><Icon name="close" size={12} /></button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <Modal open={picking} onClose={() => setPicking(false)} label={t('st.pick')} width={600} className="n-modal--tall">
        <ModalHead title={t('st.pick')} onClose={() => setPicking(false)} closeLabel={t('lbl.close')}><span className="n-tag">{shown.length}/{MAX_EXAMPLES}</span></ModalHead>
        <Picker trades={item.trades} chosen={shown} onSet={set} />
        <div className="n-modal__foot"><Btn onClick={() => setPicking(false)}>{t('st.done')}</Btn></div>
      </Modal>
    </Card>
  );
}

const STEP = 40;
function Picker({ trades, chosen, onSet }: { trades: Trade[]; chosen: StrategyExample[]; onSet: (id: string, kind: Kind | null) => void }) {
  const { t } = useTranslation();
  const sym = useSettingsStore(s => s.currencySymbol);
  const [q, setQ] = useState('');
  const [n, setN] = useState(STEP);
  const kinds = new Map(chosen.map(e => [e.tradeId, e.kind])), full = chosen.length >= MAX_EXAMPLES;
  const needle = q.trim().toLowerCase();
  const list = trades.filter(x => !needle || `${x.asset} ${x.date} ${shortDate(x.date)} ${noteOf(x) ?? ''}`.toLowerCase().includes(needle));
  return (
    <div className="n-modal__body">
      <Input type="search" aria-label={t('st.find')} placeholder={t('st.find')} value={q} onChange={e => { setQ(e.target.value); setN(STEP); }} />
      {full && <p className="n-small n-mut-card" role="status">{t('st.full', { n: MAX_EXAMPLES })}</p>}
      <div className="st-pick">
        {list.slice(0, n).map(x => {
          const on = kinds.get(x.id);
          return (
            <div key={x.id}>
              <span className="st-pick__t"><span><b>{x.asset}</b> <span className="n-small n-mut-card">{shortDate(x.date)}, {x.time}</span>{x.screenshots.length > 0 && <Icon name="cards" size={14} title={t('tm.nShots', { count: x.screenshots.length })} />}</span><b className={x.pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(x.pnl, sym)}</b></span>
              <span className="n-chips">{KINDS.map(k => <button key={k} type="button" className="n-chip" data-tone={k === 'bad' ? 'neg' : undefined} aria-pressed={on === k} disabled={full && !on} onClick={() => onSet(x.id, on === k ? null : k)}>{t(`st.ex.${k}1`)}</button>)}</span>
            </div>
          );
        })}
        {!list.length && <p className="n-mut-card">{t('trades.noMatch')}</p>}
      </div>
      {list.length > n && <button type="button" className="n-link" onClick={() => setN(v => v + STEP)}>{t('st.more')}</button>}
    </div>
  );
}
