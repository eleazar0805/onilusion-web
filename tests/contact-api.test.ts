import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const sendMail = vi.fn();
const createTransport = vi.fn((options: Record<string, unknown>) => ({ options, sendMail }));
vi.mock('nodemailer', () => ({ default: { createTransport } }));

const valid = {
  name: 'Ana Pérez',
  company: 'Acme',
  email: 'ana@example.com',
  phone: '+34 600 000 000',
  service: 'Ciberseguridad',
  message: 'Necesitamos una auditoría de seguridad.',
  privacy: true,
  website: '',
};

let ip = 0;
function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': `10.0.0.${++ip}`, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function post(body: unknown, headers?: Record<string, string>) {
  const { POST } = await import('@/app/api/contact/route');
  return POST(request(body, headers));
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    vi.resetModules();
    sendMail.mockReset().mockResolvedValue({});
    createTransport.mockClear();
    vi.stubEnv('SMTP_HOST', 'smtp.example.com');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('envía el correo con el visitante en replyTo', async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(sendMail).toHaveBeenCalledOnce();
    expect(sendMail.mock.calls[0][0].replyTo).toEqual({ name: 'Ana Pérez', address: 'ana@example.com' });
  });

  it('en producción sin SMTP avisa del fallo y no registra datos personales', async () => {
    vi.stubEnv('SMTP_HOST', '');
    vi.stubEnv('NODE_ENV', 'production');
    const res = await post(valid);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: 'not_configured' });
    const logged = JSON.stringify([vi.mocked(console.error).mock.calls, vi.mocked(console.info).mock.calls]);
    expect(logged).not.toContain('Ana');
    expect(logged).not.toContain('ana@example.com');
  });

  it('en desarrollo sin SMTP responde OK', async () => {
    vi.stubEnv('SMTP_HOST', '');
    vi.stubEnv('NODE_ENV', 'development');
    expect((await post(valid)).status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('devuelve 502 si el servidor de correo falla', async () => {
    sendMail.mockRejectedValue(new Error('ECONNREFUSED'));
    expect((await post(valid)).status).toBe(502);
  });

  it('no permite inyectar cabeceras a través del nombre', async () => {
    await post({ ...valid, name: 'Ana\r\nBcc: otra@example.com' });
    const mail = sendMail.mock.calls[0][0];
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.replyTo.name).not.toMatch(/[\r\n]/);
  });

  it('acepta en silencio al bot que rellena el honeypot, sin enviar nada', async () => {
    const res = await post({ ...valid, website: 'https://spam.example' });
    expect(res.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it.each([
    ['JSON roto', '{', 400],
    ['datos inválidos', { ...valid, email: 'no-es-un-email' }, 400],
    ['privacidad sin aceptar', { ...valid, privacy: false }, 400],
    ['cuerpo enorme', { ...valid, message: 'a'.repeat(40_000) }, 413],
  ])('rechaza %s', async (_name, body, status) => {
    expect((await post(body)).status).toBe(status);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('rechaza lo que no sea JSON (formularios de otras webs)', async () => {
    expect((await post(valid, { 'content-type': 'text/plain' })).status).toBe(415);
  });

  it('limita a 5 envíos por IP', async () => {
    const headers = { 'x-real-ip': '203.0.113.7' };
    for (let i = 0; i < 5; i++) expect((await post(valid, headers)).status).toBe(200);
    expect((await post(valid, headers)).status).toBe(429);
    expect((await post(valid)).status).toBe(200);
  });
});
