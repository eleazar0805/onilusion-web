# Onilusion S.A. — Web Corporativa

Sitio web corporativo de **Onilusion S.A.**, empresa tecnológica española con sede en Madrid y cobertura nacional.

Construido con **Next.js 16**, **next-intl** (ES / EN / FR), **TypeScript** y **CSS Modules**.

---

## Requisitos

- Node.js ≥ 20.9
- npm ≥ 9

---

## Instalación y desarrollo local

```bash
# Instalar dependencias
cd onilusion-web
npm install

# Variables de entorno
cp .env.example .env.local
# Editar .env.local con las credenciales de email

# Servidor de desarrollo (http://localhost:3000)
npm run dev
```

---

## Variables de entorno

Crea `.env.local` a partir de `.env.example`:

| Variable | Descripción |
|---|---|
| `CONTACT_EMAIL`, `CONTACT_FROM` | Receptor y remitente de los avisos del formulario |
| `RESEND_API_KEY` | Envío por Resend (tiene prioridad sobre SMTP) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Envío por SMTP |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` | Copia firmada de cada solicitud a un CRM, n8n, Make o Zapier |
| `TRUST_CLOUDFLARE` | `true` solo si el dominio pasa por el proxy de Cloudflare |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Antispam Cloudflare Turnstile (configurar las dos) |
| `NEXT_PUBLIC_BOOKING_URL` | Enlace a la agenda online |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GTM_ID` | Analítica; solo se carga tras el consentimiento |

**El formulario necesita al menos un canal** (Resend, SMTP o webhook). Sin ninguno devuelve un error visible en lugar de perder la solicitud.
Las variables `NEXT_PUBLIC_*` se incorporan al compilar: tras cambiarlas hay que volver a desplegar.

> ⚠️ **Nunca subas `.env.local` a Git** — está excluido en `.gitignore`.

---

## Scripts

```bash
npm run dev      # Desarrollo con hot-reload
npm run build    # Build de producción
npm run start    # Servir el build
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm test           # Tests unitarios (Vitest)
```

---

## Estructura

```
onilusion-web/
├── app/[locale]/          # Rutas ES/EN/FR
│   ├── page.tsx           # Home
│   ├── layout.tsx         # Layout raíz
│   ├── servicios/
│   ├── sobre-nosotros/
│   ├── contacto/
│   ├── preguntas-frecuentes/
│   └── aviso-legal / politica-*/
├── app/api/contact/       # API route del formulario
├── components/
│   ├── layout/            # Header, Footer, CookieBanner
│   ├── sections/          # Hero, Services, Cyber, WhyChooseUs…
│   └── ui/                # Icon, Logo, Reveal, CountUp, JsonLd
├── lib/
│   ├── site.ts            # Datos corporativos (fuente única de verdad)
│   ├── schema.ts          # Schema.org JSON-LD
│   ├── seo.ts             # Metadata por página
│   └── contact-schema.ts  # Validación Zod del formulario
├── messages/
│   ├── es.json            # Español (idioma principal)
│   ├── en.json            # Inglés
│   └── fr.json            # Francés
├── public/videos/
│   ├── hero.webm / .mp4   # Vídeo de fondo del hero (solo escritorio)
│   └── hero-poster.webp   # Póster (única imagen del hero en móvil)
└── styles/globals.css     # Design tokens y utilidades
```

---

## Despliegue

### Vercel (recomendado)

1. Importa el repositorio en [vercel.com](https://vercel.com).
2. Añade las variables de entorno en **Settings → Environment Variables**.
3. Conecta `onilusion.com` en **Settings → Domains**.

### VPS / Node.js

```bash
npm run build && npm run start
```

Configura Nginx como proxy inverso hacia el puerto 3000.

### Cloudflare

Coloca Cloudflare delante para CDN, protección DDoS y SSL.  
Los security headers ya están configurados en `next.config.mjs`.

---

## SEO incluido

- Title, description y canonical por página e idioma.
- hreflang ES / EN / FR.
- Open Graph + Twitter Cards.
- Schema.org: Organization, ProfessionalService, OfferCatalog, FAQPage, BreadcrumbList.
- Sitemap en `/sitemap.xml` · Robots en `/robots.txt`.

---

## Empresa

**Onilusion S.A.**  
CIF: A82874603  
Calle Doctor Esquerdo, 105 · 28007 Madrid · España  
📞 914 009 634 · 💬 625 622 127  
✉️ info@onilusion.com · 🌐 www.onilusion.com

---

*© 2001–2026 Onilusion S.A. Todos los derechos reservados.*
