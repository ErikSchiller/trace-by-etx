import { isKey, passCookie } from '../server/pass.js';

/** Checks the key from /entrar and leaves the cookie that middleware.ts looks for. */
export async function POST(request: Request) {
  const { clave } = (await request.json().catch(() => null) ?? {}) as { clave?: unknown };
  if (typeof clave !== 'string' || !isKey(clave)) {
    await new Promise(r => setTimeout(r, 800)); // slows down guessing
    return Response.json({ ok: false }, { status: 401 });
  }
  return Response.json({ ok: true }, { headers: { 'set-cookie': passCookie(), 'cache-control': 'no-store' } });
}
