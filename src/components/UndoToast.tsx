import { useEffect } from 'react';
import { useUndoStore } from '../store/undoStore';
import { useTranslation } from '../i18n/i18n';
import { useToast } from './UI/ToastProvider';
import { playSound } from '../utils/sounds';

const fontBody = "var(--font)";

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
  const undoLast = useUndoStore(s => s.undoLast);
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
  // undoLast referenced for lint completeness; store getState is used inside handler.
  void undoLast;

  if (!current) return null;

  return (
    <div
      key={current.id}
      style={{
        position: 'fixed', bottom: 'var(--float-bottom)', left: '50%', transform: 'translateX(-50%)',
        background: 'var(--popover)', borderRadius: 18,
        padding: '10px 16px', boxShadow: 'inset 0 1px 0 var(--edge), var(--shadow)',
        display: 'flex', alignItems: 'center', gap: 14, zIndex: 200,
        fontFamily: fontBody, animation: 'traceUndoIn 0.22s ease-out',
      }}
    >
      <span style={{ color: 'var(--mut-card)', fontSize: 15 }}>↩</span>
      <span style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>{current.message}</span>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
        <button
          onClick={doUndo}
          style={{ background: 'transparent', border: 'none', color: 'var(--blue-text)', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', fontFamily: fontBody, padding: 0 }}
        >{t('shell.undo')}</button>
        <span style={{ fontSize: 12, color: 'var(--mut-card)' }}>⌘Z</span>
      </div>
      <style>{`
        @keyframes traceUndoIn {
          from { transform: translate(-50%, 12px); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default UndoToast;
