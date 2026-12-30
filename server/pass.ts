import { createHmac, timingSafeEqual } from 'node:crypto';

const NAME = 'trace_pass';
const MIN = 16;

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const sign = (key: string, text: string) => createHmac('sha256', key).update(text).digest('base64url');

/** The key set in Vercel, or '' when it is missing or too short to be safe. */
function key() {
  const k = process.env.TRACE_KEY ?? '';
  return k.length >= MIN ? k : '';
}

export function isKey(given: string) {
  const k = key();
  return !!k && same(sign(k, given), sign(k, k));
}

/** Changing TRACE_KEY and redeploying closes every open session. */
export function passCookie() {
  return `${NAME}=${sign(key(), 'trace-pass-v1')}; Path=/; Max-Age=${60 * 60 * 24 * 180}; HttpOnly; Secure; SameSite=Lax`;
}

export function hasPass(request: Request) {
  const k = key();
  const cookie = request.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(`${NAME}=`))?.slice(NAME.length + 1);
  return !!k && !!cookie && same(cookie, sign(k, 'trace-pass-v1'));
}
