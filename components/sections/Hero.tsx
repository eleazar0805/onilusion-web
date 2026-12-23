import { getTranslations } from 'next-intl/server';
import { preload } from 'react-dom';
import Link from 'next/link';
import Icon from '@/components/ui/Icon';
import { paths } from '@/lib/site';
import MotionToggle from '@/components/ui/MotionToggle';
import HeroVideo from './HeroVideo';
import HeroFade from './HeroFade';
import styles from './Hero.module.css';

export default async function Hero({ locale }: { locale: string }) {
  // El póster es el LCP del hero: precargarlo acelera el primer render visual.
  preload('/videos/hero-poster.webp', { as: 'image', fetchPriority: 'high' });
  const t = await getTranslations('hero');

  const trustItems = [t('trust1'), t('trust2'), t('trust3'), t('trust4')];

  return (
    <section className={styles.hero} id="inicio">
      {/* Vídeo de fondo a pantalla completa con overlay para legibilidad */}
      <div className={styles.videoBg} aria-hidden="true">
        <HeroVideo />
        <div className={styles.overlay} />
      </div>

      <div className={`container ${styles.inner}`}>
        <HeroFade className={styles.content}>
          <h1 className={`${styles.title} animate-fade-in-up animate-delay-100`}>
            {t('h1_part1')}{' '}
            <span className={styles.titleAccent}>{t('h1_part2')}</span>{' '}
            {t('h1_part3')}
          </h1>
          <p className={`${styles.subtitle} animate-fade-in-up animate-delay-200`}>
            {t('subtitle')}
          </p>
          <div className={`${styles.ctas} animate-fade-in-up animate-delay-300`}>
            <Link href={`/${locale}${paths.contact}`} className="btn btn--primary btn--lg">
              {t('cta_primary')}
              <Icon name="arrowRight" size={18} />
            </Link>
            <Link href={`/${locale}${paths.services}`} className={`btn btn--lg ${styles.btnGlass}`}>
              {t('cta_secondary')}
            </Link>
          </div>
          <ul className={`${styles.trustList} animate-fade-in-up animate-delay-400`} role="list">
            {trustItems.map((item) => (
              <li key={item} className={styles.trustItem}>
                <span className={styles.trustCheck}>
                  <Icon name="check" size={13} strokeWidth={2.5} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </HeroFade>
      </div>

      <MotionToggle />
      <div className={styles.bottomFade} aria-hidden="true" />
    </section>
  );
}
