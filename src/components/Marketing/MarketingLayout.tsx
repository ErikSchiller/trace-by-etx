import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CookiesBanner } from '../CookiesBanner';
import { NocheScene } from '../noche/NocheScene';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useHashScroll } from './useHashScroll';
import './marketing.css';

/** Every public page except the landing: a still Noche scene under a dark veil. */
export function MarketingLayout({ children, title }: { children: ReactNode; title?: string }) {
  usePageTitle(title);
  useHashScroll();
  return (
    <div className="mk mk--page" data-look="noche">
      <NocheScene cam="rep" hero={false} />
      <Navbar />
      <main className="mk-w mk-main">{children}</main>
      <Footer />
      <CookiesBanner />
    </div>
  );
}

export default MarketingLayout;
