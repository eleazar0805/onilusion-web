'use client';

import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import Logo from '@/components/ui/Logo';
import Icon from '@/components/ui/Icon';
import LanguageSwitch from './LanguageSwitch';
import { site, paths } from '@/lib/site';
import styles from './Header.module.css';

export default function Header() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
    // También al montar: la página puede cargarse ya desplazada (recarga, ancla).
    const raf = requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update);
    };
  }, []);

  // Con el menú abierto: bloquear scroll del fondo, llevar el foco al menú,
  // mantenerlo entre el menú y su botón, y permitir cerrar con Escape.
  // El bloqueo va en <html>: ponerlo en <body> lo convierte en contenedor de
  // scroll y rompe el header sticky (desaparecía al abrir el menú con scroll).
  useEffect(() => {
    if (!menuOpen) return;
    const menu = menuRef.current;
    const toggle = toggleRef.current;
    document.documentElement.style.overflow = 'hidden';
    menu?.querySelector<HTMLElement>('a')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggle?.focus();
        return;
      }
      if (e.key !== 'Tab' || !menu || !toggle) return;
      const items = [toggle, ...menu.querySelectorAll<HTMLElement>('a, button')];
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = (index + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      e.preventDefault();
      items[index === -1 ? 0 : next].focus();
    };
    // Si se ensancha la ventana el menú se oculta por CSS: hay que liberar el scroll.
    const desktop = window.matchMedia('(min-width: 901px)');
    const onDesktop = () => desktop.matches && setMenuOpen(false);

    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onDesktop);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onDesktop);
    };
  }, [menuOpen]);

  const navLinks = [
    { href: `/${locale}`, label: t('nav.home') },
    { href: `/${locale}${paths.services}`, label: t('nav.services') },
    { href: `/${locale}${paths.about}`, label: t('nav.about') },
    { href: `/${locale}${paths.faq}`, label: t('nav.faq') },
    { href: `/${locale}${paths.contact}`, label: t('nav.contact') },
  ];

  const isCurrent = (href: string) => pathname === href;
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
        <div className="container">
          <nav className={styles.nav} aria-label={t('a11y.main_nav')}>
            <Link href={`/${locale}`} className={styles.logo}>
              <Logo tagline={t('a11y.logo_tagline')} />
              <span className="sr-only">, {t('a11y.home_link')}</span>
            </Link>

            {/* Navegación de escritorio */}
            <ul className={styles.navLinks} role="list">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={styles.navLink}
                    aria-current={isCurrent(link.href) ? 'page' : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <a
                href={`tel:${site.phoneIntl}`}
                className={styles.phone}
                aria-label={`${t('a11y.phone')} ${site.phone}`}
              >
                <Icon name="phone" size={15} />
                <span>{site.phone}</span>
              </a>
              <a
                href={`https://wa.me/${site.whatsappIntl}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsapp}
                aria-label={`WhatsApp ${site.whatsapp}`}
              >
                <Icon name="whatsapp" size={17} />
              </a>

              <LanguageSwitch
                className={styles.langSwitch}
                linkClassName={styles.lang}
                activeClassName={styles.langActive}
                separatorClassName={styles.langSep}
              />

              <Link href={`/${locale}${paths.contact}`} className="btn btn--primary btn--sm">
                {t('nav.cta')}
              </Link>

              <button
                ref={toggleRef}
                type="button"
                className={styles.hamburger}
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? t('a11y.close_menu') : t('a11y.open_menu')}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
              >
                <span className={`${styles.bar} ${menuOpen ? styles.barOpen1 : ''}`} />
                <span className={`${styles.bar} ${menuOpen ? styles.barOpen2 : ''}`} />
                <span className={`${styles.bar} ${menuOpen ? styles.barOpen3 : ''}`} />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Menú móvil: fuera del header para que position:fixed funcione
          desde cualquier punto de la página (el backdrop-filter del header
          crearía un containing block y lo desposicionaría).
          `inert` saca todo su contenido del foco y del lector mientras está cerrado. */}
      <div
        ref={menuRef}
        id="mobile-menu"
        className={`${styles.mobileMenu} ${menuOpen ? styles.mobileMenuOpen : ''}`}
        inert={!menuOpen}
      >
        <nav className={styles.mobileMenuInner} aria-label={t('a11y.mobile_nav')}>
          <ul role="list">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={styles.mobileLink}
                  onClick={closeMenu}
                  aria-current={isCurrent(link.href) ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className={styles.mobileContact}>
            <a href={`tel:${site.phoneIntl}`} className={styles.mobileChannel}>
              <Icon name="phone" size={17} />
              {site.phone}
            </a>
            <a
              href={`https://wa.me/${site.whatsappIntl}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.mobileChannel}
            >
              <Icon name="whatsapp" size={17} />
              {site.whatsapp}
            </a>
          </div>

          <LanguageSwitch
            className={styles.mobileLang}
            linkClassName={styles.lang}
            activeClassName={styles.langActive}
            separatorClassName={styles.langSep}
            onNavigate={closeMenu}
          />

          <Link href={`/${locale}${paths.contact}`} className="btn btn--primary" onClick={closeMenu}>
            {t('nav.cta')}
          </Link>
        </nav>
      </div>
    </>
  );
}
