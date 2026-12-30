import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from '../../i18n/i18n';
import { dayMonth, errorLabel, sessionLabel, shortDate } from '../../i18n/labels';
import { useUserTrades, type Trade } from '../../store/tradeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { ProLock } from '../../components/UI/ProLock';
import { ImageLightbox } from '../../components/UI/ImageLightbox';
import { Btn, Card, EmptyState, Input, Segmented } from '../../components/noche/ui';
import { DirTag, TradeLine } from '../../components/noche/trade';
import { Icon } from '../../components/noche/icons';
import { fmtExact, fmtMoney } from '../Dashboard/format';
import './replay.css';

const PAGE = 40;
type Tab = 'data' | 'notes' | 'shots';
const price = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 5 });

/* Deterministic pseudo-random, so a trade always draws the same candles. */
function seededRandom(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  return () => { h = (Math.imul(48271, h) + 1) % 2147483647; return (h & 0x7fffffff) / 2147483647; };
}

/** Candles are illustrative (TRACE has no market data); entry, exit and stop are real. */
function CandleChart({ trade }: { trade: Trade }) {
  const { t } = useTranslation();
  const W = 700, H = 320, N = 24, IN = 6, OUT = 18;
  const { entryPrice: entry, exitPrice: exit, stopLoss: sl } = trade;
  const pad = Math.max(Math.abs(exit - entry) * 0.6, Math.abs(entry) * 0.0005 || 1);
  const min = Math.min(entry, exit) - pad, max = Math.max(entry, exit) + pad;
  const y = (p: number) => H - 26 - ((p - min) / (max - min)) * (H - 52);
  const candles = useMemo(() => {
    const rand = seededRandom(trade.id);
    let last = entry + (rand() - 0.5) * pad * 0.8;
    return Array.from({ length: N }, (_, i) => {
      const o = last;
      const c = i < IN ? entry + (rand() - 0.5) * pad * 0.5 : i <= OUT ? entry + (exit - entry) * ((i - IN) / (OUT - IN)) + (rand() - 0.5) * pad * 0.35 : exit + (rand() - 0.5) * pad * 0.4;
      last = c;
      return { o, c, h: Math.max(o, c) + rand() * pad * 0.18, l: Math.min(o, c) - rand() * pad * 0.18 };
    });
  }, [trade.id, entry, exit, pad]);
  const cw = W / N, x = (i: number) => i * cw + cw / 2;
  const win = trade.pnl >= 0;
  const level = (p: number, label: string, tone: 'win' | 'loss', right?: boolean) => <span className="rpl-lvl" data-tone={tone} data-right={right || undefined} style={{ top: `${(y(p) / H) * 100}%` }}>{label} {price(p)}</span>;
  return (
    <figure className="rpl-chart">
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('rpl.aria', { a: trade.asset, e: price(entry), x: price(exit) })}>
          {candles.map((c, i) => <g key={i} className={c.c >= c.o ? 'rpl-up' : 'rpl-dn'}><line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} /><rect x={x(i) - cw * 0.28} width={cw * 0.56} y={y(Math.max(c.o, c.c))} height={Math.max(2, Math.abs(y(c.o) - y(c.c)))} rx={2} /></g>)}
          <line x2={W} y1={y(entry)} y2={y(entry)} className="rpl-l" />
          <line x2={W} y1={y(exit)} y2={y(exit)} className={`rpl-l ${win ? '' : 'rpl-l--neg'}`} />
          {sl > min && sl < max && <line x2={W} y1={y(sl)} y2={y(sl)} className="rpl-l rpl-l--neg" />}
          <path d={`M${x(IN)} ${y(entry)}L${x(OUT)} ${y(exit)}`} className={`rpl-move ${win ? '' : 'rpl-l--neg'}`} />
          <circle cx={x(IN)} cy={y(entry)} r={6} className="rpl-dot" /><circle cx={x(OUT)} cy={y(exit)} r={6} className="rpl-dot" />
        </svg>
        {level(entry, t('rpl.entry'), 'win')}
        {level(exit, t('rpl.exit'), win ? 'win' : 'loss', true)}
        {sl > min && sl < max && level(sl, 'SL', 'loss')}
      </div>
      <figcaption className="n-mut-card n-small">{t('rpl.note')}</figcaption>
    </figure>
  );
}

export default function Replay() {
  const { t } = useTranslation();
  const trades = useUserTrades();
  const sym = useSettingsStore(s => s.currencySymbol);
  const [params] = useSearchParams();
  const [id, setId] = useState<string | null>(params.get('trade'));
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [tab, setTab] = useState<Tab>('data');
  const [shot, setShot] = useState<number | null>(null);

  const list = useMemo(() => { const q = search.trim().toUpperCase(); return q ? trades.filter(x => x.asset.toUpperCase().includes(q)) : trades; }, [trades, search]);
  const sel = trades.find(x => x.id === id) ?? null;
  const at = sel ? list.findIndex(x => x.id === sel.id) : -1;
  const open = (next?: Trade) => { if (next) { setId(next.id); setTab('data'); } };

  return (
    <ProLock feature={t('rpl.lock')} description={t('rpl.lockText')}>
      <div className="rpl" data-open={!!sel || undefined}>
        <Card as="section" index={1} className="rpl-list" aria-label={t('rpl.list')}>
          <Input type="search" aria-label={t('rpl.search')} placeholder={t('rpl.search')} value={search} onChange={e => { setSearch(e.target.value); setLimit(PAGE); }} />
          {list.length === 0 && <EmptyState title={t('rpl.none')} text={trades.length ? undefined : t('rpl.noneText')} action={trades.length === 0 && <Btn variant="secondary" size="sm" onClick={() => window.dispatchEvent(new CustomEvent('trace:open-add-trade'))}>{t('gal.add')}</Btn>} />}
          <div className="rpl-rows">{list.slice(0, limit).map(x => <div key={x.id} data-on={x.id === id || undefined}><TradeLine trade={x} symbol={sym} when={dayMonth(x.date)} onOpen={() => open(x)} /></div>)}</div>
          {list.length > limit && <Btn variant="ghost" block onClick={() => setLimit(n => n + PAGE)}>{t('rpl.more')}</Btn>}
        </Card>

        <div className="rpl-main">
          {!sel ? <Card index={2}><EmptyState icon={<Icon name="replay" size={24} />} title={t('rpl.pickT')} text={t('rpl.pickD')} /></Card> : (
            <>
              <Card index={2} as="section" aria-label={sel.asset}>
                <div className="rpl-head">
                  <Btn variant="ghost" size="sm" className="rpl-back" onClick={() => setId(null)}><Icon name="chevron" size={16} className="n-icon n-rot-l" />{t('rpl.back')}</Btn>
                  <div className="rpl-id"><h2>{sel.asset}</h2><DirTag direction={sel.direction} /><span className="n-mut-card">{shortDate(sel.date)}, {sel.time}</span></div>
                  <div className="rpl-nav">
                    <Btn variant="ghost" size="sm" disabled={at < 0 || at >= list.length - 1} onClick={() => open(list[at + 1])}>{t('rpl.prev')}</Btn>
                    <Btn variant="ghost" size="sm" disabled={at <= 0} onClick={() => open(list[at - 1])}>{t('rpl.next')}</Btn>
                  </div>
                </div>
                <p className="rpl-pnl"><b className={sel.pnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(sel.pnl, sym)}</b><span className="n-mut-card">R:R {(sel.realRR ?? 0).toFixed(2)}</span></p>
                {sel.inputMode === 'direct' ? <EmptyState title={t('rpl.directT')} text={t('rpl.directD')} /> : (
                  <>
                    <CandleChart trade={sel} />
                    <ol className="rpl-steps">
                      <li><span className="n-mut-card">{sel.time}</span>{t('rpl.entry')} <b>{price(sel.entryPrice)}</b></li>
                      <li><span className="n-mut-card">{t('rpl.float')}</span><b className={sel.grossPnl >= 0 ? 'n-pos' : 'n-neg'}>{fmtMoney(sel.grossPnl, sym)}</b></li>
                      <li><span className="n-mut-card">{t(`lbl.exit.${sel.exitType}`)}</span>{t('rpl.exit')} <b>{price(sel.exitPrice)}</b></li>
                    </ol>
                  </>
                )}
              </Card>
              <Card index={3}>
                <Segmented<Tab> inner aria-label={sel.asset} value={tab} onChange={setTab} options={(['data', 'notes', 'shots'] as const).map(v => ({ value: v, label: t(`rpl.tab.${v}`) }))} />
                {tab === 'data' && (
                  <>
                    <dl className="rpl-facts">
                      {([['setup', sel.setup || '—'], ['session', sessionLabel(t, sel.session)], ['mood', sel.needsDetails ? '—' : t(`lbl.mood.${sel.emotionalState}`)], ['plan', sel.needsDetails ? '—' : t(sel.isPlanBased ? 'rpl.yes' : 'rpl.no')], ['exit', sel.needsDetails ? '—' : t(`lbl.exit.${sel.exitType}`)], ['fee', fmtExact(sel.commission ?? 0, sym)], ['rr', (sel.realRR ?? 0).toFixed(2)], ['size', String(sel.positionSize)]] as [string, string][]).map(([k, v]) => <div key={k}><dt>{t(`rpl.f.${k}`)}</dt><dd>{v}</dd></div>)}
                    </dl>
                    {sel.errorTags.length > 0 && <div className="n-chips">{sel.errorTags.map(x => <span key={x} className="n-tag" data-tone="loss">{errorLabel(t, x)}</span>)}</div>}
                  </>
                )}
                {tab === 'notes' && ([['reason', sel.entryReason, 'noReason'], ['post', sel.postTradeNotes, 'noPost']] as const).map(([k, v, none]) => <div key={k} className="rpl-note"><h3 className="n-field-label">{t(`rpl.${k}`)}</h3><p className={v ? '' : 'n-mut-card'}>{v || t(`rpl.${none}`)}</p></div>)}
                {tab === 'shots' && (sel.screenshots.length === 0 ? <EmptyState title={t('rpl.noShots')} /> : <div className="rpl-shots">{sel.screenshots.map((src, i) => <button key={i} type="button" aria-label={t('rpl.shot', { n: i + 1 })} onClick={() => setShot(i)}><img src={src} alt="" /></button>)}</div>)}
              </Card>
            </>
          )}
        </div>
      </div>
      {sel && shot !== null && <ImageLightbox images={sel.screenshots} initialIndex={shot} isOpen onClose={() => setShot(null)} caption={sel.asset} tradeId={sel.id} />}
    </ProLock>
  );
}
