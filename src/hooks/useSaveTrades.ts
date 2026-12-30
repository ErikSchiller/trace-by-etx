import { useCallback } from 'react';
import { useTranslation } from '../i18n/i18n';
import { useTradeStore, type NewTradeInput, type Trade } from '../store/tradeStore';
import { useUserAccounts } from '../store/propFirmStore';
import { useSettingsStore } from '../store/settingsStore';
import { useToast } from '../components/UI/ToastProvider';
import { usePlan } from './usePlan';
import { localDateKey } from '../utils/dates';
import { playSound } from '../utils/sounds';
import { checkTradeMilestones } from '../utils/milestones';

type Input = Omit<NewTradeInput, 'accountId' | 'accountPhaseId' | 'groupId' | 'isMultiAccount'>;

/** The one way new trades are saved, for the full form and the quick log: one
 *  trade per chosen account, sharing a group when there are several, with the
 *  same sound, milestones and warnings afterwards. */
export function useSaveTrades() {
  const { t } = useTranslation();
  const { push } = useToast();
  const { isFree } = usePlan();
  const addTrade = useTradeStore(s => s.addTrade);
  const accounts = useUserAccounts();
  const dailyLossLimit = useSettingsStore(s => s.dailyLossLimit);

  return useCallback((input: Input, accountIds: string[]): Trade[] => {
    // Each account links the trade to its CURRENT phase (eval vs funded).
    const phaseIdFor = (id?: string) => (id ? accounts.find(a => a.id === id)?.currentPhaseId : undefined);
    const isMultiAccount = accountIds.length > 1;
    const groupId = isMultiAccount ? crypto.randomUUID() : undefined;
    const targets: (string | undefined)[] = accountIds.length ? accountIds : [undefined];
    const created = targets.map(id => addTrade({ ...input, accountId: id, accountPhaseId: phaseIdFor(id), groupId, isMultiAccount }));

    const { pnl } = created[0];
    if (pnl > 0) playSound('positive');
    else if (pnl < 0) playSound('alert');
    checkTradeMilestones();

    setTimeout(() => {
      const all = useTradeStore.getState().trades, today = localDateKey();
      if (all.filter(x => x.date === today).reduce((s, x) => s + x.pnl, 0) <= -dailyLossLimit) push({ kind: 'error', text: t('tm.e.lossLimit') });
      if (isFree && all.filter(x => x.date.startsWith(today.slice(0, 7))).length >= 30) push({ kind: 'error', text: t('tm.e.month') });
    }, 0);
    return created;
  }, [accounts, addTrade, dailyLossLimit, isFree, push, t]);
}
