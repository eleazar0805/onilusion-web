/** Consentimiento de cookies: única fuente de verdad para el banner y la analítica. */
export type ConsentPrefs = { analytics: boolean; marketing: boolean };

const KEY = 'onilusion_cookie_consent_v2';
/** Cambiarla vuelve a pedir el consentimiento a todos los visitantes. */
const POLICY_VERSION = '2026-12';
/** La AEPD recomienda renovar el consentimiento como máximo cada 24 meses. */
const MAX_AGE_MS = 24 * 30 * 24 * 60 * 60 * 1000;

export const CONSENT_EVENT = 'onilusion:consent';
export const OPEN_SETTINGS_EVENT = 'open-cookie-settings';

export const gaId = process.env.NEXT_PUBLIC_GA_ID || '';
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID || '';
/** Sin analítica configurada no hay cookies que consentir y el banner no se muestra solo. */
export const hasOptionalCookies = Boolean(gaId || gtmId);

export function readConsent(): ConsentPrefs | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!saved || saved.version !== POLICY_VERSION) return null;
    const age = Date.now() - Date.parse(saved.date);
    if (!(age < MAX_AGE_MS)) return null;
    return { analytics: saved.analytics === true, marketing: saved.marketing === true };
  } catch {
    return null; // almacenamiento bloqueado o dato corrupto: sin consentimiento
  }
}

export function saveConsent(prefs: ConsentPrefs): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...prefs, date: new Date().toISOString(), version: POLICY_VERSION })
    );
  } catch {
    // Almacenamiento bloqueado: la decisión vale solo para esta página.
  }
  window.dispatchEvent(new CustomEvent<ConsentPrefs>(CONSENT_EVENT, { detail: prefs }));
}
