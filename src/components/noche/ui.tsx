import {
  forwardRef, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { useReveal, useEntryAnimation, prefersReducedMotion } from './motion';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ── Card ── */

export type Span = 3 | 4 | 5 | 6 | 7 | 8 | 12;

interface CardProps {
  children?: ReactNode;
  /** Stagger index for the entry animation. Omit to not animate. */
  index?: number;
  span?: Span;
  className?: string;
  style?: CSSProperties;
  /** No blur — for cards that can be many on screen (lists of cards). */
  flat?: boolean;
  as?: 'div' | 'section' | 'article' | 'li' | 'nav';
  id?: string;
  'aria-label'?: string;
}

/** Glass card. Never nest one inside another: use `.n-inner` inside cards. */
export function Card({ children, index, span, className, style, flat, as = 'div', ...rest }: CardProps) {
  const r = useReveal(index ?? 0);
  const Tag = as;
  return (
    <Tag
      {...rest}
      className={cx('n-card', flat && 'n-card--flat', span && `n-span-${span}`, index !== undefined && r.className, className)}
      style={{ ...(index !== undefined ? r.style : null), ...style }}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, aside, as = 'h2' }: { title: ReactNode; aside?: ReactNode; as?: 'h2' | 'h3' }) {
  const H = as;
  return (
    <div className="n-sp">
      <H className="n-card-title">{title}</H>
      {aside}
    </div>
  );
}

/* ── Button ── */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'glass' | 'danger';
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: 'md' | 'sm';
  icon?: boolean;
  block?: boolean;
}

export const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn(
  { variant = 'primary', size = 'md', icon, block, className, type = 'button', ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      {...rest}
      className={cx('n-btn', variant !== 'primary' && `n-btn--${variant}`, size === 'sm' && 'n-btn--sm', icon && 'n-btn--icon', block && 'n-btn--block', className)}
    />
  );
});

/* ── Segmented ── */

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  'aria-label': string;
  inner?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Segmented<T extends string>({ value, options, onChange, inner, className, style, ...rest }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={rest['aria-label']} className={cx('n-seg', inner && 'n-seg--inner', className)} style={style}>
      {options.map(o => (
        <button key={o.value} type="button" className="n-seg__btn" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── Page header ── */

export function PageHeader({ title, subtitle, aside, index = 0 }: { title: ReactNode; subtitle?: ReactNode; aside?: ReactNode; index?: number }) {
  const r = useReveal(index);
  return (
    <header className={cx('n-head', r.className)} style={r.style}>
      <div>
        <h1 className="n-title n-scrim">{title}</h1>
        {subtitle && <p className="n-mut n-scrim">{subtitle}</p>}
      </div>
      {aside}
    </header>
  );
}

/* ── Empty state ── */

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="n-empty">
      {icon && <div className="n-empty__icon" aria-hidden="true">{icon}</div>}
      <p className="n-card-title">{title}</p>
      {text && <p className="n-mut-card" style={{ maxWidth: 420 }}>{text}</p>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

/* ── Ring (win rate etc.) — sweeps to its value after mount ── */

export function Ring({ value, size = 48 }: { value: number; size?: number }) {
  const v = Math.max(0, Math.min(100, value));
  const [drawn, setDrawn] = useState(prefersReducedMotion());
  useEffect(() => {
    if (drawn) return;
    let a = 0;
    const b = requestAnimationFrame(() => { a = requestAnimationFrame(() => setDrawn(true)); });
    return () => { cancelAnimationFrame(b); cancelAnimationFrame(a); };
  }, [drawn]);
  return (
    <svg className="n-ring" viewBox="0 0 48 48" aria-hidden="true" style={{ width: size, height: size }}>
      <circle cx="24" cy="24" r="20" />
      <circle className="n-ring__v" cx="24" cy="24" r="20" pathLength={100} strokeDasharray={`${v} 200`} strokeDashoffset={drawn ? 0 : v} opacity={v ? 1 : 0} />
    </svg>
  );
}

/* ── Bar ── */

export function Bar({ pct, negative, index = 0, label }: { pct: number; negative?: boolean; index?: number; label?: string }) {
  const animate = useEntryAnimation();
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div className={cx('n-bar', negative && 'n-bar--neg')} data-anim={animate ? 'true' : undefined} style={{ ['--i' as string]: index }}
      role={label ? 'img' : undefined} aria-label={label}>
      <i style={{ width: `${w}%` }} />
    </div>
  );
}

/* ── Inputs ── */

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string }>(
  function Input({ label, className, id, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <>
        {label && <label className="n-field-label" htmlFor={fid}>{label}</label>}
        <input ref={ref} id={fid} {...rest} className={cx('n-input', className)} />
      </>
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label?: string }>(
  function Select({ label, className, id, children, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <>
        {label && <label className="n-field-label" htmlFor={fid}>{label}</label>}
        <select ref={ref} id={fid} {...rest} className={cx('n-select', className)}>{children}</select>
      </>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return <textarea ref={ref} {...rest} className={cx('n-textarea', className)} />;
  },
);

/* ── Checkmark that draws itself ── */

export function Check({ on }: { on: boolean }) {
  return <span className="n-check" data-on={on || undefined} aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M3 9.5l4 4L15 5" /></svg></span>;
}

/* ── 1–5 rating row: lower values stay tinted, the chosen one is solid ── */

export function Rating<V extends number>({ value, onChange, label, names }: { value: V | null; onChange: (v: V) => void; label: string; names: Record<string, string> }) {
  return (
    <div className="n-rate" role="group" aria-label={label}>
      <span className="n-rate__label">{label}{value && <small>{names[value]}</small>}</span>
      <div className="n-rate__opts">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" aria-pressed={value === n} data-below={value !== null && n < value || undefined}
            aria-label={`${n}: ${names[n]}`} title={names[n]} onClick={() => onChange(n as V)}>{n}</button>
        ))}
      </div>
    </div>
  );
}

/* ── Modal (portal; rises 40px with a slight scale over a blurred backdrop) ── */

// Only the top-most modal answers Escape and traps Tab.
const modalStack: symbol[] = [];
const FOCUSABLE = 'button:not(:disabled),[href],input:not(:disabled):not([type="file"]),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  width?: number;
  className?: string;
}

export function Modal({ open, onClose, label, children, width = 460, className }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (open) {
      setMounted(true);
      const a = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(a);
    }
    setShown(false);
    const t = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : 400);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const me = Symbol('modal');
    modalStack.push(me);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || modalStack[modalStack.length - 1] !== me) return;
      if (e.key === 'Escape') { close.current(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1], at = document.activeElement;
      if (!panel.current.contains(at)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    const f = window.setTimeout(() => (panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true }), 80);
    return () => { modalStack.splice(modalStack.indexOf(me), 1); window.removeEventListener('keydown', onKey); window.clearTimeout(f); prev?.focus?.({ preventScroll: true }); };
  }, [open]);

  if (!mounted) return null;
  const calm = prefersReducedMotion();
  return createPortal(
    <div
      className="n-modal-backdrop"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ opacity: shown ? 1 : 0, transition: calm ? 'none' : 'opacity .4s' }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx('n-modal', className)}
        style={{
          width: `min(${width}px, 100%)`,
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : 'translateY(40px) scale(.96)',
          transition: calm ? 'none' : 'opacity .55s var(--ease), transform .55s var(--ease)',
        }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Modal title row with the close button. */
export function ModalHead({ title, onClose, closeLabel, children }: { title: ReactNode; onClose: () => void; closeLabel: string; children?: ReactNode }) {
  return (
    <div className="n-modal__head">
      <div className="n-modal__title"><h2 className="n-card-title">{title}</h2>{children}</div>
      <button type="button" className="n-btn n-btn--ghost n-btn--icon" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></button>
    </div>
  );
}
