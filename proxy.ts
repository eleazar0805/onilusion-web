import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const handleI18n = createMiddleware(routing);

/* El WordPress anterior publicaba en su sitemap miles de URLs de spam
   /products/<id>. 410 (Gone) indica a los buscadores que las retiren. */
const SPAM_URL = /^\/products(\/|$)/;

export default function proxy(request: NextRequest) {
  if (SPAM_URL.test(request.nextUrl.pathname)) {
    return new NextResponse('Gone', { status: 410, headers: { 'X-Robots-Tag': 'noindex' } });
  }
  return handleI18n(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
