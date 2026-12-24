import { useTranslation } from '../../i18n/i18n';
import type { Look } from './look';

const FILES: Record<Look, string> = { noche: 'noche', niebla: 'niebla', cristal: 'hielo' };
const ROUTE = 'M900 1345C950 1330 985 1285 1035 1240C1085 1195 1050 1130 1058 1075C1066 1020 1075 1000 1085 950C1098 890 1078 830 1104 770C1125 722 1150 700 1172 655C1190 615 1210 580 1233 540';
const STOPS = [['p1', 1035, 1240, 35], ['p2', 1085, 950, 35], ['funded', 1104, 770, 35], ['payout', 1233, 540, 37]] as const;

/** One mountain for the whole page. The route lives inside the camera, so it stays glued to the rock.
 *  `loaded` lists the looks whose picture may be downloaded. */
export function Scene({ look, loaded }: { look: Look; loaded: Look[] }) {
  const { t } = useTranslation();
  return (
    <div className="ld-scene" aria-hidden="true">
      <div className="ld-cam">
        {loaded.map(l => (
          <picture key={l}>
            <source media="(max-width: 960px)" srcSet={`/noche/${FILES[l]}-sm.webp`} />
            <img src={`/noche/${FILES[l]}.webp`} alt="" data-look={l} data-on={l === look || undefined} decoding="async" fetchPriority={l === 'noche' ? 'high' : 'low'} />
          </picture>
        ))}
        {look === 'cristal' && <i className="ld-tint" />}
        <svg className="ld-route" viewBox="0 0 2400 1500" preserveAspectRatio="xMidYMid slice">
          <path className="ld-route__trail" d={ROUTE} />
          <path className="ld-route__line" pathLength={1000} d={ROUTE} />
          {STOPS.map(([id, x, y, dx]) => (
            <g key={id}><circle cx={x} cy={y} r={14} /><text x={x + dx} y={y + 11}>{t(`ld.climb.${id}.0`)}</text></g>
          ))}
        </svg>
      </div>
      <div className="ld-veil" />
    </div>
  );
}
