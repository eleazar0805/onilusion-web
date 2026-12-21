import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { site, localeUrl } from './site';

type PageKey = 'home' | 'services' | 'about' | 'contact' | 'faq';

const ogLocales: Record<string, string> = { es: 'es_ES', en: 'en_US', fr: 'fr_FR' };

/** Metadata completa: canonical, hreflang, Open Graph y Twitter Cards. */
export function pageMetadata({
  locale,
  path = '',
  title,
  description,
}: {
  locale: string;
  path?: string;
  title: string;
  description?: string;
}): Metadata {
  const canonical = localeUrl(locale, path);
  const image = { url: localeUrl(locale, '/opengraph-image'), width: 1200, height: 630, alt: title };

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        ...Object.fromEntries(site.locales.map((l) => [l, localeUrl(l, path)])),
        'x-default': localeUrl(site.defaultLocale, path),
      },
    },
    openGraph: {
      type: 'website',
      siteName: site.name,
      title,
      description,
      url: canonical,
      locale: ogLocales[locale] ?? ogLocales.es,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

/** Metadata de las páginas con textos en `meta.*`. */
export async function buildMetadata(locale: string, page: PageKey, path: string = ''): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta' });
  return pageMetadata({ locale, path, title: t(`${page}_title`), description: t(`${page}_desc`) });
}

/** Metadata de las páginas legales. */
export function legalMetadata(locale: string, title: string, path: string, description?: string): Metadata {
  return pageMetadata({ locale, path, title: `${title} | ${site.name}`, description });
}

/** Título de la 404: sin él, la pestaña y los lectores de pantalla muestran la URL. */
export async function notFoundMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'notfound' });
  return { title: `${t('title')} | ${site.name}`, robots: { index: false } };
}
