import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import Logo from '@/components/ui/Logo';
import Icon from '@/components/ui/Icon';
import { site, paths, servicePath, sectorNavItems, whatsappUrl } from '@/lib/site';
import { trackingEnabled } from '@/lib/consent';
import CookieSettingsButton from './CookieSettingsButton';
import LanguageSwitch from './LanguageSwitch';
import styles from './Footer.module.css';

export default async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations();
  const sectors = sectorNavItems(t.raw('sectors.items') as string[]);

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.top}>
          <div className={styles.brand}>
            <Link href={`/${locale}`} className={styles.logo}>
              <Logo tagline={t('a11y.logo_tagline')} />
              <span className="sr-only">, {t('a11y.home_link')}</span>
            </Link>
            <p className={styles.desc}>{t('footer.description')}</p>
            <div className={styles.social}>
              <a
                href="https://www.linkedin.com/company/onilusion"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label={t('a11y.linkedin')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
                LinkedIn
              </a>
              <a href={`mailto:${site.email}`} className={styles.socialLink} aria-label={`Email: ${site.email}`}>
                <Icon name="mail" size={16} />
                {site.email}
              </a>
            </div>
            <div className={styles.contact}>
              <span className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true"><Icon name="pin" size={16} /></span>
                {site.address.street}, {site.address.postalCode} {site.address.city}
              </span>
              <a href={`tel:${site.phoneIntl}`} className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true"><Icon name="phone" size={16} /></span>
                {site.phone}
              </a>
              <a
                href={whatsappUrl(locale)}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.contactItem}
              >
                <span className={styles.contactIcon} aria-hidden="true"><Icon name="whatsapp" size={16} /></span>
                {site.whatsapp}
              </a>
              <a href={`mailto:${site.email}`} className={styles.contactItem}>
                <span className={styles.contactIcon} aria-hidden="true"><Icon name="mail" size={16} /></span>
                {site.email}
              </a>
            </div>
          </div>

          <div className={styles.columns}>
            <div className={styles.column}>
              <h2 className={styles.columnTitle}>{t('footer.services_title')}</h2>
              <ul className={styles.columnLinks}>
                <li><Link href={`/${locale}${paths.services}`}>{t('footer.links.services')}</Link></li>
                <li><Link href={`/${locale}${servicePath('ciberseguridad')}`}>{t('footer.links.cybersecurity')}</Link></li>
                <li><Link href={`/${locale}${servicePath('infraestructura')}`}>{t('footer.links.maintenance')}</Link></li>
                <li><Link href={`/${locale}${servicePath('consultoria')}`}>{t('footer.links.consulting')}</Link></li>
                <li><Link href={`/${locale}${servicePath('desarrollo')}`}>{t('footer.links.development')}</Link></li>
              </ul>
            </div>

            <div className={styles.column}>
              <h2 className={styles.columnTitle}>{t('footer.sectors_title')}</h2>
              <ul className={styles.columnLinks}>
                {sectors.map((sector) => (
                  <li key={sector.slug}>
                    <Link href={`/${locale}/sectores/${sector.slug}`}>{sector.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.column}>
              <h2 className={styles.columnTitle}>{t('footer.company_title')}</h2>
              <ul className={styles.columnLinks}>
                <li><Link href={`/${locale}${paths.about}`}>{t('footer.links.about')}</Link></li>
                <li><Link href={`/${locale}${paths.faq}`}>{t('footer.links.faq')}</Link></li>
                <li><Link href={`/${locale}${paths.contact}`}>{t('footer.links.contact')}</Link></li>
              </ul>
            </div>

            <div className={styles.column}>
              <h2 className={styles.columnTitle}>{t('footer.legal_title')}</h2>
              <ul className={styles.columnLinks}>
                <li><Link href={`/${locale}${paths.legal}`}>{t('footer.links.legal')}</Link></li>
                <li><Link href={`/${locale}${paths.privacy}`}>{t('footer.links.privacy')}</Link></li>
                <li><Link href={`/${locale}${paths.cookies}`}>{t('footer.links.cookies')}</Link></li>
                {trackingEnabled && (
                  <li>
                    <CookieSettingsButton label={t('footer.links.cookie_prefs')} className={styles.cookieBtn} />
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copyright}>{t('footer.copyright', { year: String(new Date().getFullYear()) })}</p>
          <LanguageSwitch
            className={styles.langSwitch}
            linkClassName={styles.lang}
            activeClassName={styles.langActive}
            separatorClassName={styles.langSep}
          />
        </div>
      </div>
    </footer>
  );
}
