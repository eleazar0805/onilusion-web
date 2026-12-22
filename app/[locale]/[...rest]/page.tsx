import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { notFoundMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return notFoundMetadata(locale);
}

/** Cualquier ruta no reconocida bajo /es|en|fr muestra la 404 del idioma. */
export default async function CatchAllPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  notFound();
}
