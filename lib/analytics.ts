import { readConsent } from './consent';

/** Envía un evento a Google solo si el visitante aceptó y la analítica está cargada. */
export function track(event: string, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    if (!readConsent(window.localStorage)?.analytics) return;
    window.gtag?.('event', event, params);
  } catch {
    // Almacenamiento bloqueado: no enviar eventos de analítica.
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}
