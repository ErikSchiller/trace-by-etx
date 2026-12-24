import { useState } from 'react';
import { useTranslation } from '../../i18n/i18n';
import { useToast } from './ToastProvider';
import { joinAiWaitlist } from '../../config/tracer-ai-content';
import { Btn, Input, Modal } from '../noche/ui';
import { Icon } from '../noche/icons';
import '../Modals/dialogs.css';

interface Props { open: boolean; onClose: () => void; defaultEmail?: string }

/** Email capture for the TRACE IA waitlist. */
export function AiWaitlistModal(p: Props) {
  const { t } = useTranslation();
  return <Modal open={p.open} onClose={p.onClose} label={t('wl.title')} width={440}><Body {...p} /></Modal>;
}

function Body({ onClose, defaultEmail }: Props) {
  const { t } = useTranslation();
  const { push } = useToast();
  const [email, setEmail] = useState(defaultEmail ?? '');
  const valid = /.+@.+\..+/.test(email.trim());
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    joinAiWaitlist(email);
    push({ kind: 'success', text: t('wl.ok') });
    onClose();
  };
  return (
    <form onSubmit={submit} className="dlg-ai">
      <span className="n-empty__icon"><Icon name="ai" size={24} /></span>
      <h2 className="n-card-title">{t('wl.title')}</h2>
      <p className="n-mut-card">{t('wl.text')}</p>
      <Input type="email" data-autofocus aria-label={t('au.email')} placeholder={t('au.mail')} value={email} onChange={e => setEmail(e.target.value)} />
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn type="submit" disabled={!valid}>{t('wl.go')}</Btn></div>
    </form>
  );
}

export default AiWaitlistModal;
