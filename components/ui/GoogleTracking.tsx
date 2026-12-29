'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { track } from '@/lib/analytics';
import { CONSENT_EVENT, clearTrackingCookies, isConsentStorageKey, readConsent, toGoogleConsent, type Consent } from '@/lib/consent';

const gaId = process.env.NEXT_PUBLIC_GA_ID;
const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

/**
 * GA4 / GTM. No se descarga nada de Google hasta que hay consentimiento: con
 * Consent Mode en "denied" las etiquetas seguirían enviando pings a Google.
 */
export default function GoogleTracking() {
  const [initial, setInitial] = useState<Consent | null>(null);

  useEffect(() => {
    if (!gaId && !gtmId) return;

    const apply = (consent: Consent | null) => {
      if (!consent) return;
      // Si las etiquetas ya están cargadas, se les comunica el cambio.
      window.gtag?.('consent', 'update', toGoogleConsent(consent));
      if (consent.analytics || consent.marketing) setInitial((prev) => prev ?? consent);
    };

    const fromStorage = () => {
      try {
        return readConsent(window.localStorage);
      } catch {
        return null;
      }
    };
    const raf = requestAnimationFrame(() => apply(fromStorage()));
    const onConsent = (e: Event) => apply((e as CustomEvent<Consent>).detail);
    // El evento personalizado solo llega a la pestaña que toma la decisión.
    // Releer las claves compartidas propaga también retirada y borrado en otras pestañas.
    const onStorage = (e: StorageEvent) => {
      if (!isConsentStorageKey(e.key)) return;
      const consent = fromStorage() ?? { analytics: false, marketing: false };
      apply(consent);
      if (!consent.analytics || !consent.marketing) clearTrackingCookies();
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    window.addEventListener('storage', onStorage);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener(CONSENT_EVENT, onConsent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Conversiones por contacto directo: teléfono, WhatsApp y email.
  useEffect(() => {
    if (!gaId && !gtmId) return;
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.('a')?.getAttribute('href') ?? '';
      const method = href.startsWith('tel:')
        ? 'phone'
        : href.startsWith('https://wa.me/')
          ? 'whatsapp'
          : href.startsWith('mailto:')
            ? 'email'
            : null;
      if (method) track('contact_click', { method, page_path: window.location.pathname });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  if (!initial) return null;

  return (
    <>
      <Script
        id="google-consent-mode"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            window.gtag = function(){window.dataLayer.push(arguments);};
            window.gtag('consent', 'default', ${JSON.stringify(toGoogleConsent(initial))});
            window.gtag('js', new Date());
            ${gaId ? `window.gtag('config', ${JSON.stringify(gaId)});` : ''}
            ${gtmId ? "window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});" : ''}
          `,
        }}
      />
      {gaId && <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />}
      {gtmId && <Script src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`} />}
    </>
  );
}
