import type { ContactData } from './contact-schema';
import { site, whatsappUrl } from './site';

/** Algunos clientes de correo cortan enlaces de 2000 caracteres o más. */
const MAX_LINK = 1999;
const MIN_MESSAGE_ENCODED = 200;

type Labels = Record<'name' | 'company' | 'email' | 'phone' | 'service', string>;

/** Sustituye surrogates aislados antes de codificar; un pegado puede cortar un emoji. */
function wellFormed(text: string): string {
  return Array.from(text, (char) => {
    const code = char.charCodeAt(0);
    return char.length === 1 && code >= 0xd800 && code <= 0xdfff ? '\uFFFD' : char;
  }).join('');
}

/** Recorta por caracteres completos hasta que el texto codificado quepa en el enlace. */
function fit(text: string, max: number): string {
  if (encodeURIComponent(text).length <= max) return text;
  const chars = Array.from(text);
  let size = encodeURIComponent('…').length;
  if (size > max) return '';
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
  const emailLine = wellFormed(`${labels.email}: ${data.email}`);
  const otherDetails = [
    `${labels.name}: ${data.name}`,
    data.company && `${labels.company}: ${data.company}`,
    data.phone && `${labels.phone}: ${data.phone}`,
    `${labels.service}: ${data.service}`,
  ].filter(Boolean).map((value) => wellFormed(value as string));
  const details = [
    `${labels.name}: ${data.name}`,
    data.company && `${labels.company}: ${data.company}`,
    emailLine,
    data.phone && `${labels.phone}: ${data.phone}`,
    `${labels.service}: ${data.service}`,
  ].filter(Boolean).join('\n');
  const subject = fit(wellFormed(`[Web] ${data.service}`).replace(/[\r\n]+/g, ' '), 160);
  const emailPrefix = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=`;
  const bodyBudget = MAX_LINK - Math.max(emailPrefix.length, whatsappUrl(locale, '').length);
  let header = `${wellFormed(details)}\n\n`;
  // Caso excepcional: nombres/empresas largos con caracteres multibyte también
  // consumen presupuesto. Conserva el email y deja espacio al mensaje.
  if (encodeURIComponent(header).length > bodyBudget - MIN_MESSAGE_ENCODED) {
    const prefix = `${emailLine}\n`;
    const othersBudget = bodyBudget - MIN_MESSAGE_ENCODED - encodeURIComponent(prefix + '\n\n').length;
    header = `${prefix}${fit(otherDetails.join('\n'), othersBudget)}\n\n`;
  }
  const text = header + fit(wellFormed(data.message), bodyBudget - encodeURIComponent(header).length);
  return {
    whatsapp: whatsappUrl(locale, text),
    email: `${emailPrefix}${encodeURIComponent(text)}`,
  };
}
