import { track } from './analytics';

type Method = 'whatsapp' | 'email';
type Links = Record<Method, string>;

export function launchFallback(method: Method, links: Links): void {
  // Medición deliberada sin destino, asunto, mensaje ni datos del visitante.
  track('contact_click', { method, page_path: window.location.pathname });
  if (method === 'whatsapp') {
    window.open(links.whatsapp, '_blank', 'noopener,noreferrer');
  } else {
    window.location.assign(links.email);
  }
}
