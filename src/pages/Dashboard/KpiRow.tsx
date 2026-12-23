import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { Card, Ring } from '../../components/noche/ui';
import { CountUp } from '../../components/noche/motion';
import type { DeltaResult } from './format';

export interface Kpi {
  id: string;
  label: string;
  /** null = no data yet. */
  value: number | null;
  format?: (n: number) => string;
  /** 0..100: draws a ring beside the number. */
  ring?: number;
  sub?: ReactNode;
  delta?: DeltaResult | null;
}

export function DeltaText({ res, label }: { res: DeltaResult | null | undefined; label: string }) {
  const { t } = useTranslation();
  if (!res) return <span className="n-small n-mut">{t('dash.noPrev')}</span>;
  return <span className={`n-small ${res.positive ? 'n-pos' : 'n-neg'}`}>{t('dash.vs', { delta: res.text, label })}</span>;
}

export function KpiRow({ kpis, index, compareLabel }: { kpis: Kpi[]; index: number; compareLabel?: string | null }) {
  return (
    <div className="dash-kpis">
      {kpis.map((k, i) => (
        <Card key={k.id} index={index + i} className="dash-kpi">
          {k.ring !== undefined && <Ring value={k.ring} />}
          <div className="dash-kpi__body">
            <div className="n-big dash-kpi__n">{k.value === null || !k.format ? '—' : <CountUp value={k.value} format={k.format} index={index + i} />}</div>
            <div className="n-small">{k.label}</div>
            {k.sub && <div className="n-mut dash-kpi__sub">{k.sub}</div>}
            {compareLabel && <DeltaText res={k.delta} label={compareLabel} />}
          </div>
        </Card>
      ))}
    </div>
  );
}
