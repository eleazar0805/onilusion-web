import type { ContactData } from './contact-schema';
import { site, whatsappUrl } from './site';

/** Algunos programas de correo (Outlook en Windows) cortan los enlaces de más de 2000 caracteres. */
const MAX_ENCODED = 1700;

type Labels = Record<'name' | 'company' | 'email' | 'phone' | 'service', string>;

/** Recorta por caracteres completos hasta que el texto codificado quepa en el enlace. */
function fit(text: string, max: number): string {
  if (encodeURIComponent(text).length <= max) return text;
  const chars = Array.from(text);
  let size = encodeURIComponent('…').length;
  let end = 0;
  while (end < chars.length) {
    size += encodeURIComponent(chars[end]).length;
    if (size > max) break;
    end += 1;
  }
  return `${chars.slice(0, end).join('')}…`;
}

/**
 * Enlaces de WhatsApp y email con la solicitud ya escrita. Se ofrecen cuando el
 * formulario no puede entregarla, para que el visitante no tenga que repetirla.
 */
export function fallbackLinks(data: ContactData, locale: string, labels: Labels) {
  const details = [
    `${labels.name}: ${data.name}`,
    data.company && `${labels.company}: ${data.company}`,
    `${labels.email}: ${data.email}`,
    data.phone && `${labels.phone}: ${data.phone}`,
    `${labels.service}: ${data.service}`,
  ].filter(Boolean);
  const header = `${details.join('\n')}\n\n`;
  const text = header + fit(data.message, Math.max(200, MAX_ENCODED - encodeURIComponent(header).length));
  const subject = `[Web] ${data.service}`;
  return {
    whatsapp: whatsappUrl(locale, text),
    email: `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
  };
}
