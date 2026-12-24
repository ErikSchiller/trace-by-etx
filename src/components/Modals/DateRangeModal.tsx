import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { shortDate } from '../../i18n/labels';
import { useUserTrades } from '../../store/tradeStore';
import { useDateRangeStore, resolveRange, type DatePreset } from '../../store/dateRangeStore';
import { parseDateKey } from '../../utils/dates';
import { useToast } from '../UI/ToastProvider';
import { Btn, Input, Modal, ModalHead } from '../noche/ui';
import './trade-modals.css';

const PRESETS: DatePreset[] = ['today', 'yesterday', 'this_week', 'this_month', 'last_30', 'last_90', 'this_year', 'all', 'custom'];
const daysBetween = (from: string, to: string) => Math.round((parseDateKey(to).getTime() - parseDateKey(from).getTime()) / 86400000) + 1;

export function DateRangeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const allTrades = useUserTrades();
  const store = useDateRangeStore();
  const { push } = useToast();
  const [draft, setDraft] = useState<{ preset: DatePreset; from: string | null; to: string | null }>(() => ({ preset: store.preset, from: store.from, to: store.to }));
  useEffect(() => { if (open) setDraft({ preset: store.preset, from: store.from, to: store.to }); }, [open]); // eslint-disable-line

  const range = useMemo(() => resolveRange(draft), [draft]);
  const count = useMemo(() => (range ? allTrades.filter(x => x.date >= range.from && x.date <= range.to).length : allTrades.length), [range, allTrades]);
  const incomplete = draft.preset === 'custom' && !range;

  const apply = () => {
    if (draft.preset === 'custom') store.setCustom(draft.from, draft.to);
    else store.setPreset(draft.preset);
    push({ kind: 'success', text: t('range.applied') });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} label={t('range.title')} width={520} className="n-modal--tall">
      <ModalHead title={t('range.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-modal__body tm-form">
        <div className="n-chips" role="group" aria-label={t('range.title')}>
          {PRESETS.map(p => <button key={p} type="button" className="n-chip" aria-pressed={draft.preset === p} onClick={() => setDraft(d => ({ ...d, preset: p }))}>{t(`range.p.${p}`)}</button>)}
        </div>
        {draft.preset === 'custom' && (
          <div className="tm-row">
            <div><Input label={t('range.from')} type="date" value={draft.from ?? ''} max={draft.to ?? undefined} onChange={e => setDraft(d => ({ ...d, from: e.target.value || null }))} /></div>
            <div><Input label={t('range.to')} type="date" value={draft.to ?? ''} min={draft.from ?? undefined} onChange={e => setDraft(d => ({ ...d, to: e.target.value || null }))} /></div>
          </div>
        )}
        <div className="n-inner" style={{ padding: 16 }} aria-live="polite">
          <p className="n-card-title" style={{ margin: 0 }}>
            {incomplete ? t('range.pick') : !range ? t('range.p.all') : range.from === range.to ? shortDate(range.from) : `${shortDate(range.from)} – ${shortDate(range.to)}`}
          </p>
          {!incomplete && <p className="n-mut-card n-small" style={{ margin: '4px 0 0' }}>{[range && t('range.days', { count: daysBetween(range.from, range.to) }), t('range.trades', { count })].filter(Boolean).join(' · ')}</p>}
        </div>
      </div>
      <div className="n-modal__foot">
        <button type="button" className="n-link tm-foot-link" onClick={() => { store.reset(); setDraft({ preset: 'all', from: null, to: null }); }}>{t('range.reset')}</button>
        <Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn>
        <Btn onClick={apply}>{t('range.apply')}</Btn>
      </div>
    </Modal>
  );
}

export default DateRangeModal;
