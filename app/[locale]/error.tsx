'use client';

import { useTranslations } from 'next-intl';
import styles from './not-found.module.css';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('error');

  return (
    <section className={styles.wrap}>
      <div className="container">
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.desc}>{t('desc')}</p>
        <div className={styles.actions}>
          <button type="button" className="btn btn--primary btn--lg" onClick={reset}>
            {t('retry')}
          </button>
        </div>
      </div>
    </section>
  );
}
