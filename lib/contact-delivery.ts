import 'server-only';
import { createHmac, randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import type { ContactData } from './contact-schema';
import { site } from './site';

/**
 * Canales de entrega de una solicitud de contacto. Cada uno se activa con sus
 * variables de entorno (ver .env.example) y se envían en paralelo.
 */
type Channel = { name: string; send: (lead: Lead) => Promise<void> };

export type Lead = ContactData & { id: string; receivedAt: string };

const TIMEOUT_MS = 8000;

/** Neutraliza saltos de línea en campos de cabecera (header injection). */
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function emailContent(lead: Lead) {
  return {
    from: process.env.CONTACT_FROM || process.env.SMTP_FROM || 'Web Onilusion <no-reply@onilusion.com>',
    to: process.env.CONTACT_EMAIL || site.email,
    replyTo: { name: singleLine(lead.name), address: lead.email },
    subject: `[Web] Solicitud de ${singleLine(lead.name)} — ${singleLine(lead.service)}`,
    text: [
      `Nombre: ${singleLine(lead.name)}`,
      `Empresa: ${singleLine(lead.company ?? '') || '—'}`,
      `Email: ${lead.email}`,
      `Teléfono: ${lead.phone || '—'}`,
      `Servicio: ${singleLine(lead.service)}`,
      `Idioma: ${lead.locale ?? '—'}`,
      '',
      'Mensaje:',
      lead.message,
      '',
      `Política de privacidad aceptada: ${lead.receivedAt}`,
      `Referencia: ${lead.id}`,
    ].join('\n'),
  };
}

async function postJson(url: string, body: string, headers: Record<string, string>) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

async function sendWithResend(lead: Lead) {
  const { replyTo, ...mail } = emailContent(lead);
  await postJson('https://api.resend.com/emails', JSON.stringify({ ...mail, reply_to: replyTo.address }), {
    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    'Idempotency-Key': lead.id,
  });
}

async function sendWithSmtp(lead: Lead) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    // Con el puerto 587 se exige STARTTLS: nunca credenciales en claro.
    requireTLS: process.env.SMTP_SECURE !== 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
  await transporter.sendMail(emailContent(lead));
}

/**
 * Webhook genérico (n8n, Make, Zapier o un CRM). El receptor verifica el origen
 * recalculando HMAC-SHA256(secreto, `${timestamp}.${cuerpo}`).
 */
async function sendToWebhook(lead: Lead) {
  const { id, receivedAt, locale, name, company, email, phone, service, message } = lead;
  const body = JSON.stringify({
    type: 'contact.created',
    source: 'web',
    id,
    receivedAt,
    locale,
    name,
    company,
    email,
    phone,
    service,
    message,
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', process.env.CONTACT_WEBHOOK_SECRET!)
    .update(`${timestamp}.${body}`)
    .digest('hex');
  await postJson(process.env.CONTACT_WEBHOOK_URL!, body, {
    'X-Onilusion-Timestamp': timestamp,
    'X-Onilusion-Signature': `sha256=${signature}`,
  });
}

function activeChannels(): Channel[] {
  const channels: Channel[] = [];
  if (process.env.RESEND_API_KEY) channels.push({ name: 'resend', send: sendWithResend });
  else if (process.env.SMTP_HOST) channels.push({ name: 'smtp', send: sendWithSmtp });

  if (process.env.CONTACT_WEBHOOK_URL) {
    if (process.env.CONTACT_WEBHOOK_URL.startsWith('https://') && process.env.CONTACT_WEBHOOK_SECRET) {
      channels.push({ name: 'webhook', send: sendToWebhook });
    } else {
      console.error('[contacto] Webhook ignorado: requiere https:// y CONTACT_WEBHOOK_SECRET.');
    }
  }
  return channels;
}

export type DeliveryResult = 'delivered' | 'failed' | 'not_configured';

/** Entrega la solicitud. Basta con que un canal la reciba para no perderla. */
export async function deliverLead(data: ContactData): Promise<DeliveryResult> {
  const channels = activeChannels();
  if (channels.length === 0) return 'not_configured';

  const lead: Lead = { ...data, id: randomUUID(), receivedAt: new Date().toISOString() };
  const results = await Promise.allSettled(channels.map((c) => c.send(lead)));

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      // Sin datos personales en los logs: solo canal, referencia y motivo.
      const reason = result.reason as { name?: string; code?: string; message?: string };
      const detail = reason.code ?? (reason.message?.startsWith('HTTP ') ? reason.message : reason.name);
      console.error(`[contacto] Fallo en ${channels[i].name} (${lead.id}): ${detail}`);
    }
  });

  return results.some((r) => r.status === 'fulfilled') ? 'delivered' : 'failed';
}
