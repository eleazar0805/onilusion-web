import { z } from 'zod';

/** Esquema compartido cliente/servidor para el formulario de contacto. */
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional(),
  email: z.string().trim().max(200).pipe(z.email()),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s().-]*$/)
    .optional(),
  service: z.string().trim().min(1).max(80),
  message: z.string().trim().min(10).max(4000),
  privacy: z.literal(true),
  locale: z.enum(['es', 'en', 'fr']).optional(),
  // Honeypot: invisible para personas. Se acepta cualquier valor aquí y es la
  // API quien descarta el envío, para no dar pistas al bot.
  hp_ref: z.string().max(500).optional(),
  // Token de Cloudflare Turnstile (solo si la integración está activa).
  captcha: z.string().max(4096).optional(),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;
