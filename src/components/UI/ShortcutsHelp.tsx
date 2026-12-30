import { useTranslation } from '../../i18n/i18n';
import { modKey } from '../../utils/platform';
import { Modal, ModalHead } from '../noche/ui';
import '../Modals/dialogs.css';

const SHORTCUTS: [keys: string, id: string][] = [['K', 'find'], ['N', 'add'], ['1', 'dash'], ['2', 'journal'], ['3', 'trades'], ['4', 'note'], [',', 'set']];

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const line = (keys: string, id: string) => <div key={id} className="dlg-key"><span>{t(`sc.${id}`)}</span><kbd>{keys}</kbd></div>;
  return (
    <Modal open={open} onClose={onClose} label={t('sc.title')} width={440}>
      <ModalHead title={t('sc.title')} onClose={onClose} closeLabel={t('lbl.close')} />
      {SHORTCUTS.map(([k, id]) => line(`${modKey} ${k}`, id))}
      {line('Q', 'quick')}
      {line('D', 'day')}
      {line('P', 'hide')}
      {line('Esc', 'esc')}
      {line('?', 'help')}
    </Modal>
  );
}

export default ShortcutsHelp;
