import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

/** Cualquier ruta no reconocida bajo /es|en|fr muestra la 404 del idioma. */
export default async function CatchAllPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  notFound();
}
