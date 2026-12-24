import { useTranslation } from '../../i18n/i18n';
import { Btn, Modal } from '../noche/ui';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Yes/no dialog. The confirm button is focused, so Enter confirms. */
export function ConfirmDialog({ open, title, description, confirmText, cancelText, destructive = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onCancel} label={title} width={420}>
      <h2 className="n-card-title">{title}</h2>
      {description && <p className="n-mut-card" style={{ margin: '8px 0 0' }}>{description}</p>}
      <div className="n-modal__foot">
        <Btn variant="ghost" onClick={onCancel}>{cancelText ?? t('lbl.cancel')}</Btn>
        <Btn variant={destructive ? 'danger' : 'primary'} data-autofocus onClick={onConfirm}>{confirmText ?? t('lbl.confirm')}</Btn>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
