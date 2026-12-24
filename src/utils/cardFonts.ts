/** Syne and Space Grotesk for the exportable PnL cards. Only the app needs them,
 *  so the public pages never wait for Google Fonts. */
const HREF = 'https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@300;400;500;600;700&display=swap';

if (typeof document !== 'undefined' && !document.querySelector(`link[href="${HREF}"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = HREF;
  document.head.append(link);
}
export {};
