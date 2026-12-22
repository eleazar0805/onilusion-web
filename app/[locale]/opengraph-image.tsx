import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { site } from '@/lib/site';

export const alt = `${site.name} — Madrid`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'og' });

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #060D1F 0%, #0A1733 60%, #0E2352 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <svg width="116" height="116" viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="19" fill="#2FBFDD" />
            <path d="M11 29.5 C12.5 18.5 19 13.5 26.5 12.5" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            <path d="M22.5 7.5 L33 11.5 L25.5 18.5 Z" fill="#FFFFFF" />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 84, fontWeight: 800, color: '#FFFFFF', letterSpacing: -3 }}>onilusion</div>
            <div style={{ fontSize: 28, color: '#35C4E4', letterSpacing: 6, textTransform: 'uppercase' }}>
              {t('tagline')}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 48, fontSize: 30, color: '#C5CCDB', display: 'flex' }}>
          {`${t('services')} — Madrid`}
        </div>
      </div>
    ),
    size
  );
}
