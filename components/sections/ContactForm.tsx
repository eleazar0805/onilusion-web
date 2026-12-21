'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { contactSchema, type ContactData, type ContactInput } from '@/lib/contact-schema';
import { track } from '@/lib/analytics';
import { paths } from '@/lib/site';
import Turnstile, { turnstileSiteKey } from './Turnstile';
import styles from './ContactForm.module.css';

export default function ContactForm() {
  const t = useTranslations('contact.form');
  const locale = useLocale();
  const services = t.raw('services') as string[];
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorKey, setErrorKey] = useState<'error' | 'errors.rate_limited' | 'errors.captcha'>('error');
  const [captcha, setCaptcha] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  const successRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactInput, unknown, ContactData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { hp_ref: '' },
  });

  // Al desaparecer el formulario, el foco pasa a la confirmación.
  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
  }, [status]);

  const onSubmit = async (data: ContactData) => {
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, locale, captcha }),
      });
      if (res.ok) {
        track('generate_lead', { service: data.service, page_locale: locale });
        setStatus('success');
        return;
      }
      setErrorKey(
        res.status === 429 ? 'errors.rate_limited' : res.status === 403 ? 'errors.captcha' : 'error'
      );
    } catch {
      setErrorKey('error');
    }
    // El token de Turnstile es de un solo uso: se pide otro para el reintento.
    setCaptcha('');
    setCaptchaRound((n) => n + 1);
    setStatus('error');
  };

  if (status === 'success') {
    return (
      <div className={styles.success} role="status" ref={successRef} tabIndex={-1}>
        <span className={styles.successIcon} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5l5 5L20 6.5" />
          </svg>
        </span>
        <h3 className={styles.successTitle}>{t('success_title')}</h3>
        <p className={styles.successDesc}>{t('success_desc')}</p>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.row}>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-name">{t('name')} *</label>
          <input
            id="cf-name"
            className="form-input"
            type="text"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'cf-name-error' : undefined}
            {...register('name')}
          />
          {errors.name && <span id="cf-name-error" className="form-error" role="alert">{t('errors.name')}</span>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-company">{t('company')}</label>
          <input
            id="cf-company"
            className="form-input"
            type="text"
            autoComplete="organization"
            {...register('company')}
          />
        </div>
      </div>

      <div className={styles.row}>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-email">{t('email')} *</label>
          <input
            id="cf-email"
            className="form-input"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'cf-email-error' : undefined}
            {...register('email')}
          />
          {errors.email && <span id="cf-email-error" className="form-error" role="alert">{t('errors.email')}</span>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-phone">{t('phone')}</label>
          <input
            id="cf-phone"
            className="form-input"
            type="tel"
            autoComplete="tel"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'cf-phone-error' : undefined}
            {...register('phone')}
          />
          {errors.phone && <span id="cf-phone-error" className="form-error" role="alert">{t('errors.phone')}</span>}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="cf-service">{t('service')} *</label>
        <select
          id="cf-service"
          className="form-select"
          aria-invalid={!!errors.service}
            aria-describedby={errors.service ? 'cf-service-error' : undefined}
          defaultValue=""
          {...register('service')}
        >
          <option value="" disabled>
            —
          </option>
          {services.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {errors.service && <span id="cf-service-error" className="form-error" role="alert">{t('errors.service')}</span>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="cf-message">{t('message')} *</label>
        <textarea
          id="cf-message"
          className="form-textarea"
          rows={5}
          aria-invalid={!!errors.message}
            aria-describedby={errors.message ? 'cf-message-error' : undefined}
          {...register('message')}
        />
        {errors.message && <span id="cf-message-error" className="form-error" role="alert">{t('errors.message')}</span>}
      </div>

      {/* Honeypot anti-spam: oculto para humanos */}
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor="cf-hp-ref">Ref</label>
        <input id="cf-hp-ref" type="text" tabIndex={-1} autoComplete="off" {...register('hp_ref')} />
      </div>

      <label className="form-checkbox-label">
        <input
          type="checkbox"
          className="form-checkbox"
          aria-invalid={!!errors.privacy}
            aria-describedby={errors.privacy ? 'cf-privacy-error' : undefined}
          {...register('privacy')}
        />
        <span>
          {t('privacy')}{' '}
          <Link href={`/${locale}${paths.privacy}`} className={styles.privacyLink}>
            {t('privacy_link')}
          </Link>{' '}
          *
        </span>
      </label>
      {errors.privacy && <span id="cf-privacy-error" className="form-error" role="alert">{t('errors.privacy')}</span>}

      {status === 'error' && (
        <p className={styles.errorBox} role="alert">{t(errorKey)}</p>
      )}

      <Turnstile key={captchaRound} locale={locale} onToken={setCaptcha} />

      <button
        type="submit"
        className="btn btn--primary btn--lg"
        disabled={status === 'sending' || (Boolean(turnstileSiteKey) && !captcha)}
      >
        {status === 'sending' ? t('sending') : t('submit')}
      </button>
    </form>
  );
}
