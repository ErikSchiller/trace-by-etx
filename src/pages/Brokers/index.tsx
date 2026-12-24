import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { ProLock } from '../../components/UI/ProLock';
import { useToast } from '../../components/UI/ToastProvider';
import { CsvImport, downloadCsvTemplate } from '../../components/CsvImport';
import { Btn, Card, CardHeader, EmptyState } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import './brokers.css';

const BROKERS = ['Tradovate', 'TopStep', 'Apex', 'Rithmic', 'NinjaTrader', 'Lucid', 'MetaTrader 5', 'Interactive Brokers'];
const WAIT_KEY = 'trace_broker_waitlist';

export default function Brokers() {
  const { t } = useTranslation();
  const { push } = useToast();
  const [waitlist, setWaitlist] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(WAIT_KEY) || '[]'); } catch { return []; } });

  const notify = (name: string) => {
    const next = [...new Set([...waitlist, name])];
    setWaitlist(next);
    localStorage.setItem(WAIT_KEY, JSON.stringify(next));
    push({ kind: 'success', text: t('brk.joinedOk') });
  };
  return (
    <ProLock feature={t('brk.lock')} description={t('brk.lockText')}>
      <div className="n-grid brk">
        <Card as="section" span={5} index={1} aria-label={t('brk.conn')}>
          <CardHeader title={t('brk.conn')} />
          <EmptyState icon={<Icon name="brokers" size={24} />} title={t('brk.connT')} text={t('brk.connD')} />
        </Card>
        <Card as="section" span={7} index={2} aria-label={t('brk.imp')}>
          <CardHeader title={t('brk.imp')} aside={<button type="button" className="n-link" onClick={() => { downloadCsvTemplate(); push({ kind: 'success', text: t('brk.tplOk') }); }}>{t('brk.tpl')}</button>} />
          <p className="n-mut-card">{t('brk.impD')}</p>
          <CsvImport />
        </Card>
        <Card as="section" span={12} index={3} aria-label={t('brk.avail')}>
          <CardHeader title={t('brk.avail')} aside={<span className="n-tag">{t('brk.soon')}</span>} />
          <ul className="brk-list">
            {BROKERS.map(b => {
              const joined = waitlist.includes(b);
              return <li key={b}><div><b>{b}</b><span className="n-mut-card n-small">{(t('brk.d', { returnObjects: true }) as unknown as Record<string, string>)[b]}</span></div><Btn variant="ghost" size="sm" disabled={joined} aria-label={`${t(joined ? 'brk.joined' : 'brk.notify')}: ${b}`} onClick={() => notify(b)}>{t(joined ? 'brk.joined' : 'brk.notify')}</Btn></li>;
            })}
          </ul>
        </Card>
      </div>
    </ProLock>
  );
}
