import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePrivacy } from '../../store/privacyStore';
import { createPortal } from 'react-dom';
import { nanoid } from 'nanoid';
import { Icon } from '../noche/icons';

type Kind = 'success' | 'error' | 'warning' | 'info';
interface Toast { id: string; kind: Kind; title: string; description?: string }
interface PushArg { kind: Kind; text?: string; title?: string; description?: string }
interface ToastCtx { push: (t: PushArg) => void }
const Ctx = createContext<ToastCtx>({ push: () => {} });
const LIFE = 4000, MAX = 3;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: PushArg) => {
    const id = nanoid();
    setToasts(arr => [...arr, { id, kind: t.kind, title: t.title ?? t.text ?? '', description: t.description }].slice(-MAX));
    setTimeout(() => setToasts(arr => arr.filter(x => x.id !== id)), LIFE);
  }, []);
  // A message on screen may carry an amount: hiding the PnL clears it.
  useEffect(() => usePrivacy.subscribe(s => { if (s.hidden) setToasts([]); }), []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      {createPortal(
        <div className="n-toasts" role="status" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className="n-toast" data-kind={t.kind}>
              <i aria-hidden="true">{t.kind === 'success' ? <Icon name="check" size={14} /> : t.kind === 'error' ? <Icon name="close" size={14} /> : t.kind === 'warning' ? '!' : 'i'}</i>
              <div><b>{t.title}</b>{t.description && <span>{t.description}</span>}</div>
            </div>
          ))}
        </div>, document.body)}
    </Ctx.Provider>
  );
}

export function useToast() {
  return useContext(Ctx);
}
