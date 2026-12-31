import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import i18n, { useTranslation } from '../../i18n/i18n';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore, type Currency, type Settings as SettingsShape, TIMEZONES } from '../../store/settingsStore';
import { useTradeStore, useUserTrades } from '../../store/tradeStore';
import { useNotebookStore } from '../../store/notebookStore';
import { useUserAccounts } from '../../store/propFirmStore';
import { useQuickLog } from '../../store/quickLogStore';
import { useStrategyStore } from '../../store/strategyStore';
import { useDayPanel } from '../../store/dayPanelStore';
import { moneyHidden } from '../../store/privacyStore';
import { useUpgradeModal } from '../../store/upgradeModalStore';
import { usePlan } from '../../hooks/usePlan';
import { useToast } from '../../components/UI/ToastProvider';
import { ProLock } from '../../components/UI/ProLock';
import { Toggle } from '../../components/UI/Toggle';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { CsvImport, downloadCsvTemplate } from '../../components/CsvImport';
import { VARIANTS, isCurrentVariant } from '../../components/PnLCard';
import { Bar, Btn, Card, Input, Modal, Segmented, Select } from '../../components/noche/ui';
import { Icon } from '../../components/noche/icons';
import { LookPicker } from '../../looks/LookPicker';
import { exportToCSV, exportToJSON, applyAccentColor } from '../../utils/export';
import { localDateKey } from '../../utils/dates';
import { previewSound } from '../../utils/sounds';
import { isAffiliateVisible, setAffiliateVisible } from '../../config/affiliates';
import './settings.css';

const SECTIONS = ['profile', 'appearance', 'trading', 'plan', 'notifications', 'language', 'security', 'data', 'danger'] as const;
type SectionKey = typeof SECTIONS[number];
const ACCENT_COLORS = ['#4f8fff', '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#06b6d4', '#ffffff'];

/** Resize an image data URL to a square 200x200 JPEG. */
function resizeAvatar(dataUrl: string): Promise<string> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const size = 200, canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(dataUrl); return; }
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
function getInitials(name: string) {
  const p = name.trim().split(/\s+/);
  if (!p[0]) return '?';
  return (p.length === 1 ? p[0].slice(0, 2) : p[0][0] + p[p.length - 1][0]).toUpperCase();
}

/** Fields committed with the save bar; the rest apply at once. */
type Draft = Pick<SettingsShape, 'accountSize' | 'dailyLossLimit' | 'defaultCommission' | 'defaultMultiplier' | 'currency' | 'timezone' | 'defaultInputMode' | 'numberFormat' | 'dateFormat'> & { name: string };

export default function Settings() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const wanted = params.get('s') as SectionKey;
  const section: SectionKey = SECTIONS.includes(wanted) ? wanted : 'profile';
  const user = useAuthStore(s => s.user);
  const updateUser = useAuthStore(s => s.updateUser);
  const updateAvatar = useAuthStore(s => s.updateAvatar);
  const downgrade = useAuthStore(s => s.downgradeToFree);
  const st = useSettingsStore();
  const trades = useUserTrades();
  const clearTrades = useTradeStore(s => s.clearAll);
  const clearNotes = useNotebookStore(s => s.clearAll);
  const allNotes = useNotebookStore(s => s.notes);
  const accounts = useUserAccounts();
  const { push } = useToast();
  const openUpgrade = useUpgradeModal(s => s.open);
  const { isPro, features, plan } = usePlan();

  const base: Draft = useMemo(() => ({
    name: user?.name ?? '', accountSize: st.accountSize, dailyLossLimit: st.dailyLossLimit, defaultCommission: st.defaultCommission, defaultMultiplier: st.defaultMultiplier,
    currency: st.currency, timezone: st.timezone, defaultInputMode: st.defaultInputMode, numberFormat: st.numberFormat, dateFormat: st.dateFormat,
  }), [user?.name, st.accountSize, st.dailyLossLimit, st.defaultCommission, st.defaultMultiplier, st.currency, st.timezone, st.defaultInputMode, st.numberFormat, st.dateFormat]);
  const [draft, setDraft] = useState<Draft>(base);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base);
  const setD = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft(d => ({ ...d, [k]: v }));
  const save = () => {
    const { name, ...rest } = draft;
    const clean = name.trim();
    if (clean && clean !== user?.name) updateUser({ name: clean });
    st.updateSettings(rest);
    setDraft(d => ({ ...d, name: clean || (user?.name ?? '') }));
    push({ kind: 'success', text: t('set.saved') });
  };

  const navRef = useRef<HTMLDivElement>(null);
  // On a phone the sections scroll sideways: keep the current one in view.
  useEffect(() => {
    const on = navRef.current?.querySelector<HTMLElement>('[aria-current]'), box = on?.parentElement;
    if (on && box) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2 });
  }, [section]);

  const avatarRef = useRef<HTMLInputElement>(null);
  const [affVisible, setAffVisible] = useState(isAffiliateVisible());
  const [setup, setSetup] = useState('');
  const [ask, setAsk] = useState<'wipe' | 'account' | 'plan' | null>(null);
  if (!user) return null;

  const onAvatar = (file?: File) => {
    if (!file?.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async () => { updateAvatar(await resizeAvatar(reader.result as string)); push({ kind: 'success', text: t('set.photoOk') }); };
    reader.readAsDataURL(file);
  };
  const setLang = (lang: 'es' | 'en') => { st.updateSettings({ language: lang }); void i18n.changeLanguage(lang); push({ kind: 'success', text: i18n.t('toast.languageUpdated') }); };
  const pickColor = (hex: string) => { st.updateSettings({ accentColor: hex }); applyAccentColor(hex); };
  const addSetup = () => { if (setup.trim()) { st.addSetup(setup.trim()); setSetup(''); } };
  const later = () => push({ kind: 'info', text: t('set.later') });
  const soon = <span className="n-tag">{t('set.soon')}</span>;

  const lab = (k: string) => t(`set.r.${k}.0`);
  const row = (k: string, control: ReactNode, wide?: boolean) => (
    <div key={k} className="set-row" data-wide={wide || undefined}>
      <div><b>{lab(k)}</b><p className="n-mut-card n-small">{t(`set.r.${k}.1`)}</p></div>
      <div className="set-row__c">{control}</div>
    </div>
  );
  const sw = (k: string, on: boolean, set: (v: boolean) => void) => row(k, <Toggle aria-label={lab(k)} checked={on} onChange={set} />);
  const flag = (k: string, key: 'compactMode' | 'syneNumbers' | 'celebrationsEnabled' | 'cardSuggest' | 'notifyRisk' | 'notifyStreak' | 'notifyWeekly') => sw(k, st[key], v => st.updateSettings({ [key]: v }));
  const num = (k: string, key: 'accountSize' | 'dailyLossLimit' | 'defaultCommission' | 'defaultMultiplier', fallback = 0, money?: boolean) =>
    row(k, <div className="set-num">{money && <span aria-hidden="true">{st.currencySymbol}</span>}<Input type="number" aria-label={lab(k)} value={draft[key]} onChange={e => setD(key, parseFloat(e.target.value) || fallback)} /></div>);
  const sel = (k: string, value: string, set: (v: string) => void, options: [string, string][]) => row(k, <Select aria-label={lab(k)} value={value} onChange={e => set(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>);
  const seg = (k: string, value: string, set: (v: string) => void, options: [string, string][]) => row(k, <Segmented inner aria-label={lab(k)} value={value} onChange={set} options={options.map(([v, l]) => ({ value: v, label: l }))} />);

  const used = trades.filter(x => x.date.startsWith(localDateKey().slice(0, 7))).length;
  const variant = isCurrentVariant(st.cardDefaultVariant) ? st.cardDefaultVariant : 'radar';

  const body: Record<SectionKey, () => ReactNode> = {
    profile: () => (
      <>
        {row('photo', <>
          {user.avatar ? <img className="set-ava" src={user.avatar} alt="" /> : <span className="set-ava" aria-hidden="true">{getInitials(draft.name || user.name)}</span>}
          <Btn variant="ghost" size="sm" onClick={() => avatarRef.current?.click()}>{t('set.upload')}</Btn>
          {user.avatar && <button type="button" className="n-link n-neg" onClick={() => { updateAvatar(undefined); push({ kind: 'success', text: t('set.photoGone') }); }}>{t('lbl.delete')}</button>}
          <input ref={avatarRef} type="file" accept="image/*" hidden onChange={e => { onAvatar(e.target.files?.[0]); e.target.value = ''; }} />
        </>)}
        {row('name', <Input aria-label={lab('name')} value={draft.name} onChange={e => setD('name', e.target.value)} />)}
        {row('email', <><Input aria-label={lab('email')} value={user.email} readOnly className="n-input set-ro" /><button type="button" className="n-link" onClick={later}>{t('set.change')}</button></>)}
        {sel('tz', draft.timezone, v => setD('timezone', v), TIMEZONES.map(z => [z.value, t(`set.tz.${z.value}`, { defaultValue: z.label })]))}
      </>
    ),
    appearance: () => (<>
      <LookPicker />
      <ProLock feature={t('settings.appearance')} description={t('set.sub.appearance')}>
        {row('accent', <div className="set-colors">
          {ACCENT_COLORS.map(hex => <button key={hex} type="button" aria-label={t('set.color', { c: hex })} aria-pressed={st.accentColor.toLowerCase() === hex} style={{ background: hex }} onClick={() => pickColor(hex)} />)}
          <input type="color" aria-label={t('set.custom')} title={t('set.custom')} value={st.accentColor} onChange={e => pickColor(e.target.value)} />
        </div>, true)}
        {flag('compact', 'compactMode')}
        {seg('density', st.density, v => st.updateSettings({ density: v as SettingsShape['density'] }), [['comfortable', t('set.comfortable')], ['standard', t('set.standard')], ['compact', t('set.compact')]])}
        {flag('big', 'syneNumbers')}
        {flag('party', 'celebrationsEnabled')}
        <h3 className="n-card-title set-h">{t('set.cards')}</h3>
        {/* The stored union still lists the retired designs; the card dialog reads the current ids. */}
        {sel('cardV', variant, v => st.updateSettings({ cardDefaultVariant: v as unknown as SettingsShape['cardDefaultVariant'] }), VARIANTS.map(v => [v.id, v.name]))}
        {seg('cardF', st.cardDefaultFormat, v => st.updateSettings({ cardDefaultFormat: v as SettingsShape['cardDefaultFormat'] }), [['vertical', t('set.vertical')], ['square', t('set.square')]])}
        {row('handle', <Input aria-label={lab('handle')} placeholder={t('set.handlePh')} value={st.cardHandle} onChange={e => st.updateSettings({ cardHandle: e.target.value })} />)}
        {flag('suggest', 'cardSuggest')}
      </ProLock>
    </>),
    trading: () => (
      <>
        {num('size', 'accountSize', 0, true)}
        {num('daily', 'dailyLossLimit', 0, true)}
        {num('fee', 'defaultCommission')}
        {num('mult', 'defaultMultiplier', 1)}
        {sel('cur', draft.currency, v => setD('currency', v as Currency), [['EUR', 'EUR (€)'], ['USD', 'USD ($)'], ['GBP', 'GBP (£)']])}
        {seg('mode', draft.defaultInputMode, v => setD('defaultInputMode', v as Draft['defaultInputMode']), [['direct', t('set.direct')], ['calculated', t('set.calc')]])}
        <h3 className="n-card-title set-h">{t('set.setups')}</h3>
        <div className="n-chips">{st.setups.map(s => <button key={s} type="button" className="n-chip" aria-label={t('set.rmSetup', { v: s })} onClick={() => st.removeSetup(s)}>{s}<Icon name="close" size={12} /></button>)}</div>
        <form className="set-add" onSubmit={e => { e.preventDefault(); addSetup(); }}><Input aria-label={t('set.newSetup')} placeholder={t('set.newSetup')} value={setup} onChange={e => setSetup(e.target.value)} /><Btn type="submit" variant="ghost" disabled={!setup.trim()}>{t('lbl.add')}</Btn></form>
      </>
    ),
    plan: () => (
      <>
        <div className="n-inner set-plan">
          <div className="n-sp"><h3 className="n-card-title">{t(`plan.${plan}`)}</h3>{isPro && <Btn variant="ghost" size="sm" onClick={later}>{t('set.manage')}</Btn>}</div>
          {!isPro ? (
            <>
              <div><div className="n-sp n-small"><span className="n-mut-card">{t('set.month')}</span><b>{used} / {features.maxTradesPerMonth}</b></div><Bar pct={Math.min(100, (used / features.maxTradesPerMonth) * 100)} label={t('set.month')} /></div>
              <p>{t('set.unlock')}</p>
              <div className="n-chips">{(t('set.perks', { returnObjects: true }) as unknown as string[]).map(p => <span key={p} className="n-tag">{p}</span>)}</div>
              <Btn onClick={() => openUpgrade()}>{t('set.plans')}</Btn>
            </>
          ) : (
            <>
              {user.planExpiresAt && <p>{t('set.renews', { d: new Date(user.planExpiresAt).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>}
              {user.billingCycle && <p className="n-mut-card">{t(user.billingCycle === 'annual' ? 'set.annual' : 'set.monthly')}</p>}
              <button type="button" className="n-link n-neg" onClick={() => setAsk('plan')}>{t('set.cancelPlan')}</button>
            </>
          )}
        </div>
        {isPro && <><h3 className="n-card-title set-h">{t('set.bills')}</h3><p className="n-mut-card">{t('set.noBills')}</p></>}
      </>
    ),
    notifications: () => (
      <>
        {flag('risk', 'notifyRisk')}
        {flag('streak', 'notifyStreak')}
        {flag('weekly', 'notifyWeekly')}
        {row('market', <>{soon}<Toggle aria-label={lab('market')} checked={false} onChange={() => {}} disabled /></>)}
        {sw('sound', st.soundsEnabled, v => st.updateSettings({ soundsEnabled: v }))}
        <div className="n-chips set-snd">{(['positive', 'alert', 'success'] as const).map(k => <button key={k} type="button" className="n-chip" aria-label={t('set.play', { v: t(`set.snd.${k}`) })} onClick={() => previewSound(k)}>{t(`set.snd.${k}`)}</button>)}</div>
        {sw('aff', affVisible, v => { setAffiliateVisible(v); setAffVisible(v); })}
      </>
    ),
    language: () => (
      <>
        {sel('lang', st.language, v => setLang(v as 'es' | 'en'), [['es', 'Español'], ['en', 'English']])}
        {sel('num', draft.numberFormat, v => setD('numberFormat', v as Draft['numberFormat']), [['es', t('set.numEs')], ['us', t('set.numUs')]])}
        {sel('date', draft.dateFormat, v => setD('dateFormat', v as Draft['dateFormat']), [['dmy', t('set.dmy')], ['mdy', t('set.mdy')], ['ymd', t('set.ymd')]])}
      </>
    ),
    security: () => (
      <>
        {row('pass', <Btn variant="ghost" size="sm" onClick={later}>{lab('pass')}</Btn>)}
        {row('sess', <span className="n-mut-card">{t('set.only')}</span>)}
        {row('twofa', soon)}
      </>
    ),
    data: () => (
      <ProLock feature={t('settings.data')} description={t('set.sub.data')}>
        {row('csv', <Btn variant="ghost" size="sm" onClick={() => { exportToCSV(trades); push({ kind: 'success', text: t('set.csvOk') }); }}>{t('set.dlCsv')}</Btn>)}
        {row('json', <Btn variant="ghost" size="sm" onClick={() => { exportToJSON({ trades, notes: allNotes, settings: { ...st, hideMoney: moneyHidden(), quickLog: useQuickLog.getState().last[user.id], dayPanelOpen: useDayPanel.getState().open }, propFirmAccounts: accounts, strategies: useStrategyStore.getState().strategies.filter(s => s.userId === user.id) }); push({ kind: 'success', text: t('set.jsonOk') }); }}>{t('set.dlJson')}</Btn>)}
        {row('imp', <button type="button" className="n-link" onClick={() => { downloadCsvTemplate(); push({ kind: 'success', text: t('brk.tplOk') }); }}>{t('brk.tpl')}</button>)}
        <CsvImport />
      </ProLock>
    ),
    danger: () => (
      <>
        {row('wipe', <Btn variant="danger" size="sm" onClick={() => setAsk('wipe')}>{t('set.wipeGo')}</Btn>)}
        {row('del', <Btn variant="danger" size="sm" onClick={() => setAsk('account')}>{lab('del')}</Btn>)}
      </>
    ),
  };

  return (
    <div className="set" ref={navRef}>
      <Card as="nav" index={1} className="set-nav" aria-label={t('set.nav')}>
        {SECTIONS.map(s => <button key={s} type="button" aria-current={s === section ? 'true' : undefined} data-danger={s === 'danger' || undefined} onClick={() => setParams({ s }, { replace: true })}>{t(`settings.${s}`)}</button>)}
        <Link to="/changelog" className="n-link">{t('set.changelog')}</Link>
      </Card>
      <Card as="section" index={2} aria-label={t(`settings.${section}`)}>
        <h2 className="n-title set-title">{t(`settings.${section}`)}</h2>
        <p className="n-mut-card">{t(`set.sub.${section}`)}</p>
        <div className="set-body">{body[section]()}</div>
      </Card>
      {dirty && (
        <div className="set-save" role="status"><span>{t('set.unsaved')}</span><Btn variant="ghost" size="sm" onClick={() => setDraft(base)}>{t('set.discard')}</Btn><Btn size="sm" onClick={save}>{t('lbl.save')}</Btn></div>
      )}

      <TypedConfirm open={ask === 'wipe'} title={t('set.wipeT')} desc={t('set.wipeD', { w: t('set.wipeW') })} expected={t('set.wipeW')} cta={t('set.wipeGo')} onCancel={() => setAsk(null)}
        onConfirm={() => { clearTrades(); clearNotes(); useQuickLog.getState().forget(user.id); useStrategyStore.getState().clearUser(user.id); push({ kind: 'success', text: t('set.wiped') }); setAsk(null); }} />
      <TypedConfirm open={ask === 'account'} title={t('set.delT')} desc={t('set.delD', { e: user.email })} expected={user.email} cta={lab('del')} onCancel={() => setAsk(null)}
        onConfirm={() => { push({ kind: 'info', text: t('set.delSoon') }); setAsk(null); }} />
      <ConfirmDialog open={ask === 'plan'} title={t('set.cancelT')} description={t('set.cancelD')} confirmText={t('set.cancelPlan')} destructive onCancel={() => setAsk(null)}
        onConfirm={() => { downgrade(); push({ kind: 'success', text: t('set.cancelled') }); setAsk(null); }} />
    </div>
  );
}

function TypedConfirm({ open, title, desc, expected, cta, onConfirm, onCancel }: { open: boolean; title: string; desc: string; expected: string; cta: string; onConfirm: () => void; onCancel: () => void }) {
  return <Modal open={open} onClose={onCancel} label={title} width={440}><TypedBody {...{ title, desc, expected, cta, onConfirm, onCancel }} /></Modal>;
}
/** Mounted with the dialog, so the typed text starts empty every time. */
function TypedBody({ title, desc, expected, cta, onConfirm, onCancel }: { title: string; desc: string; expected: string; cta: string; onConfirm: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const ok = value.trim().toLowerCase() === expected.trim().toLowerCase();
  return (
    <form onSubmit={e => { e.preventDefault(); if (ok) onConfirm(); }}>
      <h2 className="n-card-title">{title}</h2>
      <p className="n-mut-card set-typed">{desc}</p>
      <Input data-autofocus aria-label={t('set.confirmL')} value={value} autoComplete="off" onChange={e => setValue(e.target.value)} />
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onCancel}>{t('lbl.cancel')}</Btn><Btn type="submit" variant="danger" disabled={!ok}>{cta}</Btn></div>
    </form>
  );
}
