'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

type RevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'li';
};

/**
 * Aparición progresiva al entrar en viewport.
 * Respeta prefers-reduced-motion (muestra el contenido sin animación).
 */
export default function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const props = {
    className: `reveal ${visible ? 'reveal--visible' : ''} ${className}`,
    style: delay ? { transitionDelay: `${delay}ms` } : undefined,
  };

  return Tag === 'li' ? (
    <li ref={ref as RefObject<HTMLLIElement | null>} {...props}>{children}</li>
  ) : (
    <div ref={ref as RefObject<HTMLDivElement | null>} {...props}>{children}</div>
  );
}
