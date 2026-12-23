'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { site } from '@/lib/site';
import styles from './OfficeMap.module.css';

const query = encodeURIComponent(
  `${site.name}, ${site.address.street}, ${site.address.postalCode} ${site.address.city}`
);

/** Mapa de la sede. No conecta con Google hasta que el visitante lo pide. */
export default function OfficeMap() {
  const t = useTranslations('contact.map');
  const locale = useLocale();
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={styles.map}>
      <h2 className={styles.title}>{t('title')}</h2>
      {loaded ? (
        <iframe
          className={styles.frame}
          title={`${t('title')}: ${site.address.street}, ${site.address.city}`}
          src={`https://www.google.com/maps?q=${query}&hl=${locale}&z=16&output=embed`}
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        />
      ) : (
        <div className={styles.placeholder}>
          <p className={styles.address}>
            {site.address.street}, {site.address.postalCode} {site.address.city}
          </p>
          <p className={styles.notice}>{t('notice')}</p>
          <button type="button" className="btn btn--secondary" onClick={() => setLoaded(true)}>
            {t('load')}
          </button>
        </div>
      )}
      <a
        className={styles.link}
        href={`https://www.google.com/maps/dir/?api=1&destination=${query}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t('open')}
      </a>
    </div>
  );
}
