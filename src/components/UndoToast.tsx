import { useEffect } from 'react';
import { useUndoStore } from '../store/undoStore';
import { useTranslation } from '../i18n/i18n';
import { undoText } from '../i18n/labels';
import { modKey } from '../utils/platform';
import { useToast } from './UI/ToastProvider';
import { Icon } from './noche/icons';
import { playSound } from '../utils/sounds';

function isTyping(el: EventTarget | null) {
  const t = el as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

/**
 * Global undo affordance for destructive actions. Shows the most recent
 * registered undo action, bottom-center, for 6s. Cmd/Ctrl+Z triggers it when
 * focus is not in an input.
 */
export function UndoToast() {
  const actions = useUndoStore(s => s.actions);
  const { t } = useTranslation();
  const { push } = useToast();
  const current = actions[actions.length - 1];

  const doUndo = () => {
    const action = useUndoStore.getState().undoLast();
    if (action) { push({ kind: 'success', text: t('shell.restored') }); playSound('positive'); }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.key.toLowerCase() !== 'z' || e.shiftKey) return;
      if (isTyping(e.target)) return;
      if (useUndoStore.getState().actions.length === 0) return;
      e.preventDefault();
      const action = useUndoStore.getState().undoLast();
      if (action) { push({ kind: 'success', text: t('shell.restored') }); playSound('positive'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [push, t]);

  if (!current) return null;
  return (
    <div key={current.id} className="n-toast n-undo" role="status">
      <Icon name="reset" size={16} /><b>{undoText(t, current.message)}</b>
      <button type="button" className="n-link" title={`${modKey} Z`} onClick={doUndo}>{t('shell.undo')}</button>
    </div>
  );
}

export default UndoToast;
