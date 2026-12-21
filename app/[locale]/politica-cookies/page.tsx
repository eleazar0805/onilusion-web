import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { legalMetadata } from '@/lib/seo';
import { paths } from '@/lib/site';
import { hasOptionalCookies } from '@/lib/consent';
import LegalPage from '@/components/sections/LegalPage';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.cookies' });
  return legalMetadata(locale, t('title'), paths.cookies, t('subtitle'));
}

export default async function CookiesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('pages.cookies');
  const sections = [...((await getTranslations()).raw('pages.cookies.sections') as {
    h: string;
    p: string;
  }[])];

  // La información sobre Google solo aplica si la analítica está configurada.
  if (hasOptionalCookies) {
    sections.splice(2, 0, t.raw('analytics') as { h: string; p: string });
  }

  return <LegalPage title={t('title')} subtitle={t('subtitle')} sections={sections} />;
}
