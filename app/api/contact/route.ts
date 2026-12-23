import { NextRequest, NextResponse } from 'next/server';
import { contactSchema } from '@/lib/contact-schema';
import { clientIp } from '@/lib/client-ip';
import { createRateLimiter } from '@/lib/rate-limit';
import { deliverLead } from '@/lib/contact-delivery';
import { turnstileEnabled, verifyTurnstile } from '@/lib/turnstile';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BODY_BYTES = 32 * 1024;

/* 5 envíos por IP cada 15 minutos. */
const isLimited = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });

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
  // Exigir JSON impide que un formulario de otra web envíe solicitudes
  // desde el navegador de sus visitas (obliga a preflight CORS).
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return fail('unsupported_type', 415);
  }
  const ip = clientIp(request.headers);
  if (isLimited(ip)) return fail('rate_limited', 429);

  let body: unknown;
  try {
    const raw = await readBody(request);
    if (raw === null) return fail('too_large', 413);
    body = JSON.parse(raw);
  } catch {
    return fail('invalid_json', 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail('invalid_data', 400);

  const data = parsed.data;

  // Honeypot relleno: respondemos OK sin procesar para no dar pistas al bot.
  if (data.website) return NextResponse.json({ ok: true });

  if (turnstileEnabled() && !(await verifyTurnstile(data.captcha, ip))) return fail('captcha', 403);

  const result = await deliverLead(data);
  if (result === 'failed') return fail('send_failed', 502);
  if (result === 'not_configured') {
    // En producción NUNCA confirmamos una solicitud que no se va a entregar:
    // el visitante creería que le vamos a contestar y el contacto se perdería.
    if (process.env.NODE_ENV === 'production') {
      console.error('[contacto] Sin canal de entrega: configura RESEND_API_KEY, SMTP_HOST o CONTACT_WEBHOOK_URL.');
      return fail('not_configured', 503);
    }
    console.info('[contacto] Solicitud válida (sin canal de entrega, modo desarrollo).');
  }
  return NextResponse.json({ ok: true });
}
