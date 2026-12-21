'use client';

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { site } from '@/lib/site';

type Props = {
  className?: string;
  linkClassName?: string;
  activeClassName?: string;
  separatorClassName?: string;
  onNavigate?: () => void;
};

/** Cambia de idioma conservando la página actual. */
export default function LanguageSwitch({
  className,
  linkClassName,
  activeClassName,
  separatorClassName,
  onNavigate,
}: Props) {
  const t = useTranslations('a11y');
  const locale = useLocale();
  const pathname = usePathname();
  const rest = pathname.replace(/^\/(es|en|fr)(?=\/|$)/, '');

  return (
    <div className={className} role="group" aria-label={t('language')}>
      {site.locales.map((l, i) => (
        <span key={l} style={{ display: 'contents' }}>
          {i > 0 && (
            <span className={separatorClassName} aria-hidden="true">
              ·
            </span>
          )}
          <Link
            href={`/${l}${rest}`}
            className={locale === l ? activeClassName : linkClassName}
            lang={l}
            hrefLang={l}
            aria-current={locale === l ? 'true' : undefined}
            onClick={onNavigate}
          >
            {l.toUpperCase()}
          </Link>
        </span>
      ))}
    </div>
  );
}
