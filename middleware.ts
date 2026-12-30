import { next, rewrite } from '@vercel/functions/middleware';
import { hasPass } from './server/pass.js';

/**
 * Before launch only the sign-up page is public. The app is served to whoever
 * opened /entrar with the key (TRACE_KEY in Vercel); everyone else never gets
 * its files. Without TRACE_KEY it stays closed.
 *
 * Launch day: set TRACE_OPEN=1 in Vercel and redeploy, or delete this file.
 */
export const config = {
  runtime: 'nodejs',
  // Skipped on purpose: the sign-up page's own files and the API.
  matcher: ['/((?!api/|lista/|fonts/|noche/noche|favicon\\.svg|app-icon\\.svg|og-image\\.png).*)'],
};

const PAGES: Record<string, string> = {
  '/': '/lista/index.html',
  '/privacidad': '/lista/privacidad.html',
  '/aviso-legal': '/lista/aviso-legal.html',
};

export default function middleware(request: Request) {
  const path = new URL(request.url).pathname.replace(/(.)\/$/, '$1');
  const to = (file: string) => rewrite(new URL(file, request.url), { headers: { 'cache-control': 'no-store' } });

  if (path === '/entrar') return to('/lista/entrar.html');
  if (path === '/lista') return to('/lista/index.html');
  if (process.env.TRACE_OPEN === '1' || hasPass(request)) return next();
  if (PAGES[path]) return to(PAGES[path]);
  if (/\.\w+$/.test(path)) return new Response('Not found', { status: 404 });
  return new Response(null, { status: 307, headers: { location: '/', 'cache-control': 'no-store' } });
}
