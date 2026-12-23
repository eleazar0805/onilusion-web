'use client';

import { useEffect, useRef } from 'react';
import { MOTION_EVENT } from '@/components/ui/MotionToggle';
import styles from './Hero.module.css';

/**
 * Vídeo de fondo del hero: decorativo, silencioso y en bucle, con póster.
 *
 * `preload="none"` y sin `autoPlay`: no se descarga nada hasta que decidimos
 * reproducirlo. En móvil, con ahorro de datos o con prefers-reduced-motion se
 * queda el póster (son 1,5–2,7 MB que competirían con el contenido).
 *
 * React no serializa el atributo `muted` en el HTML inicial, así que los
 * navegadores estrictos ven un vídeo "con sonido" y bloquean la reproducción:
 * por eso se fuerza por JS.
 */
export default function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const allowed =
      window.matchMedia('(min-width: 769px)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !saveData;
    if (!allowed) return;

    video.muted = true;
    video.defaultMuted = true;
    const play = () =>
      video.play().catch(() => {
        /* Reproducción bloqueada por el navegador: se muestra el póster. */
      });
    const onMotion = (e: Event) => {
      if ((e as CustomEvent<{ paused: boolean }>).detail.paused) video.pause();
      else play();
    };

    play();
    window.addEventListener(MOTION_EVENT, onMotion);
    return () => window.removeEventListener(MOTION_EVENT, onMotion);
  }, []);

  return (
    <video
      ref={videoRef}
      className={styles.video}
      muted
      loop
      playsInline
      preload="none"
      poster="/videos/hero-poster.webp"
      aria-hidden="true"
      tabIndex={-1}
    >
      {/* WebM (VP9): ~la mitad de peso; los navegadores que no lo soporten usan el mp4 */}
      <source src="/videos/hero.webm" type="video/webm" />
      <source src="/videos/hero.mp4" type="video/mp4" />
    </video>
  );
}
