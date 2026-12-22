import { describe, expect, it } from 'vitest';
import es from '@/messages/es.json';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import sitemap from '@/app/sitemap';
import { contactSchema } from '@/lib/contact-schema';
import { sectorItemSlugs, sectorNavItems, sectorServices, sectorSlugs, serviceSlugs, site } from '@/lib/site';

const messages = { es, en, fr };

/** Rutas de todas las claves, incluidos los índices de las listas. */
function keys(value: unknown, path = ''): string[] {
  if (value === null || typeof value !== 'object') return [path];
  return Object.entries(value).flatMap(([k, v]) => keys(v, `${path}.${k}`));
}

describe('traducciones', () => {
  it.each(['en', 'fr'] as const)('%s tiene exactamente las claves de es', (locale) => {
    expect(keys(messages[locale]).sort()).toEqual(keys(es).sort());
  });

  it.each(['es', 'en', 'fr'] as const)('%s no tiene textos vacíos ni menciona ayudas públicas', (locale) => {
    const text = JSON.stringify(messages[locale]);
    expect(text).not.toContain('""');
    expect(text).not.toMatch(/kit digital/i);
  });

  it.each(['es', 'en', 'fr'] as const)('%s: los servicios del formulario pasan la validación', (locale) => {
    for (const service of messages[locale].contact.form.services) {
      expect(contactSchema.shape.service.safeParse(service).success).toBe(true);
    }
  });
});

describe('servicios y sectores', () => {
  it.each(['es', 'en', 'fr'] as const)('%s: hay una landing por cada servicio', (locale) => {
    const ids = messages[locale].pages.services.categories.map((c) => c.id).sort();
    expect(ids).toEqual(Object.keys(serviceSlugs).sort());
    expect(messages[locale].services.items.map((i) => i.id).sort()).toEqual(ids);
  });

  it('cada sector recomienda servicios que existen', () => {
    for (const slug of sectorSlugs) {
      for (const id of sectorServices[slug]) expect(serviceSlugs).toHaveProperty(id);
    }
  });

  it('cada etiqueta de sector tiene su landing', () => {
    expect(sectorItemSlugs).toHaveLength(es.sectors.items.length);
    expect(sectorNavItems(es.sectors.items)).toEqual([
      { slug: 'centros-educativos', label: 'Centros educativos' },
      { slug: 'despachos-abogados', label: 'Despachos de abogados' },
      { slug: 'hoteles', label: 'Hoteles' },
      { slug: 'restaurantes', label: 'Restaurantes y hostelería' },
      { slug: 'agencias', label: 'Agencias' },
      { slug: 'comercios', label: 'Comercios' },
      { slug: 'pymes', label: 'Pymes' },
    ]);
  });
});

describe('sitemap', () => {
  it('lista cada página una vez por idioma, sin fecha inventada', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.length % site.locales.length).toBe(0);
    expect(entries.every((e) => e.lastModified === undefined)).toBe(true);
  });
});
