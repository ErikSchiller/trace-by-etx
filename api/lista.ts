/**
 * Sign-ups. Brevo sends the confirmation email and only adds the person to the
 * list once they open its link, so nothing is stored here.
 *
 * Vercel: BREVO_API_KEY, BREVO_LIST_ID, BREVO_TEMPLATE_ID (a double opt-in
 * template with {{ params.DOIurl }}). Brevo: a text attribute named ORIGEN.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (body.web) return Response.json({ ok: true }); // hidden field: only bots fill it in
  if (email.length > 254 || !EMAIL.test(email)) return fail('email', 400);

  const { BREVO_API_KEY, BREVO_LIST_ID, BREVO_TEMPLATE_ID } = process.env;
  if (!BREVO_API_KEY || !BREVO_LIST_ID || !BREVO_TEMPLATE_ID) {
    console.error('lista: faltan variables de Brevo');
    return fail('config', 503);
  }
  const from = typeof body.de === 'string' && /^[a-z0-9-]{1,30}$/.test(body.de) ? body.de : 'directo';
  try {
    const res = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        email,
        includeListIds: [Number(BREVO_LIST_ID)],
        templateId: Number(BREVO_TEMPLATE_ID),
        redirectionUrl: new URL('/lista#confirmado', request.url).href,
        attributes: { ORIGEN: from },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return Response.json({ ok: true });
    const { code } = (await res.json().catch(() => null) ?? {}) as { code?: string };
    console.error('lista: Brevo respondió', res.status, code); // never the email
  } catch (e) {
    console.error('lista: Brevo no respondió', (e as Error).name);
  }
  return fail('envio', 502);
}
