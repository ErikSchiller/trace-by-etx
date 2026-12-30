/* Stroke icons on an 18×18 grid. Dock paths come from the reference
   prototype (app.js `ic`); the rest follow the same stroke style. */

const P: Record<string, string> = {
  dash: 'M3 3h5v7H3zM10 3h5v4h-5zM10 9h5v6h-5zM3 12h5v3H3z',
  flow: 'M4 9.5l3.2 3.2L14 5.5',
  day: 'M3 5h12v10H3zM3 8h12M6 3v3M12 3v3',
  prop: 'M3 15h12M4.5 15V8M9 15V8M13.5 15V8M2.5 8L9 3l6.5 5z',
  rep: 'M4 15V9M9 15V3M14 15v-4',
  note: 'M4 3h7l3 3v9H4zM7 9h4M7 12h4',
  more: 'M4.5 9h.01M9 9h.01M13.5 9h.01',
  eye: 'M1.5 9S4.2 4 9 4s7.5 5 7.5 5-2.7 5-7.5 5S1.5 9 1.5 9zM9 11.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  eyeOff: 'M3 3l12 12M7.2 4.2C7.8 4.1 8.4 4 9 4c4.8 0 7.5 5 7.5 5a13 13 0 0 1-2 2.6M11.9 13.4A7 7 0 0 1 9 14c-4.8 0-7.5-5-7.5-5a13 13 0 0 1 3.3-3.7M7.4 7.5a2.2 2.2 0 0 0 3.1 3.1',
  look: 'M2 14l5-9 3.5 5.5L12 8l4 6zM12.5 4.5h.01',
  panel: 'M3 4h12v10H3zM10.5 4v10',
  plus: 'M9 3v12M3 9h12',
  search: 'M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 12l3.5 3.5',
  filter: 'M3 4.5h12M5.5 9h7M8 13.5h2',
  dates: 'M3 5h12v10H3zM3 8h12M6 3v3M12 3v3M6 11h2',
  replay: 'M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM7.5 6.5l4 2.5-4 2.5z',
  cards: 'M3 4h12v10H3zM3 11l3.5-3 3 2.5L12 8l3 3',
  brokers: 'M3 6h12v9H3zM6.5 6V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6M3 10h12',
  ai: 'M9 2.5l1.6 4.4 4.4 1.6-4.4 1.6L9 14.5l-1.6-4.4L3 8.5l4.4-1.6zM14 13l.6 1.4 1.4.6-1.4.6L14 17l-.6-1.4-1.4-.6 1.4-.6z',
  settings: 'M9 11.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM9 2v2M9 14v2M2 9h2M14 9h2M4 4l1.4 1.4M12.6 12.6L14 14M4 14l1.4-1.4M12.6 5.4L14 4',
  user: 'M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 15.5c.8-2.6 3-4 5.5-4s4.7 1.4 5.5 4',
  globe: 'M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM2.5 9h13M9 2.5c1.8 2 2.6 4.1 2.6 6.5S10.8 13.5 9 15.5C7.2 13.5 6.4 11.4 6.4 9S7.2 4.5 9 2.5z',
  logout: 'M7 3H4v12h3M11 6l3 3-3 3M14 9H7',
  help: 'M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM7.2 7a1.9 1.9 0 0 1 3.6.6c0 1.4-1.8 1.6-1.8 2.9M9 12.6h.01',
  chat: 'M3 4h12v8H8l-3 2.5V12H3z',
  spark: 'M9 2.5v3M9 12.5v3M2.5 9h3M12.5 9h3M4.4 4.4l2 2M11.6 11.6l2 2M4.4 13.6l2-2M11.6 6.4l2-2',
  close: 'M4.5 4.5l9 9M13.5 4.5l-9 9',
  trash: 'M3.5 5h11M7 5V3h4v2M5 5l.6 10h6.8L13 5M7.6 8v4.5M10.4 8v4.5',
  copy: 'M6.5 6.5h8v8h-8zM11.5 6.5v-3h-8v8h3',
  goal: 'M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM9 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  money: 'M2.5 5h13v8h-13zM9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 9h.01M13 9h.01',
  reset: 'M4 9a5 5 0 1 0 1.6-3.7L4 7M4 3.5V7h3.5',
  sort: 'M6 3.5v11M3 11.5l3 3 3-3M12 14.5v-11M9 6.5l3-3 3 3',
  chevron: 'M5 7l4 4 4-4',
  check: 'M3 9.5l4 4L15 5',
  trend: 'M2.5 13l4-4 3 3 6-6.5M11 5.5h4.5V10',
  calendar: 'M3 5h12v10H3zM3 8h12M6 3v3M12 3v3',
  download: 'M9 3v8.5M5.5 8.5 9 12l3.5-3.5M4 15h10',
  lock: 'M4 8h10v7.5H4zM6 8V5.5a3 3 0 0 1 6 0V8',
  flame: 'M9 16c-3 0-5-2-5-4.8C4 8 7 6.5 7 3c2.5 1.5 3.5 3.5 3.3 5.4.9-.4 1.6-1.3 1.8-2.4C13.6 7.5 14 9.3 14 11.2 14 14 12 16 9 16z',
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 18, className = 'n-icon', title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 0 18 18" width={size} height={size} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path d={P[name]} />
    </svg>
  );
}
