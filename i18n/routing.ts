import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['es', 'en', 'fr'],
  defaultLocale: 'es',
  localePrefix: 'always',
  // hreflang se declara en el HTML (lib/seo.ts); la cabecera Link lo duplicaba
  // con un x-default distinto.
  alternateLinks: false,
});
