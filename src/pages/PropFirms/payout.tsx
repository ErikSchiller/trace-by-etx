import { useEffect } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from '../../i18n/i18n';
import { shortDate } from '../../i18n/labels';
import { useUserAccounts, type PayoutRequirement, type PayoutStatus, type PropFirmAccount } from '../../store/propFirmStore';
import { celebrate, markMilestone } from '../../utils/celebrate';
import { useToast } from '../../components/UI/ToastProvider';
import { Bar, Btn, Card, Check, EmptyState } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { missingText, payoutText, usePayouts } from './payoutText';
import { accountName, plain } from './shared';

/** The line on an account card. Without rules it opens the form. */
export function PayoutLine({ status, onRules }: { status: PayoutStatus; onRules: () => void }) {
  const { t } = useTranslation();
  if (status.state === 'no_rules') return <button type="button" className="n-link pf-po__add" onClick={onRules}><Icon name="money" />{payoutText(t, status)}</button>;
  return (
    <div className="n-inner pf-po" data-ready={status.state === 'ready' || undefined}>
      <Icon name="money" /><p><b>{payoutText(t, status)}</b><span className="n-mut-card n-small">{t('pf.po.note')}</span></p>
    </div>
  );
}

/** What each requirement shows: how far it is, in its own unit. */
function progress(t: TFunction, r: PayoutRequirement): { value: string; pct: number } {
  if (r.kind === 'fundedDate') return { value: '—', pct: 0 };
  if (r.kind === 'consistency') {
    const p = (n: number) => `${Math.round(n * 10) / 10}%`;
    return { value: t('pf.po.max', { have: r.have === null ? '—' : p(r.have), need: p(r.need) }), pct: r.have ? Math.min(100, (r.need / r.have) * 100) : 0 };
  }
  const days = r.kind === 'winningDays' || r.kind === 'tradingDays', have = r.have ?? 0;
  const f = (n: number) => (days ? String(n) : plain(n));
  return { value: r.need > 0 ? `${f(have)} / ${f(r.need)}` : f(have), pct: r.need > 0 ? (have / r.need) * 100 : have > 0 ? 100 : 0 };
}

/** "Next payout" on the account page. */
export function PayoutCard({ status: s, index, onRules, onPayout }: { status: PayoutStatus; index: number; onRules: () => void; onPayout: () => void }) {
  const { t } = useTranslation();
  if (s.state === 'no_rules') {
    return <Card index={index} as="section" aria-label={t('pf.po.title')}><h2 className="n-card-title">{t('pf.po.title')}</h2><EmptyState icon={<Icon name="money" size={24} />} title={t('pf.po.none')} text={t('pf.po.noneText')} action={<Btn onClick={onRules}>{t('pf.po.add')}</Btn>} /></Card>;
  }
  const ready = s.state === 'ready';
  return (
    <Card index={index} as="section" aria-label={t('pf.po.title')} className="pf-next">
      <div className="pf-next__sum">
        <h2 className="n-card-title">{t('pf.po.title')}</h2>
        <p className="n-mut">{t(ready ? 'pf.po.available' : 'pf.po.notYet')}</p>
        {ready ? <b className="n-big n-pos"><CountUp value={Math.floor(s.amount)} format={plain} index={index} /></b> : <b className="pf-next__miss">{payoutText(t, s)}</b>}
        <div className="pf-next__acts"><Btn variant={ready ? undefined : 'ghost'} onClick={onPayout}>{t('pf.menu.payout')}</Btn><Btn variant="ghost" onClick={onRules}>{t('pf.po.edit')}</Btn></div>
      </div>
      <ul className="pf-reqs">
        {s.requirements.map((r, i) => {
          const { value, pct } = progress(t, r);
          return (
            <li key={r.kind}>
              <Check on={r.met} />
              <div><div className="n-sp"><span>{t(`pf.po.req.${r.kind === 'profit' && r.need > 0 ? 'cushion' : r.kind}`)}</span><b>{value}</b></div>{r.kind !== 'fundedDate' && <Bar pct={r.met ? 100 : Math.min(99, pct)} index={index + i} />}{!r.met && <span className="n-mut n-small">{missingText(t, r)}</span>}</div>
            </li>
          );
        })}
      </ul>
      <p className="n-mut n-small pf-next__note">{s.cycleStart && `${t('pf.po.cycle', { date: shortDate(s.cycleStart) })}. `}{t('pf.po.note')}</p>
    </Card>
  );
}

/** Celebrates once per account and payout cycle, wherever the user is when it happens. */
export function PayoutWatcher() {
  const { t } = useTranslation();
  const { push } = useToast();
  const accounts = useUserAccounts();
  const payouts = usePayouts();
  useEffect(() => {
    const fresh = accounts.filter((a: PropFirmAccount) => { const s = payouts.get(a.id); return s?.state === 'ready' && markMilestone(`payout_ready_${a.id}_${s.cycleStart}`); });
    if (!fresh.length) return;
    celebrate('normal');
    push({ kind: 'success', text: fresh.length === 1 ? t('pf.po.now', { name: accountName(fresh[0]) }) : t('pf.po.nowMany', { count: fresh.length }) });
  }, [accounts, payouts, push, t]);
  return null;
}
