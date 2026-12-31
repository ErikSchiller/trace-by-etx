import { useEffect, useRef, lazy, Suspense, type ComponentType } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import i18n from './i18n/i18n';
// The landing is the only page in the main bundle: it must paint at once.
import Landing from './pages/Landing';
import { ProtectedRoute } from './components/Auth/ProtectedRoute';
import { ScrollToTop } from './components/ScrollToTop';
import { LogoMark } from './components/UI/LogoMark';
import { useSettingsStore } from './store/settingsStore';
import { useUpgradeModal } from './store/upgradeModalStore';
import { applyAccentColor } from './utils/export';

type Page = { default: ComponentType };
/** Lazy page of the app (or sign-in), downloaded together with the app's texts. */
const app = (load: () => Promise<Page>) => lazy(() => Promise.all([load(), import('./i18n/app')]).then(([m]) => m));
/** Lazy public page, downloaded together with the public pages' texts. */
const open = (load: () => Promise<Page>) => lazy(() => Promise.all([load(), import('./i18n/public')]).then(([m]) => m));

const loadLayout = () => import('./layouts/AppLayout');
const loadDashboard = () => import('./pages/Dashboard');
/** While someone signs in, get the first screen ready behind the form. */
const auth = (load: () => Promise<Page>) => app(() => load().then(m => { setTimeout(() => { void loadLayout(); void loadDashboard(); }, 1200); return m; }));

const LoginPage = auth(() => import('./pages/Auth/LoginPage'));
const RegisterPage = auth(() => import('./pages/Auth/RegisterPage'));
const ResetPassword = app(() => import('./pages/Auth/ResetPassword'));
const OnboardingPage = app(() => import('./pages/OnboardingPage'));
const AppLayout = app(() => { if (window.location.pathname === '/dashboard') void loadDashboard(); return loadLayout(); });
const UpgradeModal = app(() => import('./components/Modals/UpgradeModal'));

const Dashboard = app(loadDashboard);
const Journal = app(() => import('./pages/Journal'));
const Trades = app(() => import('./pages/Trades'));
const Notebook = app(() => import('./pages/Notebook'));
const Strategies = app(() => import('./pages/Strategies'));
const StrategyDetail = app(() => import('./pages/Strategies/Detail'));
const Calendar = app(() => import('./pages/Calendar'));
const DailyFlow = app(() => import('./pages/DailyFlow'));
const Brokers = app(() => import('./pages/Brokers'));
const Settings = app(() => import('./pages/Settings'));
const Reportes = app(() => import('./pages/Reportes'));
const Progress = app(() => import('./pages/Progress'));
const Replay = app(() => import('./pages/Replay'));
const Simulator = app(() => import('./pages/Simulator'));
const PropFirms = app(() => import('./pages/PropFirms'));
const PropFirmDetail = app(() => import('./pages/PropFirms/Detail'));
const Gallery = app(() => import('./pages/Gallery'));
const NotFound = app(() => import('./pages/NotFound'));

const Funciones = open(() => import('./pages/Funciones'));
const BrokersLanding = open(() => import('./pages/BrokersLanding'));
const Pricing = open(() => import('./pages/Pricing'));
const FAQ = open(() => import('./pages/FAQ'));
const Privacy = open(() => import('./pages/Legal/Privacy'));
const Terms = open(() => import('./pages/Legal/Terms'));
const CookiesPolicy = open(() => import('./pages/Legal/Cookies'));
const LegalNotice = open(() => import('./pages/Legal/LegalNotice'));
const Changelog = open(() => import('./pages/Changelog'));
const Roadmap = open(() => import('./pages/Roadmap'));

/** Downloaded the first time it is opened, then kept mounted so it can close with its own exit. */
function UpgradeGate() {
  const isOpen = useUpgradeModal(s => s.isOpen);
  const opened = useRef(false);
  if (isOpen) opened.current = true;
  return opened.current ? <Suspense fallback={null}><UpgradeModal /></Suspense> : null;
}

function LoadingScreen() {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <LogoMark symbolOnly size="xl" chevronColor="var(--logo-mark)" />
    </div>
  );
}

export default function App() {
  const accent = useSettingsStore(s => s.accentColor);
  useEffect(() => { applyAccentColor(accent); }, [accent]);
  useEffect(() => {
    const set = (l: string) => { document.documentElement.lang = l; };
    set(i18n.language);
    i18n.on('languageChanged', set);
    return () => i18n.off('languageChanged', set);
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          {/* Marketing pages */}
          <Route path="/funciones" element={<Funciones />} />
          <Route path="/brokers-soportados" element={<BrokersLanding />} />
          <Route path="/precios" element={<Pricing />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/privacidad" element={<Privacy />} />
          <Route path="/terminos" element={<Terms />} />
          <Route path="/cookies" element={<CookiesPolicy />} />
          <Route path="/aviso-legal" element={<LegalNotice />} />
          <Route path="/changelog" element={<Changelog />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute requireOnboarded={false} onlyDuringOnboarding>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/trades" element={<Trades />} />
            <Route path="/notebook" element={<Notebook />} />
            <Route path="/strategies" element={<Strategies />} />
            <Route path="/strategies/:id" element={<StrategyDetail />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/daily-flow" element={<DailyFlow />} />
            <Route path="/reports" element={<Reportes />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/replay" element={<Replay />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/prop-firms" element={<PropFirms />} />
            <Route path="/prop-firms/:id" element={<PropFirmDetail />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/brokers" element={<Brokers />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          {/* 404 catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <UpgradeGate />
    </BrowserRouter>
  );
}
