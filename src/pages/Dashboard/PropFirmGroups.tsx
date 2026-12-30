import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import {
  useUserAccounts, getActiveAccounts, computeAccountStatus, effectivePhaseId, getAccountAlerts, getAccountsGroupedByFirm,
  type PayoutStatus, type PropFirmAccount, type FirmGroup,
} from '../../store/propFirmStore';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { ProLock } from '../../components/UI/ProLock';
import { Bar, Btn, Card, EmptyState } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { payoutText, usePayouts } from '../PropFirms/payoutText';
import { sizeK } from '../PropFirms/shared';
import { fmtMoney } from './format';

const EXPANDED_KEY = 'dashboardFirmGroupsExpanded';
/** Firms the user left open, or null if they never touched it (then all are open). */
function loadExpanded(): string[] | null {
  try { const raw = localStorage.getItem(EXPANDED_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
const plain = (n: number) => fmtMoney(n).replace('+', '');
const initials = (firm: string) => firm.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(`${iso}T00:00:00`).getTime()) / 86400000));

/** Trades of the account's current phase, as in Prop Firms. */
const inPhase = (trades: Trade[], a: PropFirmAccount) => trades.filter(x => x.accountId === a.id && effectivePhaseId(x, a) === a.currentPhaseId);

export function PropFirmGroups({ index }: { index: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const accounts = useUserAccounts();
  // An account's status does not depend on the filters of the page.
  const trades = useUserTrades();
  const active = useMemo(() => getActiveAccounts(accounts), [accounts]);
  const groups = useMemo(() => getAccountsGroupedByFirm(active), [active]);
  const alerts = useMemo(() => getAccountAlerts(accounts, id => inPhase(trades, accounts.find(a => a.id === id)!)), [accounts, trades]);

  const payouts = usePayouts();
  const [saved, setSaved] = useState<string[] | null>(loadExpanded);
  const expanded = saved ?? groups.map(g => g.firm);
  const toggle = (firm: string) => {
    const next = expanded.includes(firm) ? expanded.filter(f => f !== firm) : [...expanded, firm];
    try { localStorage.setItem(EXPANDED_KEY, JSON.stringify(next)); } catch { /* storage full: keep it in memory */ }
    setSaved(next);
  };

  return (
    <ProLock className="n-span-12" feature={t('dash.prop.lockTitle')} description={t('dash.prop.lockText')}>
      <Card span={12} index={index} as="section" aria-label={t('dash.prop.title')}>
        <div className="n-sp">
          <h2 className="n-card-title">{t('dash.prop.title')}</h2>
          {active.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button type="button" className="n-link" onClick={() => navigate('/prop-firms')}>{t('dash.prop.add')}</button>
              <button type="button" className="n-link" onClick={() => navigate('/prop-firms')}>{t('dash.prop.viewAll')}</button>
            </div>
          )}
        </div>

        {active.length === 0 ? (
          <EmptyState icon={<Icon name="prop" size={24} />} title={t('dash.prop.emptyTitle')} text={t('dash.prop.emptyText')}
            action={<Btn variant="secondary" onClick={() => navigate('/prop-firms')}>{t('dash.prop.emptyCta')}</Btn>} />
        ) : (
          <>
            {alerts.length > 0 && (
              <ul className="dash-notes">
                {alerts.map(al => (
                  <li key={`${al.accountId}-${al.kind}`} data-kind={al.kind}>{t(`dash.alerts.${al.kind}`, { firm: al.firm })}</li>
                ))}
              </ul>
            )}
            {groups.map(g => (
              <FirmRow key={g.firm} group={g} trades={trades} payouts={payouts} index={index} expanded={expanded.includes(g.firm)}
                onToggle={() => toggle(g.firm)} onOpen={id => navigate(`/prop-firms/${id}`)} />
            ))}
            {[...payouts.values()].some(s => s.state !== 'no_rules') && <p className="n-mut n-small dash-prop__note">{t('pf.po.note')}</p>}
          </>
        )}
      </Card>
    </ProLock>
  );
}

function FirmRow({ group, trades, payouts, index, expanded, onToggle, onOpen }: { group: FirmGroup; trades: Trade[]; payouts: Map<string, PayoutStatus>; index: number; expanded: boolean; onToggle: () => void; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const { firm, accounts, totals } = group;
  const tone = (n: number) => (n >= 0 ? 'n-pos' : 'n-neg');
  return (
    <div className="dash-firm">
      <button type="button" className="dash-firm__head" aria-expanded={expanded} aria-label={t('dash.prop.expand', { firm })} onClick={onToggle}>
        <span className="dash-firm__logo" aria-hidden="true">{initials(firm)}</span>
        <span className="dash-firm__name"><b>{firm}</b><span className="n-mut n-small">{t('dash.prop.accounts', { count: totals.count })}</span></span>
        <span className="dash-firm__kpis">
          <span><span className="n-mut n-small">{t('dash.prop.net')}</span><b className={tone(totals.net)}><CountUp value={totals.net} format={fmtMoney} index={index} /></b></span>
          <span><span className="n-mut n-small">{t('dash.prop.payouts')}</span><b><CountUp value={totals.payouts} format={plain} index={index} /></b></span>
          <span><span className="n-mut n-small">{t('dash.prop.roi')}</span><b className={tone(totals.roi)}><CountUp value={totals.roi} format={n => `${Math.round(n)}%`} index={index} /></b></span>
        </span>
        <Icon name="chevron" className={`n-icon dash-firm__chev${expanded ? ' is-open' : ''}`} />
      </button>
      {expanded && (
        <div className="dash-accts">
          {accounts.map(a => <AccountTile key={a.id} account={a} payout={payouts.get(a.id)} index={index} trades={inPhase(trades, a)} onOpen={() => onOpen(a.id)} />)}
        </div>
      )}
    </div>
  );
}

function AccountTile({ account: a, trades, payout, index, onOpen }: { account: PropFirmAccount; trades: Trade[]; payout?: PayoutStatus; index: number; onOpen: () => void }) {
  const { t } = useTranslation();
  const st = computeAccountStatus(a, trades);
  const low = st.ddBufferPct < 0.3;
  return (
    <button type="button" className="dash-acct" onClick={onOpen} aria-label={`${t('dash.prop.open')}: ${a.firm} ${sizeK(a.accountSize)}`}>
      <span className="n-sp"><b style={{ fontSize: 16 }}>{sizeK(a.accountSize)}</b><span className="n-tag">{t(`dash.prop.phase.${a.phase}`)}</span></span>
      <span className="n-sp n-small"><span className="n-mut">{t('dash.prop.toTarget')}</span><b>{fmtMoney(st.pnl)} / {plain(a.profitTarget)}</b></span>
      <Bar pct={st.progressPct * 100} index={index} />
      <span className="n-sp n-small"><span className="n-mut">{t('dash.prop.ddRoom')}</span><b className={low ? 'n-neg' : undefined}>{plain(Math.max(0, st.ddBuffer))}</b></span>
      <Bar pct={st.ddBufferPct * 100} negative={low} index={index} />
      {payout && <span className="dash-acct__pay" data-state={payout.state}><Icon name="money" size={16} />{payoutText(t, payout)}</span>}
      <span className="n-mut n-small">{t('dash.prop.meta', { trades: st.tradeCount, days: daysSince(a.purchaseDate) })}</span>
    </button>
  );
}
