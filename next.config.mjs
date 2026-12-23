import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const isDev = process.env.NODE_ENV === 'development';
const hasGoogleTags = Boolean(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_GTM_ID);
const hasTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

const TURNSTILE = 'https://challenges.cloudflare.com';

/* Cada origen externo se permite solo si su integración está configurada. */
const csp = {
  'default-src': ["'self'"],
  // Next.js necesita inline para la hidratación de páginas estáticas.
  // 'unsafe-eval' solo en desarrollo.
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    isDev && "'unsafe-eval'",
    hasGoogleTags && 'https://www.googletagmanager.com',
    hasTurnstile && TURNSTILE,
  ],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': [
    "'self'",
    'data:',
    'blob:',
    hasGoogleTags && 'https://www.googletagmanager.com https://*.google-analytics.com',
  ],
  'media-src': ["'self'"],
  'font-src': ["'self'"],
  'connect-src': [
    "'self'",
    hasGoogleTags &&
      'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com',
  ],
  // Google Maps: solo se carga cuando el visitante pulsa «Cargar el mapa».
  'frame-src': ['https://www.google.com', hasTurnstile && TURNSTILE],
  'object-src': ["'none'"],
  'frame-ancestors': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
};

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  {
    key: 'Content-Security-Policy',
    value: Object.entries(csp)
      .map(([directive, sources]) => `${directive} ${sources.filter(Boolean).join(' ')}`)
      .join('; '),
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Sin source maps en producción (por defecto en Next, explícito aquí).
  productionBrowserSourceMaps: false,
  // La web no usa next/image: se desactiva el optimizador (/_next/image)
  // para no exponer un endpoint que nadie necesita.
  images: { unoptimized: true },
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
      { source: '/(.*)', headers: securityHeaders },
      { source: '/api/(.*)', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

export default withNextIntl(nextConfig);
