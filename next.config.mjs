import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sin source maps en producción (por defecto en Next, explícito aquí).
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // URLs del WordPress anterior que sí tenían contenido propio. Las entradas de
  // demostración (lorem ipsum, /category, /tag) deben morir con un 404.
  async redirects() {
    return [
      { source: '/home', destination: '/es', permanent: true },
      { source: '/inicioresp', destination: '/es', permanent: true },
      { source: '/politica-privacidad', destination: '/es/politica-privacidad', permanent: true },
      {
        source: '/project/:slug(ordenadores-portatiles-y-de-sobremesa|pantallas|servidores|tpvs)',
        destination: '/es/servicios/equipamiento-tecnologico',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // Next.js necesita inline para sus scripts de hidratación y JSON-LD.
              // 'unsafe-eval' solo en desarrollo (source maps del dev server).
              // googletagmanager: GA4/GTM (solo se cargan tras consentimiento).
              `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com",
              "media-src 'self'",
              "font-src 'self'",
              "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
              "frame-ancestors 'none'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
