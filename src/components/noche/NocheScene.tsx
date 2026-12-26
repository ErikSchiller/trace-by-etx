import { memo, useState } from 'react';
import { lookImage } from '../../looks/looks';
import { useLookView } from '../../looks/lookStore';
import { CAM } from '../../layouts/sections';

/**
 * The Noche background: one fixed layer, rendered once in AppLayout so it
 * never remounts. The camera (zoom/pan) eases to a per-section offset over
 * 1.8s; the Dashboard gets a gradient veil, every other screen a flat one.
 * Uses a fixed element (not background-attachment: fixed, which breaks iOS).
 */
export const NocheScene = memo(function NocheScene({ cam, hero }: { cam: keyof typeof CAM; hero: boolean }) {
  const [ready, setReady] = useState(false);
  const { full, small } = lookImage(useLookView(s => s.shown));
  const [px, py] = CAM[cam] ?? CAM.dash;
  return (
    <div className="n-scene" aria-hidden="true" data-mode={hero ? 'hero' : 'deep'}>
      <div
        className="n-scene__cam"
        style={{ ['--px' as string]: px, ['--py' as string]: py, ['--pz' as string]: hero ? 1.04 : 1.13 }}
      >
        <picture>
          <source media="(max-width: 960px)" srcSet={small} />
          <img
            className="n-scene__img"
            src={full}
            alt=""
            decoding="async"
            fetchPriority="high"
            data-ready={ready ? 'true' : undefined}
            ref={el => { if (el?.complete && el.naturalWidth && !ready) setReady(true); }}
            onLoad={() => setReady(true)}
          />
        </picture>
      </div>
      <div className="n-scene__veil" />
    </div>
  );
});
