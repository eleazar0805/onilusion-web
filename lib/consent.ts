/** Consentimiento de cookies: única fuente de verdad para el banner y la analítica. */

/** Sin GA4 ni GTM solo hay almacenamiento técnico: no hay nada que consentir ni que preguntar. */
export const trackingEnabled = Boolean(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_GTM_ID);

export type Consent = { analytics: boolean; marketing: boolean };

const KEY_STATUS = 'onilusion_cookie_consent';
const KEY_PREFS = 'onilusion_cookie_prefs';
const KEY_META = 'onilusion_cookie_consent_meta';

/** Súbela cuando cambie la política: obliga a volver a preguntar. */
export const CONSENT_VERSION = '2026-07';
/** La AEPD recomienda renovar el consentimiento como máximo cada 24 meses. */
export const CONSENT_MAX_AGE_MS = 24 * 30 * 24 * 60 * 60 * 1000;

export const CONSENT_EVENT = 'onilusion:consent';
export const OPEN_SETTINGS_EVENT = 'open-cookie-settings';

/** Los cambios de cualquiera de estas claves (o clear()) afectan a la decisión. */
export function isConsentStorageKey(key: string | null): boolean {
  return key === null || key === KEY_STATUS || key === KEY_PREFS || key === KEY_META;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Devuelve la decisión guardada, o null si hay que preguntar (sin decisión, caducada u otra versión). */
export function readConsent(store: Store, now: number = Date.now()): Consent | null {
  try {
    const status = store.getItem(KEY_STATUS);
    if (!status || !['accepted', 'custom', 'rejected'].includes(status)) return null;
    const meta = JSON.parse(store.getItem(KEY_META) ?? 'null');
    const age = now - Date.parse(meta?.date);
    if (meta?.version !== CONSENT_VERSION || !(age >= 0 && age < CONSENT_MAX_AGE_MS)) return null;
    const prefs = JSON.parse(store.getItem(KEY_PREFS) ?? '{}');
    if (typeof prefs?.analytics !== 'boolean' || typeof prefs?.marketing !== 'boolean') return null;
    const expected = prefs.analytics && prefs.marketing ? 'accepted' : prefs.analytics || prefs.marketing ? 'custom' : 'rejected';
    if (status !== expected) return null;
    return { analytics: prefs.analytics, marketing: prefs.marketing };
  } catch {
    return null; // almacenamiento bloqueado o JSON corrupto
  }
}

export function writeConsent(store: Store, consent: Consent, now: Date = new Date()): void {
  const { analytics, marketing } = consent;
  const status = analytics && marketing ? 'accepted' : analytics || marketing ? 'custom' : 'rejected';
  try {
    // Invalidar primero; una escritura interrumpida no puede dejar preferencias antiguas activas.
    store.setItem(KEY_STATUS, '');
    store.setItem(KEY_PREFS, JSON.stringify({ analytics, marketing }));
    // Rastro RGPD: cuándo y con qué versión de la política se decidió.
    store.setItem(KEY_META, JSON.stringify({ date: now.toISOString(), version: CONSENT_VERSION }));
    store.setItem(KEY_STATUS, status);
  } catch {
    // Almacenamiento bloqueado: la decisión vale solo para esta página.
  }
}

/** Parámetros de Google Consent Mode v2 para una decisión. */
export function toGoogleConsent({ analytics, marketing }: Consent) {
  const ads = marketing ? 'granted' : 'denied';
  return {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  } as const;
}

/** Nombres de las cookies de Google Analytics / Ads presentes en `document.cookie`. */
export function trackingCookieNames(cookieHeader: string): string[] {
  return cookieHeader
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((name) => /^(_ga|_gid|_gat|_gcl)/.test(name));
}

/** Al retirar el consentimiento hay que borrar también lo que ya se había guardado. */
export function clearTrackingCookies(): void {
  const host = window.location.hostname;
  const parts = host.split('.');
  // Google las guarda en el dominio más alto posible: probamos todos los niveles.
  const domains = parts.map((_, i) => parts.slice(i).join('.')).filter((d) => d.includes('.'));
  for (const name of trackingCookieNames(document.cookie)) {
    const expired = `${name}=; Max-Age=0; path=/`;
    document.cookie = expired;
    for (const domain of domains) document.cookie = `${expired}; domain=.${domain}`;
  }
}
