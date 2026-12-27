import { describe, expect, it } from 'vitest';
import { fallbackLinks } from '@/lib/contact-fallback';
import type { ContactData } from '@/lib/contact-schema';

const labels = { name: 'Nombre', company: 'Empresa', email: 'Email', phone: 'Teléfono', service: 'Servicio' };
const lead = {
  name: 'Ana & Co',
  email: 'ana@example.com',
  service: 'Cloud',
  message: 'Necesito ayuda con 3 servidores?\nGracias',
  privacy: true,
} as ContactData;

describe('fallbackLinks', () => {
  it('conserva la solicitud completa en ambos canales', () => {
    const { whatsapp, email } = fallbackLinks(lead, 'es', labels);
    const wa = new URL(whatsapp).searchParams.get('text');
    const body = new URLSearchParams(email.split('?')[1]).get('body');
    expect(wa).toBe(body);
    expect(body).toContain('Nombre: Ana & Co');
    expect(body).toContain(lead.message);
    expect(body).not.toContain('Empresa');
  });

  it('recorta mensajes largos sin romper emojis ni pasarse de 2000 caracteres', () => {
    const { email } = fallbackLinks({ ...lead, message: '😀ñ'.repeat(1000) }, 'es', labels);
    expect(email.length).toBeLessThan(2000);
    expect(decodeURIComponent(email).endsWith('…')).toBe(true);
  });
});

describe('fallbackLinks edge cases', () => {
  it('limita el enlace completo con nombres y empresas multibyte válidos y conserva el email y mensaje', () => {
    for (const locale of ['es', 'en', 'fr']) {
      const links = fallbackLinks({ ...lead, name: '名'.repeat(120), company: '公'.repeat(160), message: 'Mensaje corto completo.' }, locale, labels);
      expect(links.email.length).toBeLessThan(2000);
      expect(links.whatsapp.length).toBeLessThan(2000);
      const body = new URLSearchParams(links.email.split('?')[1]).get('body');
      expect(body).toContain(lead.email);
      expect(body).toContain('Mensaje corto completo.');
      expect(new URL(links.whatsapp).searchParams.get('text')).toBe(body);
    }
  });

  it('no rompe el formulario si se pega un emoji cortado o el asunto incluye saltos de línea', () => {
    const links = fallbackLinks({ ...lead, message: 'Hola mundo\ud800', service: 'Cloud\r\nBcc: other@example.com' }, 'es', labels);
    const params = new URLSearchParams(links.email.split('?')[1]);
    expect(params.get('body')).toContain('Hola mundo\uFFFD');
    expect(params.get('subject')).not.toMatch(/[\r\n]/);
    expect(params.get('bcc')).toBeNull();
  });
});
