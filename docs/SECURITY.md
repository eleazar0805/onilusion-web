# Onilusion — security boundaries and threat model

Working threat model based on the code, not a security certification or legal opinion.

| Boundary | Risk | Existing controls / verification |
| --- | --- | --- |
| Browser → contact API | spam, unauthorized cross-origin contact, malformed/oversize input | `app/api/contact/route.ts`: origin/host and JSON checks, streamed 32 KB body cap, Zod schema, privacy flag, honeypot, rate limiter, optional Turnstile. Verify with synthetic tests and mock downstream calls. |
| Contact → email/webhook | lost inquiry, header injection, leakage, forged webhook or duplicate delivery | `lib/contact-delivery.ts`: server-only channel configuration, CR/LF neutralization in header fields, Resend or SMTP (TLS required where applicable), HTTPS webhook with HMAC signature and timestamp, request timeouts, Resend idempotency key and lead reference. Preserve recipient and payload contracts; validate receiver behavior separately if authorized, never send real email/webhooks in tests. |
| Abuse protection | spoofed IP, multi-instance limits, CAPTCHA failures | `lib/client-ip.ts`: trust Cloudflare IP only when configured behind Cloudflare; verify platform forwarding assumptions for other deployments. Rate limit in memory is per-instance, not a global WAF. `lib/turnstile.ts` requires both keys and fails closed on verification failure; mock it. |
| Browser content and tracking | malicious embeds, unexpected data sharing | `next.config.mjs`: conditional CSP origins, frame protections, no-store API responses, production source maps disabled. Verify consent gating and lazy map; do not widen CSP or expose secrets merely to make tests pass. |
| Build and deployment | vulnerable dependencies, credentials leaked through env or logs | CI runs lint, type-check, tests, build, and production high-severity audit. Keep secrets server-only and outside Git; never include real credentials, personal leads or production URLs in test payloads. |

Potential limitations: per-instance rate limiting; CSP currently permits inline script/style as needed by Next.js. Assess actual deployment and logs before declaring any risk resolved. Test changes in isolation with synthetic data; document material issues privately and submit verified fixes for review rather than testing against production.
