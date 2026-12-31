import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { strategyPath, useStrategies } from '../../hooks/useStrategies';
import { useSettingsStore } from '../../store/settingsStore';
import { getCumulativePnL, getWinRate } from '../../store/tradeStore';
import { setupKey } from '../../store/strategyStore';
import { fmtMoney } from '../Dashboard/format';
import { useEntryAnimation } from '../../components/noche/motion';
import { Btn, Card, EmptyState, Input, Modal, ModalHead, Segmented } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { Curve } from './Curve';
import './strategies.css';

type Sort = 'result' | 'use' | 'name';

export default function Strategies() {
  const { t } = useTranslation();
  const list = useStrategies();
  const sym = useSettingsStore(s => s.currencySymbol);
  const beAsWin = useSettingsStore(s => s.beCountsAsWin);
  const [sort, setSort] = useState<Sort>('result');
  const [adding, setAdding] = useState(false);
  const entering = useEntryAnimation();
  const rows = useMemo(() => {
    const name = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
    // Setups that have never been traded go last: they have no result to compare.
    return list.map(s => ({ ...s, pnl: getCumulativePnL(s.trades), wr: getWinRate(s.trades, beAsWin) })).sort((a, b) =>
      sort === 'name' ? name(a.name, b.name)
        : Number(!a.trades.length) - Number(!b.trades.length) || (sort === 'result' ? b.pnl - a.pnl : b.trades.length - a.trades.length) || name(a.name, b.name));
  }, [list, sort, beAsWin]);

  return (
    <div className="st">
      <div className="st-bar">
        {rows.length > 1 && <Segmented<Sort> aria-label={t('st.sort')} value={sort} onChange={setSort} options={(['result', 'use', 'name'] as const).map(v => ({ value: v, label: t(`st.by.${v}`) }))} />}
        <Btn variant="glass" onClick={() => setAdding(true)}><Icon name="plus" size={16} />{t('st.new')}</Btn>
      </div>
      {!rows.length ? <Card index={1}><EmptyState icon={<Icon name="goal" size={24} />} title={t('st.none')} text={t('st.noneText')} /></Card> : (
        <ul className="st-list">
          {rows.map((s, i) => {
            const rules = s.page?.rules.length ?? 0;
            return (
              <li key={s.key} className={`n-card n-card--flat st-card${entering && i < 12 ? ' n-reveal' : ''}`} style={{ ['--i' as string]: i }}>
                <Link to={strategyPath(s.name)}>
                  <h2 className="n-card-title n-ellipsis">{s.name}</h2>
                  {s.trades.length > 0 && <Curve trades={s.trades} />}
                  {s.trades.length ? (
                    <><b className={`n-big ${s.pnl >= 0 ? 'n-pos' : 'n-neg'}`}>{fmtMoney(s.pnl, sym)}</b><span className="n-small n-mut-card">{t('st.wr', { n: Math.round(s.wr) })} · {t('rep.nOps', { count: s.trades.length })}</span></>
                  ) : <><b className="n-big">—</b><span className="n-small n-mut-card">{t('st.unused')}</span></>}
                  <span className="n-small st-card__rules" data-todo={!rules || undefined}>{rules ? t('st.nRules', { count: rules }) : t('st.write')}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} label={t('st.new')} width={420}><NewForm names={list.map(s => s.key)} onClose={() => setAdding(false)} /></Modal>
    </div>
  );
}

function NewForm({ names, onClose }: { names: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const addSetup = useSettingsStore(s => s.addSetup);
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!names.includes(setupKey(name))) addSetup(name); // one that exists just opens
    onClose();
    navigate(strategyPath(name));
  };
  return (
    <form onSubmit={submit}>
      <ModalHead title={t('st.new')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="st-new"><Input data-autofocus label={t('st.name')} value={name} maxLength={60} onChange={e => setName(e.target.value)} autoComplete="off" /></div>
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn type="submit" disabled={!name.trim()}>{t('lbl.add')}</Btn></div>
    </form>
  );
}
