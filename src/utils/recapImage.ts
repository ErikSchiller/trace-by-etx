import i18n from '../i18n/i18n';
import { dayMonth } from '../i18n/labels';
import { fmtMoneyRaw as fmtMoney } from '../pages/Dashboard/format';
import type { RecapData } from './recap';

const BLUE = '#8db6ff';
const RED = '#ff8080';
const MUTED = '#a9b8d8';
const W = 1080;
const H = 1350;

/** Draws a branded, shareable recap card onto a canvas (portrait 1080x1350). */
export async function renderRecapCanvas(data: RecapData, symbol: string): Promise<HTMLCanvasElement> {
  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.ready; } catch { /* ignore */ }
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background
  ctx.fillStyle = '#071022';
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, 'rgba(79,143,255,0.28)');
  grad.addColorStop(0.5, 'rgba(79,143,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  const pad = 90;
  let y = 150;

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MUTED;
  ctx.font = "600 30px Onest, sans-serif";
  ctx.fillText(i18n.t('wr.c.head'), pad, y);
  y += 46;
  ctx.fillStyle = '#f2f6ff';
  ctx.font = "600 44px Onest, sans-serif";
  ctx.fillText(i18n.t('wr.range', { a: dayMonth(data.fromDate), b: dayMonth(data.toDate) }), pad, y);
  y += 40;
  ctx.fillStyle = MUTED;
  ctx.font = "400 28px Onest, sans-serif";
  ctx.fillText(`${i18n.t('wr.days', { count: data.tradingDays })}, ${i18n.t('pg.ops', { count: data.totalTrades })}`, pad, y);

  // Hero net PnL
  y += 120;
  ctx.fillStyle = MUTED;
  ctx.font = "600 28px Onest, sans-serif";
  ctx.fillText(i18n.t('wr.net'), pad, y);
  y += 124;
  ctx.fillStyle = data.netPnl >= 0 ? BLUE : RED;
  ctx.font = "600 130px Onest, sans-serif";
  ctx.fillText(fmtMoney(data.netPnl, symbol), pad, y);
  if (data.deltaPct !== null) {
    y += 50;
    ctx.fillStyle = data.deltaPct >= 0 ? BLUE : RED;
    ctx.font = "600 30px Onest, sans-serif";
    ctx.fillText(i18n.t('wr.vs', { p: `${data.deltaPct >= 0 ? '+' : ''}${data.deltaPct.toFixed(1)}%` }), pad, y);
  }

  // Stat tiles
  y += 90;
  const tiles: [string, string][] = [
    [i18n.t('wr.wr'), `${Math.round(data.winRate)}%`],
    [i18n.t('wr.pf'), isFinite(data.profitFactor) ? data.profitFactor.toFixed(2) : '∞'],
    [i18n.t('wr.wl'), data.avgWL.toFixed(2)],
  ];
  const tileW = (W - pad * 2 - 40) / 3;
  tiles.forEach((t, i) => {
    const x = pad + i * (tileW + 20);
    ctx.fillStyle = 'rgba(140,175,255,0.10)';
    roundRect(ctx, x, y, tileW, 150, 16); ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.font = "500 24px Onest, sans-serif";
    ctx.fillText(t[0], x + 24, y + 50);
    ctx.fillStyle = '#fff';
    ctx.font = "600 56px Onest, sans-serif";
    ctx.fillText(t[1], x + 24, y + 115);
  });

  // Best / worst trade
  y += 220;
  drawTradeLine(ctx, pad, y, i18n.t('wr.c.best'), data.bestTrade, BLUE, symbol);
  y += 130;
  drawTradeLine(ctx, pad, y, i18n.t('wr.c.worst'), data.worstTrade, RED, symbol);

  // Footer brand
  ctx.fillStyle = '#f2f6ff';
  ctx.font = "600 30px Onest, sans-serif";
  ctx.fillText('TRACE', pad, H - 80);
  ctx.fillStyle = MUTED;
  ctx.font = "400 26px Onest, sans-serif";
  ctx.fillText(i18n.t('wr.c.foot'), pad + 116, H - 80);

  return canvas;
}

function drawTradeLine(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, trade: RecapData['bestTrade'], color: string, symbol: string) {
  ctx.fillStyle = MUTED;
  ctx.font = "500 24px Onest, sans-serif";
  ctx.fillText(label, x, y);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = "600 40px Onest, sans-serif";
  if (!trade) { ctx.fillText('—', x, y + 52); return; }
  const dir = trade.direction === 'long' ? 'Long' : 'Short';
  ctx.fillText(`${trade.asset} ${dir}`, x, y + 52);
  ctx.fillStyle = color;
  ctx.textAlign = 'right';
  ctx.font = "600 44px Onest, sans-serif";
  ctx.fillText(fmtMoney(trade.pnl, symbol), W - 90, y + 52);
  ctx.textAlign = 'left';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy the recap image to the clipboard; falls back to a PNG download. */
export async function copyRecapImage(data: RecapData, symbol: string): Promise<'copied' | 'downloaded'> {
  const canvas = await renderRecapCanvas(data, symbol);
  const blob = await toBlob(canvas);
  try {
    const CI = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
    if (navigator.clipboard && CI) {
      await navigator.clipboard.write([new CI({ 'image/png': blob })]);
      return 'copied';
    }
  } catch { /* fall through */ }
  downloadBlob(blob, `trace-recap-${data.toDate}.png`);
  return 'downloaded';
}

/** Share the recap image via the Web Share API; falls back to copy/download. */
export async function shareRecapImage(data: RecapData, symbol: string): Promise<'shared' | 'copied' | 'downloaded'> {
  const canvas = await renderRecapCanvas(data, symbol);
  const blob = await toBlob(canvas);
  const file = new File([blob], `trace-recap-${data.toDate}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean; share?: (d: { files: File[]; title?: string; text?: string }) => Promise<void> };
  if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
    try { await nav.share({ files: [file], title: i18n.t('wr.shareT') }); return 'shared'; } catch { /* fall through */ }
  }
  return copyRecapImage(data, symbol);
}

/** Open a print window with the recap image so the user can save it as PDF. */
export async function downloadRecapPdf(data: RecapData, symbol: string): Promise<void> {
  const canvas = await renderRecapCanvas(data, symbol);
  const dataUrl = canvas.toDataURL('image/png');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><html><head><title>TRACE Recap ${data.toDate}</title><style>
    @page { margin: 0; }
    body { margin: 0; background: #0c0c0e; display: flex; align-items: center; justify-content: center; height: 100vh; }
    img { max-width: 100%; max-height: 100vh; }
  </style></head><body><img src="${dataUrl}" onload="setTimeout(function(){window.print();},300)" /></body></html>`);
  win.document.close();
}
