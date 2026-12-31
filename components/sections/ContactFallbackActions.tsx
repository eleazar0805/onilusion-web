'use client';

import { launchFallback } from '@/lib/contact-fallback-action';
import styles from './ContactForm.module.css';

type Props = {
  links: { whatsapp: string; email: string };
  whatsappLabel: string;
  emailLabel: string;
};

/**
 * Los destinos contienen datos del formulario. No deben vivir en href ni en
 * atributos data-* observables por la medición automática de enlaces.
 * Se abren únicamente cuando el visitante elige un canal de entrega.
 */
export default function ContactFallbackActions({ links, whatsappLabel, emailLabel }: Props) {
  return (
    <p className={styles.errorActions}>
      <button type="button" className="btn btn--primary" onClick={() => launchFallback('whatsapp', links)}>
        {whatsappLabel}
      </button>
      <button type="button" className="btn btn--secondary" onClick={() => launchFallback('email', links)}>
        {emailLabel}
      </button>
    </p>
  );
}
