import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../i18n/i18n';
import { onboardingText } from '../i18n/labels';
import { useAuthStore } from '../store/authStore';
import { LogoMark } from '../components/UI/LogoMark';
import { NocheScene } from '../components/noche/NocheScene';
import { Btn, Check } from '../components/noche/ui';
import { Reveal } from '../components/noche/motion';
import { usePageTitle } from '../hooks/usePageTitle';
import { joinAiWaitlist } from '../config/tracer-ai-content';
import './Auth/auth.css';

/* The Spanish titles are what the profile stores; they are translated on screen only. */
type Option = [title: string, desc: string];
const EXPERIENCE: Option[] = [
  ['Menos de 1 año', 'Estoy empezando a entender los mercados'], ['1 a 3 años', 'Ya tengo estrategia, busco consistencia'],
  ['3 a 5 años', 'Soy rentable pero quiero escalar'], ['Más de 5 años', 'Trader avanzado o prop firm'],
];
const MARKETS: Option[] = [
  ['Futuros', 'NQ, ES, CL...'], ['Forex', 'EUR/USD, GBP/USD...'], ['Acciones', 'AAPL, TSLA...'],
  ['Crypto', 'BTC, ETH...'], ['Opciones', 'Calls, puts, spreads'], ['Índices CFD', 'SPX, NDX, DAX...'],
];
const CHALLENGE: Option[] = [
  ['Psicología y disciplina', 'FOMO, revenge trading, salir antes de tiempo'], ['Gestión del riesgo', 'Tamaño de posición, stop loss, drawdown'],
  ['Encontrar y ejecutar setups', 'Identificar entradas de calidad con consistencia'], ['Analizar mis resultados', 'No sé qué está funcionando y qué no'],
];
const GOAL: Option[] = [
  ['Ser consistente mes a mes', 'Resultados estables, sin grandes rachas negativas'], ['Pasar una evaluación Prop Firm', 'FTMO, MyForexFunds, The Funded Trader...'],
  ['Escalar mi cuenta', 'Tengo edge, quiero aumentar el tamaño'], ['Vivir del trading', 'Mi objetivo final es esto como profesión'],
];
const PROP_FIRMS: Option[] = [
  ['TopStep', 'Futuros'], ['Apex', 'Futuros'], ['Take Profit Trader', 'Futuros'],
  ['FTMO', 'Forex / CFDs'], ['MyFundedFutures', 'Futuros'], ['Otra', 'No está en la lista'],
];
type Ai = 'high' | 'medium' | 'none';
type Question = 'experience' | 'markets' | 'challenge' | 'propFirms' | 'goal' | 'ai';
const STEPS = 7;

export default function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('ob.title'));
  const setOnboardingComplete = useAuthStore(s => s.setOnboardingComplete);
  const logout = useAuthStore(s => s.logout);
  const userEmail = useAuthStore(s => s.user?.email);
  const [step, setStep] = useState(1);
  const [experience, setExperience] = useState('');
  const [markets, setMarkets] = useState<string[]>([]);
  const [challenge, setChallenge] = useState('');
  const [goal, setGoal] = useState('');
  const [propFirms, setPropFirms] = useState<string[]>([]);
  const [ai, setAi] = useState<Ai | null>(null);

  const next = () => { setStep(s => s + 1); window.scrollTo(0, 0); };
  const finish = (interest: Ai | null) => {
    setOnboardingComplete({ experience, markets, challenge, goal, propFirms, ...(interest ? { aiInterest: interest } : {}) });
    if ((interest === 'high' || interest === 'medium') && userEmail) joinAiWaitlist(userEmail);
    navigate('/dashboard');
  };
  const flip = (set: React.Dispatch<React.SetStateAction<string[]>>) => (v: string) => set(c => (c.includes(v) ? c.filter(x => x !== v) : [...c, v]));
  const tx = (s: string) => onboardingText(t, s);

  const ask = (q: Question, options: Option[], on: (v: string) => boolean, pick: (v: string) => void, o: { multi?: boolean; sub?: boolean; ok: boolean; cta?: string; go?: () => void; extra?: ReactNode }) => (
    <Reveal key={q} index={0} className="ob-step" data-two={o.multi || undefined}>
      <p className="n-mut n-small n-scrim">{t('ob.step', { n: step - 1, m: STEPS - 1 })}</p>
      <h1 className="n-scrim">{t(`ob.q.${q}`)}</h1>
      {o.sub && <p className="n-mut n-scrim">{t(`ob.s.${q}`)}</p>}
      <div className="ob-opts" role={o.multi ? 'group' : 'radiogroup'} aria-label={t(`ob.q.${q}`)}>
        {options.map(([id, desc]) => {
          const active = on(id), title = q === 'ai' ? t(`ob.ai.${id}`) : tx(id);
          return (
            <button key={id} type="button" {...(o.multi ? { 'aria-pressed': active } : { role: 'radio', 'aria-checked': active })} onClick={() => pick(id)}>
              <Check on={active} /><span><b>{title}</b>{desc && <small>{tx(desc)}</small>}</span>
            </button>
          );
        })}
      </div>
      <div className="ob-go">
        <Btn variant="glass" onClick={() => setStep(s => s - 1)}>{t('ob.back')}</Btn>
        <Btn disabled={!o.ok} onClick={o.go ?? next}>{o.cta ?? t('ob.next')}</Btn>
        {o.extra}
      </div>
    </Reveal>
  );

  return (
    <>
      <NocheScene cam="dash" hero={step === 1} />
      <div className="n-app ob">
        <div className="ob-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(step - 1) / (STEPS - 1)})` }} /></div>
        <header className="ob-top">
          <Link to="/" aria-label="TRACE"><LogoMark size="md" showByEtx={false} /></Link>
          <Btn variant="glass" size="sm" onClick={() => { logout(); navigate('/'); }}>{t('userMenu.logout')}</Btn>
        </header>
        <main className="ob-main">
          {step === 1 && (
            <Reveal index={0} className="ob-step">
              <h1 className="n-scrim">{t('ob.hi')}</h1>
              <p className="n-mut n-scrim">{t('ob.hiSub')}</p>
              <div className="ob-go" style={{ marginTop: 30 }}><Btn onClick={next}>{t('ob.start')}</Btn></div>
            </Reveal>
          )}
          {step === 2 && ask('experience', EXPERIENCE, v => v === experience, setExperience, { ok: !!experience })}
          {step === 3 && ask('markets', MARKETS, v => markets.includes(v), flip(setMarkets), { multi: true, sub: true, ok: markets.length > 0 })}
          {step === 4 && ask('challenge', CHALLENGE, v => v === challenge, setChallenge, { ok: !!challenge })}
          {step === 5 && ask('propFirms', PROP_FIRMS, v => propFirms.includes(v), flip(setPropFirms), { multi: true, sub: true, ok: true, cta: propFirms.length ? undefined : t('ob.skip') })}
          {step === 6 && ask('goal', GOAL, v => v === goal, setGoal, { ok: !!goal })}
          {step === 7 && ask('ai', [['high', t('ob.ai.highD')], ['medium', t('ob.ai.mediumD')], ['none', '']], v => v === ai, v => setAi(v as Ai), {
            sub: true, ok: !!ai, cta: t('ob.finish'), go: () => finish(ai), extra: <Btn variant="glass" onClick={() => finish('none')}>{t('ob.later')}</Btn>,
          })}
        </main>
      </div>
    </>
  );
}
