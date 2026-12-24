import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { monthShort, monthYear, shortDate } from '../../i18n/labels';
import {
  type PropFirmAccount,
  getTotalInvested, getTotalPayouts, getNetPnL, getPassRate, getAvgDaysToFund,
  getAccountsByFirm, getPastAccounts,
} from '../../store/propFirmStore';
import { Btn, Card, EmptyState, Ring } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { plain, signed } from '../PropFirms/shared';
import { Columns, Facts, Panel, Rows, Tip } from './charts';
import { pct, tone, useSelection } from './shared';

export function PropFirmsEmpty() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return <Card index={1}><EmptyState icon={<Icon name="prop" size={24} />} title={t('rep.pfNone')} text={t('rep.pfNoneText')} action={<Btn onClick={() => navigate('/prop-firms')}>{t('rep.pfGo')}</Btn>} /></Card>;
}

export function PropFirmsKpis({ accounts }: { accounts: PropFirmAccount[] }) {
  const { t } = useTranslation();
  const invested = getTotalInvested(accounts), net = getNetPnL(accounts);
  const cell = (i: number, label: string, value: number, format: (n: number) => string, sub: string, cls = '') => (
    <Card span={3} index={i} className="rep-kpi"><div><b className={`n-big ${cls}`}><CountUp value={value} format={format} index={i} /></b><span className="n-mut n-small">{label}</span><span className="n-mut n-small">{sub}</span></div></Card>
  );
  return (
    <div className="n-grid rep-kpis">
      {cell(1, t('pf.invested'), invested, plain, t('pf.nAccounts', { count: accounts.length }))}
      {cell(2, t('pf.payouts'), getTotalPayouts(accounts), plain, t('rep.nPays', { count: accounts.reduce((s, a) => s + a.payouts.length, 0) }))}
      {cell(3, t('pf.net'), net, signed, '', tone(net))}
      {cell(4, t('pf.roi'), invested ? (net / invested) * 100 : 0, pct, '')}
    </div>
  );
}

const month = (iso: string) => iso.slice(0, 7);
const longMonth = (k: string) => monthYear(+k.slice(0, 4), +k.slice(5) - 1);
const sorted = (m: Map<string, number>) => [...m].sort((a, b) => a[0].localeCompare(b[0]));

export function PropFirmsReport({ accounts }: { accounts: PropFirmAccount[] }) {
  const { t } = useTranslation();
  const { isOn, select } = useSelection();
  const firms = useMemo(() => getAccountsByFirm(accounts).map(f => {
    const list = accounts.filter(a => a.firm === f.firm);
    return { ...f, pass: getPassRate(list), days: getAvgDaysToFund(list).mean };
  }), [accounts]);
  const best = firms[0], worst = firms[firms.length - 1];

  const pass = getPassRate(accounts), days = getAvgDaysToFund(accounts), funded = accounts.filter(a => a.fundedDate);
  const spans = funded.map(a => Math.round((new Date(`${a.fundedDate}T00:00:00`).getTime() - new Date(`${a.purchaseDate}T00:00:00`).getTime()) / 86400000));
  const buckets = [spans.filter(d => d < 15).length, spans.filter(d => d >= 15 && d <= 30).length, spans.filter(d => d > 30).length];
  const past = getPastAccounts(accounts);

  return (
    <div className="n-grid">
      <Panel title={t('rep.roiFirm')} index={3}>
        <Rows label={t('rep.roiFirm')} data={firms.map(f => ({ id: f.firm, label: f.firm, meta: t('pf.nAccounts', { count: f.count }), value: f.roi, text: pct(f.roi), ctx: { type: 'firm', value: f.firm } }))} />
        {firms.length > 1 && best.roi > 0 && <Tip>{t('rep.bestFirm', { v: best.firm, n: Math.round(best.roi) })}{worst.roi < best.roi && ` ${t('rep.shift', { v: worst.firm })}`}</Tip>}
      </Panel>
      <Panel title={t('rep.firmTable')} index={4}>
        <div className="n-scroll">
          <table className="n-table">
            <thead><tr>{['firm', 'accounts', 'invested', 'payouts', 'net', 'roi'].map(c => <th key={c} scope="col">{t(`pf.col.${c}`)}</th>)}<th scope="col">{t('rep.colPass')}</th><th scope="col">{t('rep.colDays')}</th></tr></thead>
            <tbody>{firms.map(f => {
              const ctx = { type: 'firm' as const, value: f.firm };
              return (
                <tr key={f.firm} data-pick data-on={isOn(ctx) || undefined} onClick={() => select(ctx)}>
                  <th scope="row"><button type="button" aria-pressed={isOn(ctx)}>{f.firm}</button></th><td>{f.count}</td><td>{plain(f.invested)}</td><td>{plain(f.payouts)}</td>
                  <td className={tone(f.net)}><b>{signed(f.net)}</b></td><td className={tone(f.roi)}>{pct(f.roi)}</td><td>{f.pass.total ? pct(f.pass.rate) : '—'}</td><td>{f.days || '—'}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t('rep.evalPass')} span={4} index={5}>
        <div className="rep-ring"><Ring value={pass.rate} size={76} /><div><b className="n-big">{pass.total ? pct(pass.rate) : '—'}</b><span className="n-mut n-small">{t('rep.evalSub', { n: pass.passed, total: pass.total })}</span></div></div>
      </Panel>
      <Panel title={t('rep.timeTo')} span={4} index={6} sub={funded.length ? t('pf.median', { v: t('pf.days', { count: days.median }) }) : undefined}>
        <b className="n-big rep-num">{funded.length ? t('pf.days', { count: days.mean }) : '—'}</b>
        <Facts items={buckets.map((n, i) => ({ k: t(`rep.d${i + 1}`), v: funded.length ? pct((n / funded.length) * 100) : '—' }))} />
      </Panel>
      <Panel title={t('rep.lostAcc')} span={4} index={7}>
        <b className="n-big rep-num">{past.length}</b>
        <Facts items={[{ k: t('dash.prop.phase.blown'), v: past.filter(a => a.phase === 'blown').length, tone: past.some(a => a.phase === 'blown') ? 'n-neg' : undefined }, { k: t('dash.prop.phase.expired'), v: past.filter(a => a.phase === 'expired').length }]} />
      </Panel>
      <Payouts accounts={accounts} />
      <Costs accounts={accounts} />
    </div>
  );
}

function Payouts({ accounts }: { accounts: PropFirmAccount[] }) {
  const { t } = useTranslation();
  const all = accounts.flatMap(a => a.payouts.map(p => ({ ...p, firm: a.firm }))).sort((a, b) => b.date.localeCompare(a.date));
  if (!all.length) return <Panel title={t('rep.pays')} index={8}><p className="n-mut">{t('rep.noPays')}</p></Panel>;
  const m = new Map<string, number>();
  for (const p of all) m.set(month(p.date), (m.get(month(p.date)) ?? 0) + p.netAmount);
  const at = (d: string) => new Date(`${d}T00:00:00`).getTime();
  const every = all.length > 1 ? Math.round((at(all[0].date) - at(all[all.length - 1].date)) / 86400000 / (all.length - 1)) : 0;
  return (
    <>
      <Panel title={t('rep.pays')} span={7} index={8}>
        <div className="rep-list">
          {all.map(p => <div key={p.id} className="n-row"><span className="rep-list__t"><b>{p.firm}</b><span className="n-mut n-small">{shortDate(p.date)}, {t(`pf.pay.m.${p.method}`, { defaultValue: p.method })}, {t('rep.grossOf', { v: plain(p.grossAmount) })}</span></span><b className="n-pos">{signed(p.netAmount)}</b></div>)}
        </div>
      </Panel>
      <Panel title={t('rep.paysMonth')} span={5} index={9}>
        <Columns label={t('rep.paysMonth')} height={90} dense={m.size > 5} data={sorted(m).map(([k, v]) => ({ id: k, label: monthShort(k), meta: longMonth(k), value: v, text: plain(v) }))} />
        <Facts items={[{ k: t('rep.biggest'), v: plain(Math.max(...all.map(p => p.netAmount))) }, { k: t('rep.average'), v: plain(all.reduce((s, p) => s + p.netAmount, 0) / all.length) }, { k: t('rep.every'), v: every ? t('rep.everyDays', { n: every }) : '—' }]} />
      </Panel>
    </>
  );
}

function Costs({ accounts }: { accounts: PropFirmAccount[] }) {
  const { t } = useTranslation();
  const evals = accounts.reduce((s, a) => s + a.evalFee, 0);
  const activation = accounts.reduce((s, a) => s + (a.activationFeePaid ? a.activationFee : 0), 0);
  const resets = accounts.reduce((s, a) => s + a.resets.reduce((x, r) => x + r.cost, 0), 0);
  const total = evals + activation + resets;
  const m = new Map<string, number>();
  const add = (d: string, n: number) => n && m.set(month(d), (m.get(month(d)) ?? 0) + n);
  for (const a of accounts) {
    add(a.purchaseDate, a.evalFee);
    if (a.activationFeePaid && a.activationPaidDate) add(a.activationPaidDate, a.activationFee);
    for (const r of a.resets) add(r.date, r.cost);
  }
  return (
    <>
      <Panel title={t('rep.costs')} span={6} index={10} aside={<b>{plain(total)}</b>}>
        <Rows label={t('rep.costs')} data={([['cEval', evals], ['cAct', activation], ['cReset', resets]] as const).map(([k, v]) => ({ id: k, label: t(`rep.${k}`), meta: total ? pct((v / total) * 100) : undefined, value: v, text: plain(v), tone: 'mut' }))} />
        {resets > 0 && <Tip>{t('rep.resetTip', { v: plain(resets) })}</Tip>}
      </Panel>
      <Panel title={t('rep.spend')} span={6} index={11}>
        <Columns label={t('rep.spend')} height={120} dense={m.size > 6} data={sorted(m).map(([k, v]) => ({ id: k, label: monthShort(k), meta: longMonth(k), value: v, text: plain(v), tone: 'mut' }))} />
      </Panel>
    </>
  );
}
