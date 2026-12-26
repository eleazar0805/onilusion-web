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
