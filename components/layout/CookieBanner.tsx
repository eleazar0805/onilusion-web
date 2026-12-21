'use client';

import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import {
  OPEN_SETTINGS_EVENT,
  hasOptionalCookies,
  readConsent,
  saveConsent,
  type ConsentPrefs,
} from '@/lib/consent';
import styles from './CookieBanner.module.css';

export default function CookieBanner() {
  const t = useTranslations('cookies');
  const locale = useLocale();
  const bannerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [allowAnalytics, setAllowAnalytics] = useState(false);
  const [allowMarketing, setAllowMarketing] = useState(false);

  useEffect(() => {
    const saved = readConsent();
    if (saved) {
      setAllowAnalytics(saved.analytics);
      setAllowMarketing(saved.marketing);
    } else if (hasOptionalCookies) {
      setVisible(true);
    }

    const handleOpen = () => {
      setVisible(true);
      setShowPrefs(true);
      // El foco va al panel que se acaba de abrir desde el pie de página.
      requestAnimationFrame(() => bannerRef.current?.focus());
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handleOpen);
  }, []);

  const decide = (prefs: ConsentPrefs) => {
    setAllowAnalytics(prefs.analytics);
    setAllowMarketing(prefs.marketing);
    saveConsent(prefs);
    setVisible(false);
    setShowPrefs(false);
  };
  const acceptAll = () => decide({ analytics: true, marketing: true });
  const rejectAll = () => decide({ analytics: false, marketing: false });
  const saveCustom = () => decide({ analytics: allowAnalytics, marketing: allowMarketing });

  if (!visible) return null;

  return (
    <div
      className={`${styles.banner} ${showPrefs ? styles.bannerExtended : ''}`}
      ref={bannerRef}
      tabIndex={-1}
      role="dialog"
      aria-label={t('title')}
    >
      <div className={styles.inner}>
        <div className={styles.mainArea}>
          <div className={styles.content}>
            <h2 className={styles.title}>{t('title')}</h2>
            <p className={styles.desc}>
              {t('desc')}{' '}
              <Link href={`/${locale}/politica-cookies`} className={styles.link}>
                {t('privacy_link')}
              </Link>
            </p>
          </div>

          <div className={styles.actions}>
            <button
              className="btn btn--secondary btn--sm"
              onClick={() => setShowPrefs(!showPrefs)}
              aria-expanded={showPrefs}
              aria-controls="cookie-preferences-panel"
            >
              {t('configure')}
            </button>
            <button className="btn btn--secondary btn--sm" onClick={rejectAll}>
              {t('reject')}
            </button>
            <button className="btn btn--primary btn--sm" onClick={acceptAll}>
              {t('accept')}
            </button>
          </div>
        </div>

        {showPrefs && (
          <div id="cookie-preferences-panel" className={styles.preferences}>
            <div className={styles.prefList}>
              {/* Cookies Técnicas */}
              <div className={styles.prefItem}>
                <div className={styles.prefText}>
                  <h3 className={styles.prefTitle}>{t('pref_technical_title')}</h3>
                  <p className={styles.prefDesc}>{t('pref_technical_desc')}</p>
                </div>
                <div className={styles.switchWrap}>
                  <span className={styles.alwaysActive}>{t('always_active')}</span>
                </div>
              </div>

              {/* Cookies de Análisis */}
              <div className={styles.prefItem}>
                <div className={styles.prefText}>
                  <h3 className={styles.prefTitle}>{t('pref_analytics_title')}</h3>
                  <p className={styles.prefDesc}>{t('pref_analytics_desc')}</p>
                </div>
                <label className={styles.switch}>
                  <input
                    type="checkbox"
                    checked={allowAnalytics}
                    onChange={(e) => setAllowAnalytics(e.target.checked)}
                    aria-label={t('pref_analytics_title')}
                  />
                  <span className={styles.slider} />
                </label>
              </div>

              {/* Cookies de Marketing */}
              <div className={styles.prefItem}>
                <div className={styles.prefText}>
                  <h3 className={styles.prefTitle}>{t('pref_marketing_title')}</h3>
                  <p className={styles.prefDesc}>{t('pref_marketing_desc')}</p>
                </div>
                <label className={styles.switch}>
                  <input
                    type="checkbox"
                    checked={allowMarketing}
                    onChange={(e) => setAllowMarketing(e.target.checked)}
                    aria-label={t('pref_marketing_title')}
                  />
                  <span className={styles.slider} />
                </label>
              </div>
            </div>

            <div className={styles.prefActions}>
              <button className="btn btn--primary btn--sm" onClick={saveCustom}>
                {t('save')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
