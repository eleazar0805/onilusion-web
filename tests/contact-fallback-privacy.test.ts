import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ContactFallbackActions from '@/components/sections/ContactFallbackActions';
import { launchFallback } from '@/lib/contact-fallback-action';
import { writeConsent } from '@/lib/consent';
import { track } from '@/lib/analytics';

const secret = 'synthetic-person%40example.invalid';
const links = {
  whatsapp: 'https://wa.me/000?text=' + secret,
  email: 'mailto:info@example.invalid?body=' + secret,
};
const gtag = vi.fn();
const open = vi.fn();
const assign = vi.fn();
const store = new Map<string, string>();
const localStorage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } };

describe('contact fallback privacy', () => {
  beforeEach(() => {
    store.clear();
    gtag.mockReset();
    open.mockReset();
    assign.mockReset();
    vi.stubGlobal('window', { localStorage, gtag, open, location: { pathname: '/es/contacto', assign } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('renders only non-submitting buttons, with no sensitive href or data-* attribute', () => {
    const html = renderToStaticMarkup(createElement(ContactFallbackActions, { links, whatsappLabel: 'WhatsApp', emailLabel: 'Email' }));
    expect(html.match(/<button type="button"/g)).toHaveLength(2);
    expect(html).not.toMatch(/<a\b|href=|data-/);
    expect(html).not.toContain(secret);
    expect(html).not.toContain('mailto:');
    expect(html).not.toContain('wa.me');
  });

  it.each(['whatsapp', 'email'] as const)('opens selected %s only on explicit action and tracks a safe event', (method) => {
    writeConsent(localStorage, { analytics: true, marketing: false });
    launchFallback(method, links);
    if (method === 'whatsapp') {
      expect(open).toHaveBeenCalledExactlyOnceWith(links.whatsapp, '_blank', 'noopener,noreferrer');
      expect(assign).not.toHaveBeenCalled();
    } else {
      expect(assign).toHaveBeenCalledExactlyOnceWith(links.email);
      expect(open).not.toHaveBeenCalled();
    }
    expect(gtag).toHaveBeenCalledExactlyOnceWith('event', 'contact_click', { method, page_path: '/es/contacto' });
    expect(JSON.stringify(gtag.mock.calls)).not.toContain(secret);
  });

  it('still opens the chosen channel while analytics consent is absent or withdrawn', () => {
    launchFallback('whatsapp', links);
    writeConsent(localStorage, { analytics: false, marketing: true });
    launchFallback('email', links);
    expect(gtag).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledOnce();
    expect(assign).toHaveBeenCalledOnce();
  });

  it('stops manual events immediately on withdrawal even while gtag is loaded', () => {
    writeConsent(localStorage, { analytics: true, marketing: false });
    track('generate_lead');
    writeConsent(localStorage, { analytics: false, marketing: false });
    track('generate_lead');
    expect(gtag).toHaveBeenCalledTimes(1);
  });

  it('fails closed if storage access throws, without blocking the fallback', () => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    launchFallback('email', links);
    expect(gtag).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledOnce();
  });
});
