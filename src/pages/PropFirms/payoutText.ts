import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import { localDateKey } from '../../utils/dates';
import { computePayoutStatus, useUserAccounts, type PayoutRequirement, type PayoutStatus } from '../../store/propFirmStore';
import { useUserTrades } from '../../store/tradeStore';
import { plain } from './shared';

/** Status of every funded account, always with all its trades (no date or search filters). */
export function usePayouts(): Map<string, PayoutStatus> {
  const accounts = useUserAccounts();
  const trades = useUserTrades();
  const today = localDateKey();
  return useMemo(() => new Map(accounts.flatMap(a => { const s = computePayoutStatus(a, trades, today); return s ? [[a.id, s] as const] : []; })), [accounts, trades, today]);
}

/** The one thing to do about a requirement that is not met. */
export function missingText(t: TFunction, r: PayoutRequirement): string {
  const v = plain(Math.ceil(r.missing)), have = r.have ?? 0;
  switch (r.kind) {
    case 'profit':
      if (have < 0) return t('pf.po.miss.profit', { v: plain(Math.ceil(-have)) });
      return have === 0 || r.missing === 0 ? t('pf.po.miss.profitZero') : t('pf.po.miss.cushion', { v });
    case 'winningDays': case 'tradingDays': return t(`pf.po.miss.${r.kind}`, { count: r.missing });
    case 'consistency': return r.missing > 0 && r.have !== null ? t('pf.po.miss.consistency', { v }) : t('pf.po.miss.noCycle');
    default: return t(`pf.po.miss.${r.kind}`, { v });
  }
}

/** "Ready for payout · about $1,240", or the most important thing missing. */
export function payoutText(t: TFunction, s: PayoutStatus): string {
  if (s.state === 'no_rules') return t('pf.po.none');
  if (s.state === 'ready') return `${t('pf.po.ready')} · ${t('pf.po.about', { v: plain(Math.floor(s.amount)) })}`;
  const rest = s.pending.length - 1;
  return `${missingText(t, s.pending[0])}${rest > 0 ? ` ${t('pf.po.more', { count: rest })}` : ''}`;
}
