// New editorial variants. Legacy ids are kept in the union (deprecated) so
// out-of-scope consumers (Gallery, settingsStore) keep compiling; they render
// as the default (Radar) and are no longer offered in the picker.
export type NewVariantId = 'radar' | 'terminal' | 'bold' | 'editorial' | 'eclipse' | 'dossier';
export type LegacyVariantId = 'clasico' | 'minimo' | 'ganador' | 'retro' | 'cinematico';
export type VariantId = NewVariantId | LegacyVariantId;
export type CardFormat = 'square' | 'vertical';

export interface CardData {
  asset: string;
  direction: 'long' | 'short';
  pnl: number;
  pnlPct?: number;         // PnL as % of account size (optional)
  realRR: number;
  setup: string;
  session: string;         // session key
  date: string;            // YYYY-MM-DD
  time: string;            // HH:MM
  currencySymbol: string;
  traceScore?: number;
  accountLabel?: string;
  screenshots?: string[];
  handle?: string;
  streakLabel?: string;    // e.g. "5-day streak"
}

export interface CardOpts {
  variant: VariantId;
  format: CardFormat;
  pnlMode: 'abs' | 'pct';
  showSetup: boolean;
  showRR: boolean;
  showSession: boolean;
  showAccount: boolean;
  showDate: boolean;
  showScore: boolean;
  showStreak: boolean;
  showHandle: boolean;
  showQR: boolean;
  note: string;
  screenshot?: string;     // selected screenshot data URL to embed
  qrDataUrl?: string;      // pre-generated QR image
  curve?: number[];        // cumulative PnL of the month up to this trade
  curveLabel?: string;
}

export const BLUE = '#4f8fff';
export const BLUE_BRIGHT = '#6b9fff';
export const RED = '#ef4444';
export const HEAD = "'Syne', sans-serif";
export const BODY = "'Space Grotesk', sans-serif";

export const DIMS: Record<CardFormat, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  vertical: { w: 1080, h: 1920 },
};

/** Designs with a good place for the month's curve. */
export function hasCurveSpot(variant: VariantId, format: CardFormat): boolean {
  if (variant === 'terminal' || variant === 'bold' || variant === 'editorial') return true;
  return format === 'vertical' && (variant === 'radar' || variant === 'eclipse' || variant === 'dossier');
}

/* Width of each character of Syne 800, in thousandths of the font size. Every figure is as wide as the next (tabular). */
const SYNE_FIGURE = 1055;
const SYNE: Record<string, number> = { '+': 780, '-': 590, $: 857, '€': 1406, '£': 1087, ',': 303, '.': 354, '%': 1297, '/': 622, A: 1160, B: 1140, C: 1316, D: 1302, E: 1140, F: 1128, G: 1340, H: 1280, I: 420, J: 1004, K: 1215, L: 943, M: 1580, N: 1300, O: 1330, P: 1177, Q: 1330, R: 1232, S: 1056, T: 1100, U: 1289, V: 1160, W: 1882, X: 1140, Y: 1070, Z: 1200 };
/** The design's size, or the largest one at which the text still fits in `maxW`. */
export function fitSize(text: string, size: number, maxW: number, ls = 0): number {
  const em = [...text].reduce((s, c) => s + (/\d/.test(c) ? SYNE_FIGURE : SYNE[c.toUpperCase()] ?? 1250) / 1000 + ls, 0);
  return Math.min(size, Math.floor(maxW / Math.max(em, 0.1)));
}

export const SESSION_LABEL: Record<string, string> = {
  london: 'London', new_york: 'New York', asia: 'Asia', premarket: 'Premarket',
};

export function isWin(pnl: number) { return pnl >= 0; }
export function pnlColor(pnl: number) { return isWin(pnl) ? BLUE : RED; }

export function fmtMoney(n: number, sym: string) {
  return `${n >= 0 ? '+' : '-'}${sym}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}
export function fmtPct(n: number) {
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
}
export function heroValue(data: CardData, opts: CardOpts) {
  if (opts.pnlMode === 'pct' && data.pnlPct !== undefined) return fmtPct(data.pnlPct);
  return fmtMoney(data.pnl, data.currencySymbol);
}
export function fmtRR(rr: number) {
  return `${rr >= 0 ? '' : ''}${rr.toFixed(1)}R`;
}

/** Subtitle line combining the enabled secondary fields. */
export function subtitleParts(data: CardData, opts: CardOpts): string[] {
  const parts: string[] = [data.asset, data.direction === 'long' ? 'LONG' : 'SHORT'];
  if (opts.showRR) parts.push(fmtRR(data.realRR));
  if (opts.showSetup && data.setup) parts.push(data.setup);
  if (opts.showSession) parts.push(SESSION_LABEL[data.session] ?? data.session);
  if (opts.showDate) parts.push(data.date);
  if (opts.showAccount && data.accountLabel) parts.push(data.accountLabel);
  return parts;
}

/**
 * TR∧CE wordmark — the blue chevron replaces the letter A (taller than TR/CE,
 * peak above cap-height, clear spacing). Matches LogoMark's geometry exactly.
 */
export function Wordmark({ size, color = '#fff', accent = BLUE, byEtx = true, letterSpacing = '0.05em' }: { size: number; color?: string; accent?: string; byEtx?: boolean; letterSpacing?: string }) {
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontSize: size, lineHeight: 1 }}>
      <span style={{ fontFamily: HEAD, fontWeight: 800, color, letterSpacing, display: 'inline-flex', alignItems: 'flex-end', gap: '0.12em', lineHeight: 1 }}>
        <span>TR</span>
        <svg viewBox="0 0 65 100" style={{ width: '0.78em', height: '1.2em', display: 'inline-block', marginBottom: '-0.02em', overflow: 'visible' }}>
          <polyline points="9,94 32.5,6 56,94" fill="none" stroke={accent} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>CE</span>
      </span>
      {byEtx && (
        <span style={{ fontFamily: HEAD, display: 'inline-flex', gap: '0.4em', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', fontSize: '0.32em', marginTop: '0.6em', lineHeight: 1 }}>
          <span style={{ color: accent }}>by</span>
          <span style={{ color }}>ETX</span>
        </span>
      )}
    </span>
  );
}

export function Chevron({ size, color = BLUE, opacity = 1 }: { size: number; color?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 100 100" style={{ width: size * 0.78, height: size, display: 'block', fill: 'none', opacity, overflow: 'visible' }}>
      <polyline points="10,90 50,10 90,90" fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DirectionBadge({ direction, scale = 1 }: { direction: 'long' | 'short'; scale?: number }) {
  const isLong = direction === 'long';
  const c = isLong ? BLUE : RED;
  return (
    <span style={{
      display: 'inline-block', fontFamily: BODY, fontWeight: 700, fontSize: 26 * scale,
      letterSpacing: '0.18em', color: c, background: `${c}1f`, border: `1px solid ${c}55`,
      padding: `${8 * scale}px ${20 * scale}px`, borderRadius: 999,
    }}>{isLong ? 'LONG' : 'SHORT'}</span>
  );
}

export function StreakBadge({ label, scale = 1 }: { label: string; scale?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 * scale, fontFamily: BODY, fontWeight: 600, fontSize: 22 * scale, color: '#e0e0e8', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', padding: `${6 * scale}px ${14 * scale}px`, borderRadius: 999 }}>
      🔥 {label}
    </span>
  );
}

export function QRTag({ dataUrl, scale = 1 }: { dataUrl?: string; scale?: number; dark?: boolean }) {
  if (!dataUrl) return null;
  const size = 96 * scale;
  return (
    <img src={dataUrl} alt="traceetx.com" style={{ width: size, height: size, borderRadius: 8 * scale, background: '#fff', padding: 4 * scale }} />
  );
}

/* ── Shared atoms for the editorial variants (all sized in native px) ── */

export function rrText(rr: number) { return fmtRR(rr); }
export function sessionTime(data: CardData) { return `${SESSION_LABEL[data.session] ?? data.session} · ${data.time}`; }
export function dirColor(direction: 'long' | 'short') { return direction === 'long' ? BLUE : RED; }

export function Kicker({ children, size = 22, color = 'rgba(255,255,255,0.42)', ls = '0.22em', align = 'left' as const, weight = 600 }:
  { children: React.ReactNode; size?: number; color?: string; ls?: string; align?: 'left' | 'center' | 'right'; weight?: number }) {
  return <div style={{ fontFamily: BODY, fontWeight: weight, fontSize: size, letterSpacing: ls, textTransform: 'uppercase', color, textAlign: align }}>{children}</div>;
}

export function ScoreTag({ score, scale = 1, align = 'right' as const, v }: { score?: number; scale?: number; align?: 'left' | 'right' | 'center'; v?: number }) {
  if (score === undefined) return null;
  return (
    <div data-v={v} style={{ textAlign: align }}>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 22 * scale, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.42)' }}>TRACE SCORE</div>
      <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 56 * scale, color: '#fff', lineHeight: 1, marginTop: 4 * scale }}>{score}</div>
    </div>
  );
}

/** QR + traceetx.com lockup used at the foot of most variants. */
export function QRBlock({ dataUrl, scale = 1, align = 'center' as const, url = 'traceetx.com' }:
  { dataUrl?: string; scale?: number; align?: 'left' | 'center' | 'right'; url?: string }) {
  if (!dataUrl) return null;
  const items = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: items, gap: 14 * scale }}>
      <img src={dataUrl} alt="traceetx.com" style={{ width: 108 * scale, height: 108 * scale, borderRadius: 10 * scale, background: '#fff', padding: 6 * scale }} />
      <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 22 * scale, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.5)' }}>{url}</div>
    </div>
  );
}

/** Foot mantra stacked vertically (JOURNAL / ANALYZE / IMPROVE / REPEAT). */
export function Mantra({ scale = 1, align = 'right' as const }: { scale?: number; align?: 'left' | 'right' | 'center' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 * scale, textAlign: align }}>
      {['Journal', 'Analyze', 'Improve', 'Repeat'].map(w => (
        <div key={w} style={{ fontFamily: BODY, fontWeight: 600, fontSize: 20 * scale, letterSpacing: '0.34em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>{w}</div>
      ))}
    </div>
  );
}
