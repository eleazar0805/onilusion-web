'use client';

import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CONSENT_EVENT,
  OPEN_SETTINGS_EVENT,
  clearTrackingCookies,
  readConsent,
  writeConsent,
  type Consent,
} from '@/lib/consent';
import { paths } from '@/lib/site';
import styles from './CookieBanner.module.css';

const NONE: Consent = { analytics: false, marketing: false };

export default function CookieBanner() {
  const t = useTranslations('cookies');
  const locale = useLocale();
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState<Consent>(NONE);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // Primera visita (o decisión caducada): preguntar. Desde el pie: reabrir con
  // las preferencias reales guardadas, también si en su día se aceptó todo.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (!readConsent(localStorage)) setVisible(true);
    });
    const open = () => {
      openerRef.current = document.activeElement as HTMLElement | null;
      setPrefs(readConsent(localStorage) ?? NONE);
      setShowPrefs(true);
      setVisible(true);
      requestAnimationFrame(() => dialogRef.current?.focus());
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener(OPEN_SETTINGS_EVENT, open);
    };
  }, []);

  const close = useCallback(() => {
    setVisible(false);
    setShowPrefs(false);
    openerRef.current?.focus();
    openerRef.current = null;
  }, []);

  // Escape solo cierra si ya había una decisión: cerrar no equivale a aceptar ni a rechazar.
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && readConsent(localStorage)) close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, close]);

  const decide = (consent: Consent) => {
    writeConsent(localStorage, consent);
    window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: consent }));
    if (!consent.analytics || !consent.marketing) clearTrackingCookies();
    close();
  };

  if (!visible) return null;

  const optional = [
    { key: 'analytics', title: t('pref_analytics_title'), desc: t('pref_analytics_desc') },
    { key: 'marketing', title: t('pref_marketing_title'), desc: t('pref_marketing_desc') },
  ] as const;

  return (
    <div
      ref={dialogRef}
      className={`${styles.banner} ${showPrefs ? styles.bannerExtended : ''}`}
      role="dialog"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-desc"
      tabIndex={-1}
    >
      <div className={styles.inner}>
        <div className={styles.mainArea}>
          <div className={styles.content}>
            <h2 id="cookie-title" className={styles.title}>{t('title')}</h2>
            <p id="cookie-desc" className={styles.desc}>
              {t('desc')}{' '}
              <Link href={`/${locale}${paths.cookies}`} className={styles.link}>
                {t('privacy_link')}
              </Link>
            </p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setShowPrefs(!showPrefs)}
              aria-expanded={showPrefs}
              aria-controls="cookie-preferences-panel"
            >
              {t('configure')}
            </button>
            {/* Aceptar y rechazar con el mismo peso visual (criterio de la AEPD). */}
            <button type="button" className="btn btn--primary btn--sm" onClick={() => decide(NONE)}>
              {t('reject')}
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => decide({ analytics: true, marketing: true })}
            >
              {t('accept')}
            </button>
          </div>
        </div>

        {showPrefs && (
          <div id="cookie-preferences-panel" className={styles.preferences}>
            <div className={styles.prefList}>
              <div className={styles.prefItem}>
                <div className={styles.prefText}>
                  <h3 className={styles.prefTitle}>{t('pref_technical_title')}</h3>
                  <p className={styles.prefDesc}>{t('pref_technical_desc')}</p>
                </div>
                <div className={styles.switchWrap}>
                  <span className={styles.alwaysActive}>{t('always_active')}</span>
                </div>
              </div>

              {optional.map(({ key, title, desc }) => (
                <div key={key} className={styles.prefItem}>
                  <div className={styles.prefText}>
                    <h3 className={styles.prefTitle}>{title}</h3>
                    <p className={styles.prefDesc}>{desc}</p>
                  </div>
                  <label className={styles.switch}>
                    <input
                      type="checkbox"
                      checked={prefs[key]}
                      onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                      aria-label={title}
                    />
                    <span className={styles.slider} />
                  </label>
                </div>
              ))}
            </div>

            <div className={styles.prefActions}>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => decide(prefs)}>
                {t('save')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
