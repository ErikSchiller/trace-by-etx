import type { TFunction } from 'i18next';
import { useTranslation } from '../../i18n/i18n';
import type { TraceBreakdown, TraceDimension } from '../../utils/traceScore';
import { Bar, Modal, ModalHead } from '../noche/ui';
import './dialogs.css';

/** Two of the values come from traceScore as Spanish phrases; keep their numbers. */
function valueText(t: TFunction, d: TraceDimension) {
  const nums = d.valueLabel.match(/\d+%?/g) ?? [];
  if (d.key === 'consistency' && nums.length) return t('ts.bestDay', { n: nums[0] });
  if (d.key === 'habit') return t('ts.habit', { a: nums[0] ?? '0%', b: nums[1] ?? 0 });
  return d.valueLabel;
}

export function TraceScoreModal({ open, onClose, breakdown }: { open: boolean; onClose: () => void; breakdown: TraceBreakdown }) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onClose} label={t('ts.title')} width={680} className="n-modal--tall">
      <ModalHead title={t('ts.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body">
        <p className="n-mut-card">{t('ts.sub')}</p>
        {breakdown.dims.map((d, i) => (
          <section key={d.key} className="dlg-dim">
            <div className="n-sp"><h3 className="n-card-title">{t(`ts.d.${d.key}.0`)}</h3><b>{d.score.toFixed(1)} <span className="n-mut-card">/ {d.max}</span></b></div>
            <Bar pct={(d.score / d.max) * 100} index={i} />
            <p>{t(`ts.d.${d.key}.1`)}</p>
            <p className="n-mut-card">{t('ts.now')}: <b>{valueText(t, d)}</b></p>
            <p className="n-inner"><b className="n-pos">{t('ts.tip')}</b> {t(`ts.d.${d.key}.2`)}</p>
          </section>
        ))}
      </div>
      <div className="n-modal__foot dlg-total"><span className="n-mut-card">{t('ts.total')}</span><b>{breakdown.total} / 100</b><span className="n-tag">{t(`dash.score.grade.${breakdown.grade.label}`, { defaultValue: breakdown.grade.label })}</span></div>
    </Modal>
  );
}

export default TraceScoreModal;
