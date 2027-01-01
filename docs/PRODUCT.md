# Onilusion — product principles

The website presents Onilusion S.A.'s technology services to Spanish businesses and international visitors, provides a clear path to request help, and routes verified inquiries to configured channels. It is not the standalone CRM; the contact webhook is an integration boundary.

- Explain actual service categories and use cases from `lib/site.ts` and translation files rather than inventing testimonials, prices, guarantees or unsupported capabilities.
- Treat Spanish as the primary locale and preserve complete English/French journeys, consistent URLs and search metadata. Keep corporate identity data centralized in `lib/site.ts`.
- Make the service → contact or agenda journey clear. Collect only relevant contact details with explicit privacy acceptance. A production contact cannot truthfully succeed if no channel delivers it; retain existing anti-spam behavior for bots.
- Keep service/sector landings, navigation, FAQs and search metadata coherent. Preserve purposeful old-WordPress redirects and intended 404s; do not resurrect demo/category pages.
- Respect analytics and marketing consent. Improve conversion through measurable evidence rather than intrusive tracking or misleading UI.

Source of truth: README, `lib/site.ts`, `messages/{es,en,fr}.json`, `app/api/contact/route.ts`, `lib/contact-schema.ts`, `lib/contact-delivery.ts`, and `next.config.mjs`. Ask about material new product requirements rather than assuming them.
