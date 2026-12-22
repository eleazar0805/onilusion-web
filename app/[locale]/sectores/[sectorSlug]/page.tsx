import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Link from 'next/link';
import { routing } from '@/i18n/routing';
import { notFoundMetadata, pageMetadata } from '@/lib/seo';
import { site, sectorSlugs, sectorServices, servicePath, type SectorSlug } from '@/lib/site';
import { breadcrumbSchema } from '@/lib/schema';
import JsonLd from '@/components/ui/JsonLd';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/ui/Reveal';
import PageHero from '@/components/sections/PageHero';
import CtaBanner from '@/components/sections/CtaBanner';
import styles from './SectorPage.module.css';

function isSector(slug: string): slug is SectorSlug {
  return (sectorSlugs as readonly string[]).includes(slug);
}

type Props = { params: Promise<{ locale: string; sectorSlug: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    sectorSlugs.map((sectorSlug) => ({ locale, sectorSlug }))
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, sectorSlug } = await params;
  if (!isSector(sectorSlug)) return notFoundMetadata(locale);
  const t = await getTranslations({ locale });
  const title = t(`dynamic_sectors.${sectorSlug}.title`);
  const description = t(`dynamic_sectors.${sectorSlug}.desc`);
  const path = `/sectores/${sectorSlug}`;

  return pageMetadata({ locale, path, title: `${title} | ${site.name}`, description });
}

export default async function SectorLandingPage({ params }: Props) {
  const { locale, sectorSlug } = await params;
  if (!isSector(sectorSlug)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations();
  const tUi = await getTranslations('pages.sector_landing');
  const title = t(`dynamic_sectors.${sectorSlug}.title`);
  const description = t(`dynamic_sectors.${sectorSlug}.desc`);
  const categories = t.raw('pages.services.categories') as { id: string; title: string; desc: string }[];
  const services = sectorServices[sectorSlug].flatMap((id) => categories.find((c) => c.id === id) ?? []);

  return (
    <>
      <JsonLd
        data={breadcrumbSchema(locale, [
          { name: 'Onilusion', path: '' },
          { name: tUi('badge'), path: '#sectores' },
          { name: title, path: `/sectores/${sectorSlug}` },
        ])}
      />

      <PageHero eyebrow={tUi('badge')} title={title} subtitle={description} />

      <section className={`section ${styles.body}`}>
        <div className="container">
          <h2 className={styles.servicesTitle}>{tUi('services_title')}</h2>
          <ul className={styles.services} role="list">
            {services.map((service) => (
              <li key={service.id}>
                <Link href={`/${locale}${servicePath(service.id)}`} className={styles.serviceCard}>
                  <h3 className={styles.cardTitle}>{service.title}</h3>
                  <p className={styles.cardText}>{service.desc}</p>
                  <span className={styles.serviceMore}>
                    {t('pages.services.more')}
                    <Icon name="arrowRight" size={15} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className={styles.cards}>
            <Reveal>
              <article className={styles.card}>
                <span className={styles.cardIcon}>
                  <Icon name="target" size={24} />
                </span>
                <h2 className={styles.cardTitle}>{tUi('card1_title')}</h2>
                <p className={styles.cardText}>{tUi('card1_text')}</p>
              </article>
            </Reveal>
            <Reveal delay={100}>
              <article className={styles.card}>
                <span className={styles.cardIcon}>
                  <Icon name="shield" size={24} />
                </span>
                <h2 className={styles.cardTitle}>{tUi('card2_title')}</h2>
                <p className={styles.cardText}>{tUi('card2_text')}</p>
              </article>
            </Reveal>
          </div>

          <Reveal className={styles.backRow}>
            <Link href={`/${locale}#sectores`} className="btn btn--secondary">
              {tUi('back')}
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaBanner locale={locale} />
    </>
  );
}
