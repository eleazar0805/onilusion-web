'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { track } from '@/lib/analytics';
import { fallbackLinks } from '@/lib/contact-fallback';
import { contactSchema, type ContactData, type ContactInput } from '@/lib/contact-schema';
import { paths, site } from '@/lib/site';
import Turnstile, { turnstileSiteKey } from './Turnstile';
import styles from './ContactForm.module.css';

type Status = 'idle' | 'sending' | 'success' | 'error' | 'error_rate' | 'error_unavailable' | 'error_captcha';

function statusFor(code: number): Status {
  if (code === 403) return 'error_captcha';
  if (code === 429) return 'error_rate';
  if (code === 502 || code === 503) return 'error_unavailable';
  return 'error';
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} className="form-error" role="alert">
      {children}
    </span>
  );
}

export default function ContactForm() {
  const t = useTranslations('contact.form');
  const locale = useLocale();
  const services = t.raw('services') as string[];
  const [status, setStatus] = useState<Status>('idle');
  const [unsent, setUnsent] = useState<ContactData | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  const successRef = useRef<HTMLHeadingElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactInput, unknown, ContactData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { website: '', service: '' },
  });

  // El formulario desaparece al enviarse: el foco pasa a la confirmación.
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
      setStatus(statusFor(res.status));
    } catch {
      setStatus('error');
    }
    setUnsent(data);
    // El token de Turnstile es de un solo uso: se pide otro para el reintento.
    setCaptcha('');
    setCaptchaRound((n) => n + 1);
  };

  /** Atributos comunes de un campo: registro, estado de error y su descripción. */
  const field = (name: Exclude<keyof ContactInput, 'website' | 'locale' | 'captcha'>) => ({
    id: `cf-${name}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `cf-${name}-error` : undefined,
    ...register(name),
  });

  if (status === 'success') {
    return (
      <div className={styles.success} role="status">
        <span className={styles.successIcon} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5l5 5L20 6.5" />
          </svg>
        </span>
        <h2 ref={successRef} tabIndex={-1} className={styles.successTitle}>
          {t('success_title')}
        </h2>
        <p className={styles.successDesc}>{t('success_desc')}</p>
      </div>
    );
  }

  const failed = status === 'error' || status === 'error_rate' || status === 'error_unavailable' || status === 'error_captcha';

  const links =
    failed && unsent
      ? fallbackLinks(unsent, locale, {
          name: t('name'),
          company: t('company'),
          email: t('email'),
          phone: t('phone'),
          service: t('service'),
        })
      : null;

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.row}>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-name">{t('name')} *</label>
          <input className="form-input" type="text" autoComplete="name" maxLength={120} aria-required="true" {...field('name')} />
          {errors.name && <FieldError id="cf-name-error">{t('errors.name')}</FieldError>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-company">{t('company')}</label>
          <input className="form-input" type="text" autoComplete="organization" maxLength={160} {...field('company')} />
        </div>
      </div>

      <div className={styles.row}>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-email">{t('email')} *</label>
          <input className="form-input" type="email" autoComplete="email" maxLength={200} aria-required="true" {...field('email')} />
          {errors.email && <FieldError id="cf-email-error">{t('errors.email')}</FieldError>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-phone">{t('phone')}</label>
          <input className="form-input" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
          {errors.phone && <FieldError id="cf-phone-error">{t('errors.phone')}</FieldError>}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="cf-service">{t('service')} *</label>
        <select className="form-select" aria-required="true" {...field('service')}>
          <option value="" disabled>
            —
          </option>
          {services.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {errors.service && <FieldError id="cf-service-error">{t('errors.service')}</FieldError>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="cf-message">{t('message')} *</label>
        <textarea className="form-textarea" rows={5} maxLength={4000} aria-required="true" {...field('message')} />
        {errors.message && <FieldError id="cf-message-error">{t('errors.message')}</FieldError>}
      </div>

      {/* Honeypot anti-spam: oculto para humanos */}
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor="cf-website">Website</label>
        <input id="cf-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <label className="form-checkbox-label" htmlFor="cf-privacy">
        <input type="checkbox" className="form-checkbox" aria-required="true" {...field('privacy')} />
        <span>
          {t('privacy')}{' '}
          <Link href={`/${locale}${paths.privacy}`} className={styles.privacyLink}>
            {t('privacy_link')}
          </Link>{' '}
          *
        </span>
      </label>
      {errors.privacy && <FieldError id="cf-privacy-error">{t('errors.privacy')}</FieldError>}

      {failed && (
        <div className={styles.errorBox} role="alert">
          <p>{t(status)}</p>
          {links && (
            <p className={styles.errorActions}>
              <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--primary">
                {t('send_whatsapp')}
              </a>
              <a href={links.email} className="btn btn--secondary">
                {t('send_email')}
              </a>
            </p>
          )}
          <p className={styles.errorLinks}>
            <a href={`tel:${site.phoneIntl}`}>{site.phone}</a>
            <span>{site.email}</span>
          </p>
        </div>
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
