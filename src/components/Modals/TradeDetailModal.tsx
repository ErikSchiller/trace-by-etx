import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { errorLabel, sessionLabel, shortDate } from '../../i18n/labels';
import { useTradeStore, useUserTrades, type Trade } from '../../store/tradeStore';
import { useUserAccounts, getActiveAccounts } from '../../store/propFirmStore';
import { useSettingsStore } from '../../store/settingsStore';
import { fmtExact } from '../../pages/Dashboard/format';
import { strategyPath } from '../../hooks/useStrategies';
import { useToast } from '../UI/ToastProvider';
import { ConfirmDialog } from '../UI/ConfirmDialog';
import { ImageLightbox } from '../UI/ImageLightbox';
import { Btn, Check, Modal, ModalHead } from '../noche/ui';
import { DirTag, ResultTag } from '../noche/trade';
import { AddTradeModal } from './AddTradeModal';
import './trade-modals.css';

export function TradeDetailModal({ trade, onClose }: { trade: Trade | null; onClose: () => void }) {
  // Keep the last trade on screen while the modal leaves.
  const [last, setLast] = useState(trade);
  if (trade && trade !== last) setLast(trade);
  const shown = trade ?? last;
  return shown ? <Detail key={shown.id} trade={shown} open={!!trade} onClose={onClose} /> : null;
}

function Detail({ trade, open, onClose }: { trade: Trade; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const deleteTrade = useTradeStore(s => s.deleteTrade);
  const deleteGroup = useTradeStore(s => s.deleteGroup);
  const updateTrade = useTradeStore(s => s.updateTrade);
  const addTrade = useTradeStore(s => s.addTrade);
  const allTrades = useUserTrades();
  const accounts = useUserAccounts();
  const sym = useSettingsStore(s => s.currencySymbol);
  const { push } = useToast();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteScope, setDeleteScope] = useState<'one' | 'group'>('one');
  const [copyOpen, setCopyOpen] = useState(false);
  const [copySel, setCopySel] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState({ open: false, index: 0 });

  const group = useMemo(() => (trade.groupId ? allTrades.filter(x => x.groupId === trade.groupId) : []), [trade.groupId, allTrades]);
  const firmOf = (id?: string) => accounts.find(a => a.id === id)?.firm;
  const grouped = group.length > 1;
  const used = new Set(group.length ? group.map(m => m.accountId) : [trade.accountId]);
  const copyTargets = getActiveAccounts(accounts).filter(a => !used.has(a.id));
  const direct = trade.inputMode === 'direct';
  const money = (n: number) => fmtExact(n, sym);
  const signed = (n: number) => `${n >= 0 ? '+' : '-'}${money(n)}`;

  const doDelete = () => {
    if (grouped && deleteScope === 'group') { deleteGroup(trade.groupId!); push({ kind: 'success', text: t('det.deletedGroup', { n: group.length }) }); }
    else deleteTrade(trade.id); // the undo toast confirms it
    setConfirmDelete(false);
    onClose();
  };
  const doCopy = () => {
    if (!copySel.length) return;
    let gid = trade.groupId;
    if (!gid) { gid = crypto.randomUUID(); updateTrade(trade.id, { groupId: gid, isMultiAccount: true }); }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, userId, createdAt, pnl, grossPnl, plannedRR, realRR, accountPhaseId, ...rest } = trade;
    copySel.forEach(acc => addTrade({ ...rest, accountId: acc, accountPhaseId: accounts.find(a => a.id === acc)?.currentPhaseId, groupId: gid, isMultiAccount: true, directPnl: direct ? trade.pnl : undefined }));
    push({ kind: 'success', text: t('det.copied', { count: copySel.length }) });
    setCopyOpen(false); setCopySel([]); onClose();
  };

  const rows: [string, ReactNode][] = [
    [t('det.date'), `${shortDate(trade.date)}, ${trade.time}`],
    [t('det.session'), sessionLabel(t, trade.session)],
    [t('det.rr'), trade.realRR.toFixed(2)],
    [t('det.prr'), trade.plannedRR.toFixed(2)],
    [t('det.entry'), direct ? '—' : trade.entryPrice.toLocaleString('en-US')],
    [t('det.exit'), direct ? '—' : trade.exitPrice.toLocaleString('en-US')],
    [t('det.size'), direct ? '—' : trade.positionSize],
    [t('det.sltp'), direct ? '—' : `${trade.stopLoss} / ${trade.takeProfit}`],
    [t('det.fees'), money(trade.commission)],
    [t('det.exitType'), trade.needsDetails ? '—' : t(`lbl.exit.${trade.exitType}`, { defaultValue: trade.exitType })],
    [t('det.setup'), trade.setup?.trim() ? <Link className="td-link" to={strategyPath(trade.setup)} onClick={onClose}>{trade.setup}</Link> : '—'],
    [t('det.mood'), trade.needsDetails ? '—' : t(`lbl.mood.${trade.emotionalState}`)],
    [t('det.plan'), trade.needsDetails ? '—' : t(trade.isPlanBased ? 'tm.planYes' : 'tm.planNo')],
  ];
  const texts: [string, string | undefined][] = [[t('det.quick'), trade.quickNote], [t('det.reason'), trade.entryReason], [t('det.post'), trade.postTradeNotes]];
  const firm = firmOf(trade.accountId);

  return (
    <>
      <Modal open={open} onClose={onClose} label={`${trade.asset} ${signed(trade.pnl)}`} width={680} className="n-modal--tall">
        <ModalHead title={trade.asset} onClose={onClose} closeLabel={t('lbl.close')}>
          <DirTag direction={trade.direction} /><ResultTag pnl={trade.pnl} />
          {firm && <span className="n-tag">{firm}</span>}
          {grouped && <span className="n-tag">{t('det.inAccounts', { n: group.length, firms: group.map(m => firmOf(m.accountId) ?? t('lbl.noAccount')).join(', ') })}</span>}
        </ModalHead>
        <div className="n-modal__body">
          <div className={`n-big td-pnl ${trade.pnl >= 0 ? 'n-pos' : 'n-neg'}`}>{signed(trade.pnl)}</div>
          {trade.needsDetails && <p className="n-mut-card n-small td-need">{t('ql.need')}</p>}
          <dl className="td-grid">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {trade.errorTags.length > 0 && (
            <div className="td-block"><h3>{t('tm.errors')}</h3><div className="n-chips">{trade.errorTags.map(x => <span key={x} className="n-tag" data-tone="loss">{errorLabel(t, x)}</span>)}</div></div>
          )}
          {texts.map(([k, v]) => v && <div key={k} className="td-block"><h3>{k}</h3><p>{v}</p></div>)}
          {trade.screenshots.length > 0 && (
            <div className="td-block">
              <h3>{t('tm.shots')}</h3>
              <div className="td-shots">
                {trade.screenshots.map((src, i) => <div key={i} className="tm-shot"><button type="button" aria-label={t('tm.viewShot', { n: i + 1 })} onClick={() => setLightbox({ open: true, index: i })}><img src={src} alt="" /></button></div>)}
              </div>
            </div>
          )}
        </div>
        <div className="n-modal__foot td-actions">
          <Btn className="td-del" onClick={() => { setDeleteScope('one'); setConfirmDelete(true); }}>{t('lbl.delete')}</Btn>
          {copyTargets.length > 0 && <Btn variant="ghost" onClick={() => { setCopySel([]); setCopyOpen(true); }}>{t('det.copy')}</Btn>}
          <Btn variant="ghost" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('trace:open-pnl-card', { detail: { tradeId: trade.id } })); }}>{t('det.share')}</Btn>
          <Btn variant="ghost" onClick={() => { onClose(); navigate(`/replay?trade=${trade.id}`); }}>{t('det.replay')}</Btn>
          <Btn data-autofocus onClick={() => setEditOpen(true)}>{t(trade.needsDetails ? 'ql.complete' : 'lbl.edit')}</Btn>
        </div>
      </Modal>

      <ImageLightbox images={trade.screenshots} initialIndex={lightbox.index} isOpen={lightbox.open} onClose={() => setLightbox(l => ({ ...l, open: false }))}
        caption={`${trade.asset} ${t(`lbl.dir.${trade.direction}`)}, ${shortDate(trade.date)}`} tradeId={trade.id} />
      <AddTradeModal open={editOpen} onClose={() => setEditOpen(false)} mode="edit" tradeId={trade.id} />

      <ConfirmDialog open={confirmDelete && !grouped} title={t('det.askTitle')} description={t('det.askText')} confirmText={t('lbl.delete')} destructive onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
      <Modal open={confirmDelete && grouped} onClose={() => setConfirmDelete(false)} label={t('det.groupTitle')} width={420}>
        <h2 className="n-card-title">{t('det.groupTitle')}</h2>
        <p className="n-mut-card" style={{ margin: '8px 0 0' }}>{t('det.groupText')}</p>
        <div className="td-choices" role="radiogroup" aria-label={t('det.groupText')}>
          {(['one', 'group'] as const).map(s => <button key={s} type="button" role="radio" aria-checked={deleteScope === s} className="td-choice" onClick={() => setDeleteScope(s)}><Check on={deleteScope === s} />{s === 'one' ? t('det.onlyThis') : t('det.wholeGroup', { n: group.length })}</button>)}
        </div>
        <div className="n-modal__foot"><Btn variant="ghost" onClick={() => setConfirmDelete(false)}>{t('lbl.cancel')}</Btn><Btn variant="danger" onClick={doDelete}>{t('lbl.delete')}</Btn></div>
      </Modal>
      <Modal open={copyOpen} onClose={() => setCopyOpen(false)} label={t('det.copyTitle')} width={420}>
        <h2 className="n-card-title">{t('det.copyTitle')}</h2>
        <p className="n-mut-card" style={{ margin: '8px 0 0' }}>{t('det.copyText')}</p>
        <div className="td-choices">
          {copyTargets.map(a => {
            const on = copySel.includes(a.id);
            return <button key={a.id} type="button" aria-pressed={on} className="td-choice" onClick={() => setCopySel(s => (on ? s.filter(x => x !== a.id) : [...s, a.id]))}><Check on={on} />{a.firm} {Math.round(a.accountSize / 1000)}K</button>;
          })}
        </div>
        <div className="n-modal__foot"><Btn variant="ghost" onClick={() => setCopyOpen(false)}>{t('lbl.cancel')}</Btn><Btn disabled={!copySel.length} onClick={doCopy}>{t('det.copyDo')}</Btn></div>
      </Modal>
    </>
  );
}

export default TradeDetailModal;
