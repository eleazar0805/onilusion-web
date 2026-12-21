'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { CONSENT_EVENT, gaId, gtmId, hasOptionalCookies, readConsent, type ConsentPrefs } from '@/lib/consent';
import { track } from '@/lib/analytics';

function consentState(prefs: ConsentPrefs) {
  const marketing = prefs.marketing ? 'granted' : 'denied';
  return {
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: marketing,
  };
}

function deleteGoogleCookies() {
  const host = window.location.hostname.replace(/^www\./, '');
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (!/^_(ga|gid|gat|gcl)/.test(name)) continue;
    for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  }
}

/**
 * GA4 / GTM. No se descarga nada de Google hasta que el visitante lo acepta;
 * al retirar el consentimiento se deniega y se borran sus cookies.
 */
export default function GoogleTracking() {
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (!hasOptionalCookies) return;

    const apply = (prefs: ConsentPrefs | null) => {
      const accepted = Boolean(prefs && (prefs.analytics || prefs.marketing));
      if (prefs && accepted) {
        const first = !window.gtag;
        if (first) {
          window.dataLayer = window.dataLayer ?? [];
          // gtag exige el objeto `arguments`, no un array.
          window.gtag = function gtag() {
             
            window.dataLayer!.push(arguments);
          };
        }
        window.gtag!('consent', first ? 'default' : 'update', consentState(prefs));
        if (first) {
          window.gtag!('js', new Date());
          if (gaId) window.gtag!('config', gaId);
        }
        setLoad(true);
      } else {
        window.gtag?.('consent', 'update', consentState({ analytics: false, marketing: false }));
      }
      if (!prefs?.analytics) deleteGoogleCookies();
    };

    apply(readConsent());
    const onConsent = (e: Event) => apply((e as CustomEvent<ConsentPrefs>).detail);
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  // Conversiones por contacto directo: teléfono, WhatsApp y email.
  useEffect(() => {
    if (!hasOptionalCookies) return;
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

  if (!load) return null;

  return (
    <>
      {gaId && <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />}
      {gtmId && (
        <Script
          src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
          strategy="afterInteractive"
          onReady={() => {
            window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
          }}
        />
      )}
    </>
  );
}
