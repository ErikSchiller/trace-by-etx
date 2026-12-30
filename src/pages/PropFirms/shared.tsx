import { useTranslation } from '../../i18n/i18n';
import { currentPhase, type PhaseType, type PropFirmAccount } from '../../store/propFirmStore';
import { maskMoney, maskSize } from '../../store/privacyStore';
import { fmtMoney } from '../Dashboard/format';

/** Prop firm amounts are always in dollars, as the firms charge them. */
export const signed = (n: number) => (Math.round(n) === 0 ? maskMoney('$0') : fmtMoney(n));
export const plain = (n: number) => (n < 0 ? '-' : '') + fmtMoney(Math.abs(n)).slice(1);
export const sizeK = (n: number) => maskSize(`$${Math.round(n / 1000)}K`);
export const accountName = (a: PropFirmAccount) => `${a.firm} ${Math.round(a.accountSize / 1000)}K`;

/** Phase 1 → Phase 2 → Funded. One-step accounts that got funded skip Phase 2. */
export function Stepper({ account: a }: { account: PropFirmAccount }) {
  const { t } = useTranslation();
  const waiting = a.phase === 'passed_pending';
  const cur: PhaseType = waiting ? 'funded' : a.phase === 'funded' || a.phase === 'eval_p1' || a.phase === 'eval_p2' ? a.phase : currentPhase(a)?.type ?? 'eval_p1';
  const twoSteps = cur !== 'funded' || a.phases.some(p => p.type === 'eval_p2');
  const steps: PhaseType[] = twoSteps ? ['eval_p1', 'eval_p2', 'funded'] : ['eval_p1', 'funded'];
  const at = steps.indexOf(cur);
  return (
    <ol className="pf-steps" aria-label={t('pf.stepAria', { v: t(waiting ? 'dash.prop.phase.passed_pending' : `pf.step.${cur}`) })}>
      {steps.map((s, i) => (
        <li key={s} data-state={i < at ? 'done' : i === at ? (waiting ? 'wait' : 'now') : undefined}><i aria-hidden="true" />{t(`pf.step.${s}`)}</li>
      ))}
    </ol>
  );
}
