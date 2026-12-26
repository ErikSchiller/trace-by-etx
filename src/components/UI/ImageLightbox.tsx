import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../noche/icons';
import { useTranslation } from '../../i18n/i18n';

export interface ImageLightboxProps {
  images: string[];       // array of image URLs / dataURLs
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  caption?: string;       // optional caption
  /** Used to name downloaded files: trade-[tradeId]-screenshot-[n].png */
  tradeId?: string;
}

const ZOOM_MIN = 1;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.25;

const iconBtn: React.CSSProperties = {
  width: 44, height: 44, flexShrink: 0,
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  background: 'var(--viewer-btn)', border: 'none', borderRadius: 99,
  color: 'var(--ink)', fontSize: 16, cursor: 'pointer', fontFamily: 'var(--font)', lineHeight: 1,
  transition: 'background 0.12s',
};

export function ImageLightbox({ images, initialIndex, isOpen, onClose, caption, tradeId }: ImageLightboxProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Element | null>(null);
  const pinchRef = useRef<{ dist: number; baseZoom: number } | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const count = images.length;
  const resetView = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }); }, []);

  // Sync starting index whenever the lightbox (re)opens.
  useEffect(() => {
    if (isOpen) { setIndex(Math.min(Math.max(initialIndex, 0), Math.max(count - 1, 0))); resetView(); }
  }, [isOpen, initialIndex, count, resetView]);

  const go = useCallback((dir: number) => {
    setIndex(i => {
      const next = Math.min(Math.max(i + dir, 0), count - 1);
      if (next !== i) resetView();
      return next;
    });
  }, [count, resetView]);

  const zoomBy = useCallback((delta: number) => {
    setZoom(z => {
      const next = Math.min(Math.max(z + delta, ZOOM_MIN), ZOOM_MAX);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const download = useCallback(() => {
    const src = images[index];
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = `trade-${tradeId ?? 'x'}-screenshot-${index + 1}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [images, index, tradeId]);

  // Remember the trigger element and restore focus on close; focus the overlay when open.
  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.activeElement;
      const t = setTimeout(() => overlayRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
    if (triggerRef.current instanceof HTMLElement) triggerRef.current.focus();
  }, [isOpen]);

  // Keyboard shortcuts.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape': e.stopPropagation(); onClose(); break; // do not also close the modal underneath
        case 'ArrowLeft': go(-1); break;
        case 'ArrowRight': go(1); break;
        case '+': case '=': zoomBy(ZOOM_STEP); break;
        case '-': case '_': zoomBy(-ZOOM_STEP); break;
        case '0': resetView(); break;
        case 'd': case 'D': download(); break;
        case 'Tab': { // cycle focus inside the dialog
          e.preventDefault();
          const all = [...(overlayRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
          const at = all.indexOf(document.activeElement as HTMLButtonElement);
          all[at < 0 ? (e.shiftKey ? all.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
          break;
        }
      }
    };
    document.addEventListener('keydown', onKey);
    // Lock body scroll while open.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose, go, zoomBy, resetView, download]);

  if (!isOpen || count === 0) return null;

  const src = images[index];
  const multiple = count > 1;

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
  };

  // ── Mouse pan ──
  const onMouseDown = (e: React.MouseEvent) => {
    if (zoom <= 1) return;
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, baseX: pan.x, baseY: pan.y };
    setDragging(true);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    const d = dragRef.current;
    if (!d) return;
    setPan({ x: d.baseX + (e.clientX - d.startX), y: d.baseY + (e.clientY - d.startY) });
  };
  const endDrag = () => { dragRef.current = null; setDragging(false); };

  // ── Touch: pinch-zoom, drag-pan, swipe-navigate ──
  const dist = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = { dist: dist(e.touches), baseZoom: zoom };
      swipeRef.current = null;
    } else if (e.touches.length === 1) {
      if (zoom > 1) {
        dragRef.current = { startX: e.touches[0].clientX, startY: e.touches[0].clientY, baseX: pan.x, baseY: pan.y };
      } else {
        swipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const ratio = dist(e.touches) / pinchRef.current.dist;
      const next = Math.min(Math.max(pinchRef.current.baseZoom * ratio, ZOOM_MIN), ZOOM_MAX);
      setZoom(next);
      if (next <= 1) setPan({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && dragRef.current && zoom > 1) {
      const d = dragRef.current;
      setPan({ x: d.baseX + (e.touches[0].clientX - d.startX), y: d.baseY + (e.touches[0].clientY - d.startY) });
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (swipeRef.current && e.changedTouches.length) {
      const dx = e.changedTouches[0].clientX - swipeRef.current.x;
      const dy = e.changedTouches[0].clientY - swipeRef.current.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }
    dragRef.current = null;
    pinchRef.current = null;
    swipeRef.current = null;
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="n-dark"
      role="dialog"
      aria-modal="true"
      aria-label={caption || t('lb.viewer', { n: index + 1, total: count })}
      tabIndex={-1}
      onClick={e => { e.stopPropagation(); onClose(); }}
      onWheel={onWheel}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'var(--viewer)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'traceLbFade 0.2s ease', outline: 'none', fontFamily: 'var(--font)', userSelect: 'none',
      }}
    >
      <style>{`@keyframes traceLbFade{from{opacity:0}to{opacity:1}} .trace-lb-icon:not(:disabled):hover{background:var(--viewer-btn-on)!important}`}</style>

      {/* Top bar */}
      <div
        onClick={e => e.stopPropagation()}
        className="trace-lb-bar"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 12, zIndex: 2 }}
      >
        <div style={{ color: 'var(--mut)', fontSize: 15, minWidth: 60 }}>{multiple ? `${index + 1} / ${count}` : ''}</div>
        <div style={{ flex: 1, textAlign: 'center', color: 'var(--ink)', fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{caption}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="trace-lb-icon" style={iconBtn} title={`${t('lb.download')} (D)`} aria-label={t('lb.download')} onClick={download}><Icon name="download" size={18} /></button>
          <button className="trace-lb-icon" style={iconBtn} title={`${t('lb.out')} (-)`} aria-label={t('lb.out')} onClick={() => zoomBy(-ZOOM_STEP)}>−</button>
          <button className="trace-lb-icon" style={iconBtn} title={`${t('lb.in')} (+)`} aria-label={t('lb.in')} onClick={() => zoomBy(ZOOM_STEP)}>+</button>
          <button className="trace-lb-icon" style={{ ...iconBtn, width: 'auto', padding: '0 10px', fontSize: 14 }} title={`${t('lb.reset')} (0)`} aria-label={t('lb.reset')} onClick={resetView}>{Math.round(zoom * 100)}%</button>
          <button className="trace-lb-icon" style={iconBtn} title={`${t('lbl.close')} (Esc)`} aria-label={t('lbl.close')} onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
      </div>

      {/* Side navigation arrows */}
      {multiple && (
        <>
          <button
            className="trace-lb-icon" aria-label={t('cal.prev')}
            onClick={e => { e.stopPropagation(); go(-1); }}
            disabled={index === 0}
            style={{ ...iconBtn, position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', width: 48, height: 48, opacity: index === 0 ? 0.35 : 1, cursor: index === 0 ? 'default' : 'pointer', zIndex: 2 }}
          ><Icon name="chevron" size={20} className="n-icon n-rot-l" /></button>
          <button
            className="trace-lb-icon" aria-label={t('cal.next')}
            onClick={e => { e.stopPropagation(); go(1); }}
            disabled={index === count - 1}
            style={{ ...iconBtn, position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', width: 48, height: 48, opacity: index === count - 1 ? 0.35 : 1, cursor: index === count - 1 ? 'default' : 'pointer', zIndex: 2 }}
          ><Icon name="chevron" size={20} className="n-icon n-rot-r" /></button>
        </>
      )}

      {/* Image */}
      <div
        onClick={e => e.stopPropagation()}
        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', maxHeight: 'calc(100vh - 120px)', maxWidth: 'calc(100vw - 80px)', overflow: 'hidden' }}
      >
        <img
          src={src}
          alt={`${caption ? `${caption}. ` : ''}${t('tm.shot', { n: index + 1 })}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          draggable={false}
          style={{
            maxWidth: '100%', maxHeight: 'calc(100vh - 120px)', objectFit: 'contain',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: dragging ? 'none' : 'transform 0.2s',
            cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'default',
            userSelect: 'none', touchAction: 'none',
          }}
        />
      </div>

      {/* Bottom thumbnails */}
      {multiple && (
        <div
          onClick={e => e.stopPropagation()}
          style={{ position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, padding: '8px 10px', background: 'var(--viewer-bar)', borderRadius: 22, maxWidth: 'calc(100vw - 40px)', overflowX: 'auto', zIndex: 2 }}
        >
          {images.map((img, i) => (
            <button
              key={i}
              aria-label={t('tm.viewShot', { n: i + 1 })}
              onClick={() => { setIndex(i); resetView(); }}
              style={{ width: 60, height: 60, flexShrink: 0, padding: 0, borderRadius: 14, overflow: 'hidden', cursor: 'pointer', background: 'transparent', border: i === index ? '2px solid var(--blue)' : '2px solid transparent', opacity: i === index ? 1 : 0.6 }}
            >
              <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

export default ImageLightbox;
