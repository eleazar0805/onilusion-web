/**
 * Datos corporativos de Onilusion S.A.
 * Única fuente de verdad para SEO, Schema.org y componentes.
 */
export const site = {
  name: 'Onilusion S.A.',
  brand: 'Onilusion',
  url: 'https://www.onilusion.com',
  email: 'info@onilusion.com',
  phone: '914 009 634',
  phoneIntl: '+34914009634',
  whatsapp: '625 622 127',
  whatsappIntl: '34625622127',
  cif: 'A82874603',
  foundingDate: '2001-01-09',
  address: {
    street: 'Calle Doctor Esquerdo, 105',
    postalCode: '28007',
    city: 'Madrid',
    region: 'Madrid',
    country: 'ES',
  },
  locales: ['es', 'en', 'fr'] as const,
  defaultLocale: 'es' as const,
} as const;

export type Locale = (typeof site.locales)[number];

/** Rutas localizadas: el slug es único (ES) para URLs limpias y consistentes. */
export const paths = {
  home: '',
  services: '/servicios',
  about: '/sobre-nosotros',
  faq: '/preguntas-frecuentes',
  contact: '/contacto',
  legal: '/aviso-legal',
  privacy: '/politica-privacidad',
  cookies: '/politica-cookies',
} as const;

export function localeUrl(locale: string, path: string = ''): string {
  return `${site.url}/${locale}${path}`;
}

/** Landing por servicio: id de categoría → slug SEO (igual en todos los idiomas). */
export const serviceSlugs: Record<string, string> = {
  consultoria: 'consultoria-informatica',
  ciberseguridad: 'ciberseguridad',
  infraestructura: 'mantenimiento-informatico',
  telecom: 'telecomunicaciones',
  cloud: 'cloud-erp',
  desarrollo: 'desarrollo-software-web',
  hardware: 'equipamiento-tecnologico',
  auditorias: 'auditorias-informaticas',
};

export const slugToServiceId: Record<string, string> = Object.fromEntries(
  Object.entries(serviceSlugs).map(([id, slug]) => [slug, id])
);

export function servicePath(id: string): string {
  return `${paths.services}/${serviceSlugs[id] ?? id}`;
}

/** Landing por sector de actividad (/sectores/[slug]). */
export const sectorSlugs = [
  'centros-educativos',
  'despachos-abogados',
  'hoteles',
  'restaurantes',
  'agencias',
  'comercios',
  'pymes',
] as const;

/**
 * Landing que corresponde a cada etiqueta de `sectors.items` (mismo orden en los
 * tres idiomas). Oficinas y empresas de servicios comparten la landing de pymes.
 */
export const sectorItemSlugs = [
  'centros-educativos',
  'despachos-abogados',
  'agencias',
  'restaurantes',
  'hoteles',
  'comercios',
  'pymes',
  'pymes',
  'pymes',
] as const satisfies readonly SectorSlug[];

export type SectorSlug = (typeof sectorSlugs)[number];

/** Una entrada por landing, con la etiqueta más específica (la última: "Pymes"). */
export function sectorNavItems(labels: string[]): { slug: SectorSlug; label: string }[] {
  return sectorSlugs.map((slug) => ({ slug, label: labels[sectorItemSlugs.lastIndexOf(slug)] }));
}

/** Servicios que se recomiendan en cada landing de sector (ids de categoría). */
export const sectorServices: Record<SectorSlug, readonly string[]> = {
  'centros-educativos': ['infraestructura', 'ciberseguridad', 'telecom'],
  'despachos-abogados': ['ciberseguridad', 'infraestructura', 'auditorias'],
  hoteles: ['telecom', 'infraestructura', 'ciberseguridad'],
  restaurantes: ['hardware', 'telecom', 'infraestructura'],
  agencias: ['infraestructura', 'desarrollo', 'cloud'],
  comercios: ['hardware', 'telecom', 'infraestructura'],
  pymes: ['infraestructura', 'ciberseguridad', 'consultoria'],
};

/** Enlace de WhatsApp con un primer mensaje ya escrito en el idioma del visitante. */
const whatsappGreeting: Record<string, string> = {
  es: 'Hola, vengo de la web de Onilusion y me gustaría hacer una consulta.',
  en: 'Hello, I found you on the Onilusion website and would like to ask a question.',
  fr: 'Bonjour, je vous contacte depuis le site d’Onilusion et j’aimerais poser une question.',
};

export function whatsappUrl(locale: string, message?: string): string {
  const text = message ?? whatsappGreeting[locale] ?? whatsappGreeting.es;
  return `https://wa.me/${site.whatsappIntl}?text=${encodeURIComponent(text)}`;
}
