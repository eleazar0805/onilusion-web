'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

const getApi = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;

/** Verificación antibots de Cloudflare. No se muestra si no está configurada. */
export default function Turnstile({ locale, onToken }: { locale: string; onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const api = getApi();
    if (!ready || !api || !ref.current) return;
    const id = api.render(ref.current, {
      sitekey: turnstileSiteKey,
      theme: 'dark',
      language: locale,
      callback: onToken,
      'expired-callback': () => onToken(''),
      'error-callback': () => onToken(''),
    });
    return () => api.remove(id);
  }, [ready, locale, onToken]);

  if (!turnstileSiteKey) return null;

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={ref} />
    </>
  );
}
