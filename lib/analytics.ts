/** Envía un evento a Google solo si el visitante aceptó y la analítica está cargada. */
export function track(event: string, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', event, params);
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}
