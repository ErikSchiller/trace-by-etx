import { useRef, useState } from 'react';
import { useTranslation } from '../i18n/i18n';
import { localDateKey } from '../utils/dates';
import { parseCSV } from '../utils/export';
import { useTradeStore, type NewTradeInput } from '../store/tradeStore';
import { useToast } from './UI/ToastProvider';
import { Btn } from './noche/ui';
import { Icon } from './noche/icons';

const CSV_TEMPLATE = 'Fecha,Hora,Activo,Dirección,Entrada,Salida,Tamaño,PnL Neto,PnL Bruto,Comisión,R:R Real,Setup,Sesión,Estado emocional,Según plan,Tipo salida,Errores,Razón entrada,Notas post-trade\n2026-06-01,09:30,NQ,LONG,18000,18040,2,76,80,4,1.9,Breakout,new_york,3,Sí,manual,,,';

/** Downloads an example CSV with the columns the importer understands. */
export function downloadCsvTemplate() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
  a.download = 'trace_plantilla.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Pick or drop a CSV, see how many trades it holds, then confirm. */
export function CsvImport() {
  const { t } = useTranslation();
  const { push } = useToast();
  const addTrade = useTradeStore(s => s.addTrade);
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState<Partial<NewTradeInput>[] | null>(null);
  const [importing, setImporting] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files?.[0]) return;
    try {
      const valid = (await parseCSV(files[0])).filter(r => r.asset && r.entryPrice && r.exitPrice);
      if (valid.length) setPreview(valid as Partial<NewTradeInput>[]); else push({ kind: 'error', text: t('brk.bad') });
    } catch { push({ kind: 'error', text: t('brk.err') }); }
  };
  const doImport = () => {
    if (!preview) return;
    setImporting(true);
    let count = 0;
    for (const r of preview) {
      try {
        addTrade({
          date: r.date || localDateKey(), time: r.time || '00:00',
          asset: (r.asset || '').toUpperCase(), direction: r.direction === 'short' ? 'short' : 'long',
          entryPrice: r.entryPrice || 0, exitPrice: r.exitPrice || 0, stopLoss: 0, takeProfit: 0,
          positionSize: r.positionSize || 1, commission: r.commission || 0, multiplier: 1,
          session: 'new_york', setup: r.setup || '', emotionalState: 3, isPlanBased: false, exitType: 'manual', errorTags: [],
          entryReason: r.entryReason || '', postTradeNotes: r.postTradeNotes || '', screenshots: [], inputMode: 'calculated',
        });
        count += 1;
      } catch { /* skip bad row */ }
    }
    setImporting(false);
    setPreview(null);
    push({ kind: 'success', text: t('brk.ok', { count }) });
  };

  return (
    <>
      {preview ? (
        <div className="n-inner n-drop" role="status">
          <b>{t('brk.will', { count: preview.length })}</b>
          <div className="n-drop__go"><Btn variant="ghost" onClick={() => setPreview(null)}>{t('lbl.cancel')}</Btn><Btn disabled={importing} onClick={doImport}>{t(importing ? 'brk.going' : 'brk.go')}</Btn></div>
        </div>
      ) : (
        <button type="button" className="n-inner n-drop" data-over={over || undefined} onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}>
          <Icon name="plus" size={24} /><span>{t('brk.drop')}</span>
        </button>
      )}
      <input ref={fileRef} type="file" accept=".csv" hidden onChange={e => { onFiles(e.target.files); e.target.value = ''; }} />
    </>
  );
}
