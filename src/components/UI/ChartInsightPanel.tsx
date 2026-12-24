import { useTranslation } from '../../i18n/i18n';
import { useInsightPanel } from '../../store/insightPanelStore';
import { useUserTrades } from '../../store/tradeStore';
import { Modal } from '../noche/ui';
import { InsightBody } from './InsightBody';

/** Insight modal for the charts outside Reports (Reports docks its own). */
export function ChartInsightPanel() {
  const { t } = useTranslation();
  const { isOpen, context, docked, close } = useInsightPanel();
  const trades = useUserTrades();
  if (docked) return null;
  return (
    <Modal open={isOpen} onClose={close} label={t('rep.panel')} width={480}>
      {context && <InsightBody context={context} trades={trades} onClose={close} />}
    </Modal>
  );
}

export default ChartInsightPanel;
