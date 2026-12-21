import { NextRequest, NextResponse } from 'next/server';
import { contactSchema } from '@/lib/contact-schema';
import { deliverLead } from '@/lib/contact-delivery';
import { createRateLimiter } from '@/lib/rate-limit';
import { turnstileEnabled, verifyTurnstile } from '@/lib/turnstile';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BODY_BYTES = 32 * 1024;
const isLimited = createRateLimiter(5, 15 * 60 * 1000);

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Solo se aceptan envíos desde la propia web (evita CSRF y uso desde otros sitios). */
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** Vercel sobrescribe estas cabeceras; no se leen otras que el cliente pueda falsificar. */
function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

/** Lee el cuerpo cortando en cuanto supera el límite, declare lo que declare el cliente. */
async function readBody(request: NextRequest): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return fail('unsupported_media_type', 415);
  }

  const ip = clientIp(request);
  if (isLimited(ip)) return fail('rate_limited', 429);

  const raw = await readBody(request);
  if (raw === null) return fail('too_large', 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail('invalid_json', 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail('invalid_data', 400);

  // Honeypot relleno: respondemos OK sin procesar para no dar pistas al bot.
  if (parsed.data.hp_ref) return NextResponse.json({ ok: true });

  if (turnstileEnabled && !(await verifyTurnstile(parsed.data.captcha, ip))) {
    return fail('captcha', 403);
  }

  const result = await deliverLead(parsed.data);
  if (result === 'delivered') return NextResponse.json({ ok: true });

  if (result === 'not_configured') {
    // Nunca se confirma un envío que nadie va a recibir.
    console.error('[contacto] Sin canal de entrega: configura RESEND_API_KEY, SMTP_HOST o CONTACT_WEBHOOK_URL.');
    return fail('not_configured', 503);
  }
  return fail('send_failed', 502);
}
