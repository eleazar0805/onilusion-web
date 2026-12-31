import { describe, expect, it } from 'vitest';
import { clientIp } from '@/lib/client-ip';
import { createRateLimiter } from '@/lib/rate-limit';
import {
  CONSENT_MAX_AGE_MS,
  isConsentStorageKey,
  readConsent,
  toGoogleConsent,
  trackingCookieNames,
  writeConsent,
} from '@/lib/consent';

describe('createRateLimiter', () => {
  it('reinicia el contador al pasar la ventana', () => {
    const limited = createRateLimiter({ windowMs: 1000, max: 1 });
    expect(limited('a', 0)).toBe(false);
    expect(limited('a', 500)).toBe(true);
    expect(limited('a', 1501)).toBe(false);
  });

  it('no crece sin límite: al llenarse descarta la clave más antigua', () => {
    const limited = createRateLimiter({ windowMs: 1000, max: 1, maxKeys: 2 });
    limited('a', 0);
    limited('b', 1);
    limited('c', 2); // expulsa a "a"
    expect(limited('b', 3)).toBe(true);
    expect(limited('a', 4)).toBe(false);
  });
});

describe('clientIp', () => {
  const headers = new Headers({
    'cf-connecting-ip': '1.1.1.1',
    'x-real-ip': '2.2.2.2',
    'x-forwarded-for': '3.3.3.3, 4.4.4.4',
  });

  it('ignora cf-connecting-ip salvo que se confíe en Cloudflare', () => {
    expect(clientIp(headers, false)).toBe('2.2.2.2');
    expect(clientIp(headers, true)).toBe('1.1.1.1');
  });

  it('usa el primer x-forwarded-for y, si no hay nada, "unknown"', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '3.3.3.3, 4.4.4.4' }), false)).toBe('3.3.3.3');
    expect(clientIp(new Headers(), false)).toBe('unknown');
  });
});

describe('consentimiento', () => {
  const memory = (initial: Record<string, string> = {}) => {
    const data = new Map(Object.entries(initial));
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };
  const now = new Date('2026-08-01T00:00:00Z');

  it.each([
    { analytics: true, marketing: true },
    { analytics: true, marketing: false },
    { analytics: false, marketing: false },
  ])('conserva la decisión %o', (consent) => {
    const store = memory();
    writeConsent(store, consent, now);
    expect(readConsent(store, now.getTime())).toEqual(consent);
  });

  it('vuelve a preguntar si no hay decisión, ha caducado o cambió la política', () => {
    expect(readConsent(memory())).toBeNull();
    const store = memory();
    writeConsent(store, { analytics: true, marketing: true }, now);
    expect(readConsent(store, now.getTime() + CONSENT_MAX_AGE_MS + 1)).toBeNull();
    store.setItem('onilusion_cookie_consent_meta', JSON.stringify({ date: now.toISOString(), version: 'vieja' }));
    expect(readConsent(store, now.getTime())).toBeNull();
  });

  it('rechaza decisiones fechadas en el futuro', () => {
    const store = memory();
    writeConsent(store, { analytics: true, marketing: true }, now);
    expect(readConsent(store, now.getTime() - 1)).toBeNull();
  });

  it.each(['rejected', 'unknown'])('descarta el estado incoherente %s con preferencias concedidas', (status) => {
    const store = memory();
    writeConsent(store, { analytics: true, marketing: true }, now);
    store.setItem('onilusion_cookie_consent', status);
    expect(readConsent(store, now.getTime())).toBeNull();
  });

  it('rechaza preferencias incompletas', () => {
    const store = memory();
    writeConsent(store, { analytics: true, marketing: true }, now);
    store.setItem('onilusion_cookie_prefs', JSON.stringify({ analytics: true }));
    expect(readConsent(store, now.getTime())).toBeNull();
  });

  it.each([2, 3, 4])('no reactiva permisos antiguos si falla la escritura %i', (failAt) => {
    const store = memory();
    writeConsent(store, { analytics: true, marketing: true }, now);
    let writes = 0;
    writeConsent({
      getItem: store.getItem,
      setItem: (key, value) => {
        if (++writes === failAt) throw new Error('storage quota');
        store.setItem(key, value);
      },
    }, { analytics: false, marketing: false }, now);
    expect(readConsent(store, now.getTime())?.analytics ?? false).toBe(false);
    expect(readConsent(store, now.getTime())?.marketing ?? false).toBe(false);
  });

  it('no falla con datos corruptos', () => {
    expect(readConsent(memory({ onilusion_cookie_consent: 'accepted', onilusion_cookie_consent_meta: '{' }))).toBeNull();
  });

  it('traduce la decisión a Consent Mode', () => {
    expect(toGoogleConsent({ analytics: true, marketing: false })).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  });

  it('solo sincroniza claves de consentimiento o el borrado de almacenamiento', () => {
    for (const key of [null, 'onilusion_cookie_consent', 'onilusion_cookie_prefs', 'onilusion_cookie_consent_meta']) {
      expect(isConsentStorageKey(key)).toBe(true);
    }
    expect(isConsentStorageKey('otra')).toBe(false);
  });

  it('solo señala cookies de seguimiento', () => {
    expect(trackingCookieNames('_ga=1; _ga_ABC=2; NEXT_LOCALE=es; _gcl_au=3; otra=4')).toEqual(['_ga', '_ga_ABC', '_gcl_au']);
  });
});
