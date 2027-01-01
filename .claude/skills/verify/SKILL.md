---
name: verify
description: Verify Onilusion website changes with the repository's exact CI commands, local multilingual browser smoke tests, synthetic contact delivery checks, and proof before claiming completion.
---
# Verify Onilusion

Read [product principles](../../../docs/PRODUCT.md), [design principles](../../../docs/DESIGN.md), [security boundaries](../../../docs/SECURITY.md), README, and the changed source. Use a clean checkout/worktree and record the base commit and diff.

## Baseline and CI parity

Use Node 22 to match `.github/workflows/ci.yml` (package minimum 20.9). Install pinned dependencies using the committed lockfile, then run:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

Record actual exit status of each. If install/build/audit requires unavailable network or credentials, describe the blocker and do not claim a pass. Never use real production env files. Audit findings are evidence, not permission to force-update dependencies.

## Local smoke and regression scenarios

- Start a local preview with `npm run dev` (or `npm start` after a successful build). Check /es, /en, /fr and affected services, sectors, contact, FAQ and legal routes. Preserve localized labels, navigation, canonical/hreflang, sitemap, metadata, structured data and intended redirect/404 behavior. Test representative mobile and desktop widths; inspect browser errors, keyboard focus, form states and horizontal overflow.
- Contact API: in mocked/in-process tests use synthetic fields/no personal data. Cover valid payload, missing privacy acceptance, invalid JSON/data, unsupported content type, absent/mismatched Origin, body over 32 KB, sixth submission in one 15-minute window using an isolated clock/key, honeypot fake success (no delivery), CAPTCHA-enabled failure and successful verification through stubs. Test real contract in `app/api/contact/route.ts`, not external services.
- Delivery: stub fetch, nodemailer, and webhook; verify Resend precedence over SMTP, signed HTTPS webhook contract with fake secret, timeout/failure handling, and success if at least one configured channel succeeds. Verify production returns 503 when delivery isn't configured; the development-only mock success does not prove delivery. Never enable credentials or send contact leads to real email, CRM, webhook, online agenda or Turnstile from tests.
- Consent: use a local browser profile; assert no tracking requests before consent or after reject/withdrawal, clear stored decisions to test initial visit, mock external Google analytics/Maps/Turnstile as needed. Check equivalent prominence of accept/reject controls and preferences reopening. Do not actually contact tracking providers.
- For optimization capture reproducible before/after metrics (build times, bundle output, local synthetic page load, or CI p90 as appropriate) under equivalent conditions. Do not skip tests or weaken CSP to win a metric.

## Completion evidence

Check the final diff for unrelated files and secrets; record each command, actual result, integration coverage, screenshots/observations when applicable, remaining limitations and rollback. Work through reversible blockers, but do not report runtime success unless it was executed. Keep changes in a dedicated branch and draft PR; never merge, deploy, or modify live services automatically.
