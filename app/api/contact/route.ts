import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { contactSchema } from '@/lib/contact-schema';
import { clientIp } from '@/lib/client-ip';
import { createRateLimiter } from '@/lib/rate-limit';
import { site } from '@/lib/site';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BODY_BYTES = 32 * 1024;

/* 5 envíos por IP cada 15 minutos. */
const isLimited = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 });

/** Neutraliza saltos de línea en campos de cabecera para evitar header injection. */
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: NextRequest) {
  // Exigir JSON impide que un formulario de otra web envíe solicitudes
  // desde el navegador de sus visitas (obliga a preflight CORS).
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return fail('unsupported_type', 415);
  }
  if (isLimited(clientIp(request.headers))) return fail('rate_limited', 429);

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return fail('too_large', 413);
    body = JSON.parse(raw);
  } catch {
    return fail('invalid_json', 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail('invalid_data', 400);

  const data = parsed.data;

  // Honeypot relleno: respondemos OK sin procesar para no dar pistas al bot.
  if (data.website) return NextResponse.json({ ok: true });

  const smtpHost = process.env.SMTP_HOST;

  if (!smtpHost) {
    // En producción NUNCA confirmamos una solicitud que no se va a entregar:
    // el visitante creería que le vamos a contestar y el contacto se perdería.
    if (process.env.NODE_ENV === 'production') {
      console.error('[contacto] SMTP_HOST sin configurar: la solicitud no se ha podido enviar.');
      return fail('not_configured', 503);
    }
    console.info('[contacto] Solicitud válida (SMTP sin configurar, modo desarrollo).');
    return NextResponse.json({ ok: true });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 15_000,
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'Web Onilusion <no-reply@onilusion.com>',
      to: process.env.CONTACT_EMAIL || site.email,
      replyTo: { name: singleLine(data.name), address: data.email },
      subject: `[Web] Solicitud de ${singleLine(data.name)} — ${singleLine(data.service)}`,
      text: [
        `Nombre: ${data.name}`,
        `Empresa: ${data.company || '—'}`,
        `Email: ${data.email}`,
        `Teléfono: ${data.phone || '—'}`,
        `Servicio: ${data.service}`,
        '',
        'Mensaje:',
        data.message,
      ].join('\n'),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[contacto] Error enviando email:', error);
    return fail('send_failed', 502);
  }
}
