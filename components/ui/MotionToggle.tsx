'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import styles from './MotionToggle.module.css';

export const MOTION_EVENT = 'onilusion:motion';

/** Pausa el vídeo del hero y la franja de marcas (WCAG 2.2.2). */
export default function MotionToggle() {
  const t = useTranslations('hero');
  const [paused, setPaused] = useState(false);

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    document.documentElement.toggleAttribute('data-motion-paused', next);
    window.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: { paused: next } }));
  };

  return (
    <button type="button" className={styles.toggle} onClick={toggle} aria-label={paused ? t('play') : t('pause')}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
      </svg>
    </button>
  );
}
