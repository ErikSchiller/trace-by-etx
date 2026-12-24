import { Component, type ErrorInfo, type ReactNode } from 'react';
import i18n from '../i18n/i18n';
import { LogoMark } from './UI/LogoMark';

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the full error debuggable in the console.
    console.error('[TRACE] Uncaught error:', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main className="n-app n-404 n-crash">
        <LogoMark symbolOnly size="xl" />
        <h1 className="n-title">{i18n.t('eb.title')}</h1>
        <p className="n-mut">{i18n.t('eb.text')}</p>
        <div>
          <button type="button" className="n-btn" onClick={() => window.location.reload()}>{i18n.t('eb.reload')}</button>
          <button type="button" className="n-btn n-btn--glass" onClick={() => { window.location.href = '/'; }}>{i18n.t('eb.home')}</button>
        </div>
        <details><summary>{i18n.t('eb.tech')}</summary><pre>{error.name}: {error.message}{'\n'}{error.stack?.slice(0, 600)}</pre></details>
      </main>
    );
  }
}

export default ErrorBoundary;
