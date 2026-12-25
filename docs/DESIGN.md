# Onilusion — design principles

- Preserve the existing blue/cyan brand system: semantic tokens in `styles/globals.css`, CSS Modules, the Sora display and Inter body fonts; use shared components and existing spacing/radius scales before adding new tokens.
- Prioritize legibility and accessibility: white button text needs suitable gradient contrast; keep visible keyboard focus, clear semantic labels, responsive layouts, and accessible form errors. Honor reduced motion where applicable.
- Keep locale translations in `messages/`, not duplicated as hardcoded page text. Verify the three languages, including longer labels, mobile navigation, and form state messaging.
- Hero: keep desktop video enhancement and mobile poster behavior; avoid unnecessary mobile downloads and preserve fallback content. Use local imagery and existing performance patterns.
- Preserve consent dialog semantics, equal accept/reject prominence and ability to revisit preferences; the booking link and WhatsApp should remain understandable without sending external requests during testing.
- Base proposed changes on browser evidence at desktop and mobile widths; check navigation/SEO and visual consistency before presenting them.

Read the current components and global tokens before changing visuals; this document is a set of principles, not a new redesign.
