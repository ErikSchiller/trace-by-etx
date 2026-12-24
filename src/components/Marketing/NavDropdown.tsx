import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '../../i18n/i18n';
import type { MenuItem } from './links';

const external = (href?: string) => (href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});

/** Header menu: opens on hover or click, closes with Escape or a click outside. */
export function NavDropdown({ label, items }: { label: string; items: MenuItem[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enter = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') return; window.clearTimeout(timer.current); setOpen(true); };
  const leave = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') timer.current = window.setTimeout(() => setOpen(false), 160); };

  return (
    <div className="mk-drop" ref={wrap} onPointerEnter={enter} onPointerLeave={leave}
      onBlur={e => { if (e.relatedTarget && !wrap.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button ref={button} type="button" aria-expanded={open} onClick={e => setOpen(o => (e.detail && matchMedia('(hover: hover)').matches ? true : !o))}>
        {label}<ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <div className="mk-drop__panel">
          <div onClick={() => setOpen(false)}>
            {items.map(it => {
              const [title, text] = t(`mk.nav.i.${it.id}`, { returnObjects: true }) as unknown as string[];
              const body = <><i aria-hidden="true"><it.icon size={19} strokeWidth={1.8} /></i><span><b>{title}</b><small>{text}</small></span></>;
              return it.to
                ? <Link key={it.id} className="mk-item" to={it.to}>{body}</Link>
                : <a key={it.id} className="mk-item" href={it.href} {...external(it.href)}>{body}</a>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default NavDropdown;
