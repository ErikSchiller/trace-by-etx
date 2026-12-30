import { useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel, shortDate } from '../../i18n/labels';
import {
  useFilteredTrades, useTradeStore,
  getCumulativePnL, getProfitFactor, getWinRate, getAvgWin, getAvgLoss, getEquityCurve,
  type Direction, type Session, type Trade,
} from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserAccounts, effectivePhaseId } from '../../store/propFirmStore';
import { useToast } from '../../components/UI/ToastProvider';
import { TradeDetailModal } from '../../components/Modals/TradeDetailModal';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { Btn, Card, Check, EmptyState, Bar, Ring, Select } from '../../components/noche/ui';
import { CountUp, useEntryAnimation } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { DirTag, DetailsMark, GroupMark, ResultTag } from '../../components/noche/trade';
import { fmtMoney } from '../Dashboard/format';
import '../diary.css';

type SortKey = 'date' | 'asset' | 'direction' | 'pnl' | 'realRR';
const SORTS: SortKey[] = ['date', 'asset', 'direction', 'pnl', 'realRR'];
const SESSIONS: Session[] = ['london', 'new_york', 'asia', 'premarket'];
const price = (tr: Trade, v: number) => (tr.inputMode === 'direct' ? '—' : v.toLocaleString('en-US'));

export function Trades() {
  const { t } = useTranslation();
  const trades = useFilteredTrades();
  const accounts = useUserAccounts();
  const deleteMany = useTradeStore(s => s.deleteMany);
  const sym = useSettingsStore(s => s.currencySymbol);
  const beCountsAsWin = useSettingsStore(s => s.beCountsAsWin);
  const { push } = useToast();
  const entering = useEntryAnimation();

  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' });
  const [search, setSearch] = useState('');
  const [filterDir, setFilterDir] = useState<Direction | 'all'>('all');
  const [filterSession, setFilterSession] = useState<Session | 'all'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  // A trade is "archived" when it belongs to a non-current (eval) phase of its account.
  const archivedPhase = (tr: Trade): string | null => {
    const acc = tr.accountId ? accounts.find(a => a.id === tr.accountId) : undefined;
    if (!acc) return null;
    const pid = effectivePhaseId(tr, acc);
    if (pid === acc.currentPhaseId) return null;
    const ph = acc.phases.find(p => p.id === pid);
    return ph ? t(`lbl.phaseType.${ph.type}`, { defaultValue: ph.type }) : t('trades.eval');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toUpperCase();
    const dir = sort.dir === 'asc' ? 1 : -1;
    return trades
      .filter(x => (!q || x.asset.toUpperCase().includes(q)) && (filterDir === 'all' || x.direction === filterDir) && (filterSession === 'all' || x.session === filterSession))
      .sort((a, b) => {
        switch (sort.key) {
          case 'date': return (a.date + a.time).localeCompare(b.date + b.time) * dir;
          case 'pnl': return (a.pnl - b.pnl) * dir;
          case 'realRR': return (a.realRR - b.realRR) * dir;
          default: return a[sort.key].localeCompare(b[sort.key]) * dir;
        }
      });
  }, [trades, search, filterDir, filterSession, sort]);

  const stats = useMemo(() => ({
    cum: getCumulativePnL(trades), pf: getProfitFactor(trades), wr: getWinRate(trades, beCountsAsWin),
    aw: getAvgWin(trades), al: Math.abs(getAvgLoss(trades)), equity: getEquityCurve(trades),
  }), [trades, beCountsAsWin]);
  const avgRatio = stats.al > 0 ? stats.aw / stats.al : 0;
  const money = (n: number) => fmtMoney(n, sym);

  const toggleSort = (key: SortKey) => setSort(s => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  const toggleSel = (id: string) => setSelected(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  // Only what is on the list right now can be deleted in bulk.
  const chosen = filtered.filter(x => selected.has(x.id)).map(x => x.id);
  const allSelected = filtered.length > 0 && chosen.length === filtered.length;
  const deleteSelected = () => {
    deleteMany(chosen);
    push({ kind: 'success', text: t('trades.deleted', { count: chosen.length }) });
    setSelected(new Set());
    setConfirmBulk(false);
  };
  const clear = () => { setSearch(''); setFilterDir('all'); setFilterSession('all'); };

  const th = (k: SortKey, num = false) => (
    <th key={k} className={num ? 'is-num' : undefined} aria-sort={sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" className="tr-th" onClick={() => toggleSort(k)}>{t(`trades.col.${k}`)}{sort.key === k && <Icon name="chevron" size={14} className={`n-icon${sort.dir === 'asc' ? ' n-flip' : ''}`} />}</button>
    </th>
  );

  return (
    <div className="jr-stack">
      <div className="n-grid tr-kpis">
        <Card span={3} index={1} className="tr-kpi">
          <span className="n-mut n-small">{t('trades.kpi.net')}</span>
          <b className={`n-big tr-kpi__n ${!trades.length ? '' : stats.cum >= 0 ? 'n-pos' : 'n-neg'}`}><CountUp value={stats.cum} format={v => (trades.length ? money(v) : '—')} index={1} /></b>
          <span className="n-mut n-small">{t('jour.nTrades', { count: trades.length })}</span>
          <Sparkline values={stats.equity.map(p => p.cumPnl)} />
        </Card>
        <Card span={3} index={2} className="tr-kpi">
          <span className="n-mut n-small">{t('trades.kpi.pf')}</span>
          <b className="n-big tr-kpi__n"><CountUp value={stats.pf} format={v => (!trades.length ? '—' : isFinite(v) ? v.toFixed(2) : '∞')} index={2} /></b>
          <span className="n-mut n-small">{t('trades.kpi.pfSub')}</span>
        </Card>
        <Card span={3} index={3} className="tr-kpi">
          <span className="n-mut n-small">{t('trades.kpi.wr')}</span>
          <div className="tr-kpi__row"><b className="n-big tr-kpi__n"><CountUp value={stats.wr} format={v => (trades.length ? `${v.toFixed(0)}%` : '—')} index={3} /></b><Ring value={stats.wr} size={52} /></div>
        </Card>
        <Card span={3} index={4} className="tr-kpi">
          <span className="n-mut n-small">{t('trades.kpi.avg')}</span>
          <b className="n-big tr-kpi__n"><CountUp value={avgRatio} format={v => (trades.length ? v.toFixed(2) : '—')} index={4} /></b>
          {trades.length > 0 && <div className="tr-split" aria-hidden="true"><i style={{ flex: Math.max(.05, stats.aw) }} /><i style={{ flex: Math.max(.05, stats.al) }} /></div>}
          {trades.length > 0 && <div className="n-sp n-small"><span className="n-pos">{stats.aw ? money(stats.aw) : '—'}</span><span className="n-neg">{stats.al ? money(-stats.al) : '—'}</span></div>}
        </Card>
      </div>

      <Card index={5} as="section" aria-label={t('nav.trades')}>
        <div className="tr-tools">
          <input className="n-input" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('trades.search')} aria-label={t('trades.search')} />
          <Select aria-label={t('trades.dir')} value={filterDir} onChange={e => setFilterDir(e.target.value as Direction | 'all')}>
            <option value="all">{t('trades.allDirs')}</option><option value="long">{t('lbl.dir.long')}</option><option value="short">{t('lbl.dir.short')}</option>
          </Select>
          <Select aria-label={t('trades.session')} value={filterSession} onChange={e => setFilterSession(e.target.value as Session | 'all')}>
            <option value="all">{t('trades.allSessions')}</option>{SESSIONS.map(s => <option key={s} value={s}>{sessionLabel(t, s)}</option>)}
          </Select>
          <div className="tr-sort">
            <Select aria-label={t('trades.sortBy')} value={sort.key} onChange={e => setSort({ key: e.target.value as SortKey, dir: 'desc' })}>{SORTS.map(k => <option key={k} value={k}>{t('trades.sortBy')}: {t(`trades.col.${k}`)}</option>)}</Select>
            <Btn variant="ghost" icon aria-label={t('trades.sortDir')} onClick={() => toggleSort(sort.key)}><Icon name="chevron" className={`n-icon${sort.dir === 'asc' ? ' n-flip' : ''}`} /></Btn>
          </div>
          {chosen.length > 0 && <Btn variant="danger" onClick={() => setConfirmBulk(true)}><Icon name="trash" size={16} />{t('trades.deleteN', { count: chosen.length })}</Btn>}
          {trades.length > 0 && <span className="n-mut n-small tr-tools__count">{t('trades.showing', { n: filtered.length, total: trades.length })}</span>}
        </div>

        {!filtered.length ? (
          trades.length
            ? <EmptyState icon={<Icon name="search" size={24} />} title={t('trades.noMatch')} text={t('trades.noMatchText')} action={<Btn variant="ghost" onClick={clear}>{t('trades.clear')}</Btn>} />
            : <EmptyState icon={<Icon name="trend" size={24} />} title={t('trades.emptyTitle')} text={t('trades.emptyText')} action={<Btn onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('addTrade')}</Btn>} />
        ) : (
          <table className="tr-table">
            <thead>
              <tr>
                <th className="is-check"><button type="button" className="tr-box" aria-pressed={allSelected} aria-label={t('trades.selectAll')} onClick={() => setSelected(allSelected ? new Set() : new Set(filtered.map(x => x.id)))}><Check on={allSelected} /></button></th>
                {th('date')}{th('asset')}{th('direction')}<th>{t('trades.col.status')}</th>
                <th className="is-num">{t('trades.col.entry')}</th><th className="is-num">{t('trades.col.exit')}</th>
                {th('pnl', true)}{th('realRR')}<th className="is-check" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((tr, i) => {
                const sel = selected.has(tr.id);
                const phase = archivedPhase(tr);
                return (
                  <tr key={tr.id} data-sel={sel || undefined} className={entering && i < 12 ? 'tr-row-in' : undefined} style={i < 12 ? { ['--i' as string]: i } : undefined} onClick={() => setOpenId(tr.id)}>
                    <td className="is-check" onClick={e => e.stopPropagation()}><button type="button" className="tr-box" aria-pressed={sel} aria-label={t('trades.select', { asset: tr.asset, date: tr.date })} onClick={() => toggleSel(tr.id)}><Check on={sel} /></button></td>
                    <td className="c-date">{shortDate(tr.date)} <span className="n-mut">{tr.time}</span></td>
                    <td className="c-asset"><span className="tr-asset"><button type="button" onClick={e => { e.stopPropagation(); setOpenId(tr.id); }}>{tr.asset}</button>{tr.groupId && <GroupMark />}{tr.needsDetails && <DetailsMark id={tr.id} />}{phase && <span className="n-tag" title={t('trades.evalHint')}>{phase}</span>}</span></td>
                    <td className="c-dir"><DirTag direction={tr.direction} /></td>
                    <td className="c-status"><ResultTag pnl={tr.pnl} /></td>
                    <td className="c-entry is-num">{price(tr, tr.entryPrice)}</td>
                    <td className="c-exit is-num">{price(tr, tr.exitPrice)}</td>
                    <td className={`c-pnl is-num ${tr.pnl >= 0 ? 'n-pos' : 'n-neg'}`}><b>{money(tr.pnl)}</b></td>
                    <td className="c-rr"><span className="tr-rr"><Bar pct={Math.max(3, Math.min(100, Math.abs(tr.realRR) / 4 * 100))} negative={tr.pnl <= 0} index={Math.min(i, 12)} /><span className="n-mut n-small">{tr.realRR.toFixed(2)}</span></span></td>
                    <td className="c-share is-check" onClick={e => e.stopPropagation()}><Btn icon className="tr-card" aria-label={`${t('trades.card')}: ${tr.asset} ${tr.date}`} title={t('trades.card')} onClick={() => window.dispatchEvent(new CustomEvent('trace:open-pnl-card', { detail: { tradeId: tr.id } }))}><Icon name="cards" size={16} /></Btn></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <TradeDetailModal trade={trades.find(x => x.id === openId) ?? null} onClose={() => setOpenId(null)} />
      <ConfirmDialog open={confirmBulk} title={t('trades.askTitle', { count: chosen.length })} description={t('trades.askText')} confirmText={t('lbl.delete')} destructive onConfirm={deleteSelected} onCancel={() => setConfirmBulk(false)} />
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values, 0), range = Math.max(...values, 0) - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1) * 100).toFixed(1)},${(33 - (v - min) / range * 32).toFixed(1)}`).join(' ');
  return <svg className="tr-spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} /></svg>;
}

export default Trades;
