import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** "Hide PnL": covers every amount of money so the screen can be recorded. */
interface PrivacyStore { hidden: boolean; toggle: () => void }
export const usePrivacy = create<PrivacyStore>()(
  persist(set => ({ hidden: false, toggle: () => set(s => ({ hidden: !s.hidden })) }), { name: 'trace-privacy' }),
);

export const moneyHidden = () => usePrivacy.getState().hidden;
const DOTS = '••••';
/** Every amount goes through here after being formatted. The sign and the
 *  currency stay, the figure goes: "+€1,240" → "+€••••". */
export const maskMoney = (text: string, dots = DOTS) => (moneyHidden() ? text.replace(/\d(?:[\d.,]*\d)?K?/, dots) : text);
/** For names such as "TopStep $50K": the size is what tells accounts apart, so only the $ goes. */
export const maskSize = (text: string) => (moneyHidden() ? text.replace(/[$€£](?=\d)/g, '') : text);
