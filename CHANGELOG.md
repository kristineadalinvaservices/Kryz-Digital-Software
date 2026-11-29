# Changelog

All notable changes. Format: Keep a Changelog; versions follow SemVer.

## GlowKit [0.1.0] (2026-11-29, MVP, live at https://glowkit-kryz.netlify.app)
### Added
- New product `apps/glowkit`: installable, offline, mobile first PWA for skincare and self care. Eight modules: Today, Routines, Shelf, Journal, Insights, Reminders, Learn, Settings and privacy.
- Bottom tab bar, swipe between tabs, swipe to delete, bottom sheets, undo toasts, Light / Dark (Kryz Signature) / Match device themes.
- IndexedDB storage with persistence request, validated backup export and import, delete all data.
- Service worker generated at build with versioned precache; manifest with official icon, maskable icon, shortcuts; iOS launch screens.
- Opt in notifications (permission only on tap); Capacitor config and platform seam for future native builds.
- Unverified Learn drafts only in the internal preview build; release gate `scripts/glowkit-check.mjs` blocks them from production.
- Tests: 10 unit, 20 phone sized end to end, 11 release checks. Manual GitHub Pages deploy workflow (runs only on owner trigger).
- Docs: `apps/glowkit/README.md`, `docs/glowkit/MOBILE-PUBLISHING-ROADMAP.md`, `docs/glowkit/PRIVACY-POLICY-DRAFT.md` (needs legal review).

## Kryz Quick Reply [0.1.0] (pre-release, not published)
### Brand (2026-11-25)
- Official Kryz logo integrated (onboarding, popup, sidebar, About, empty states) and official extension icons 16/32/48/128.
- Colours, radii and glow updated to Brand Guidelines v2; Light theme uses Warm White instead of pure white.
- Manrope, Instrument Serif and Inter bundled locally (SIL OFL 1.1); licence notices shipped in `licenses/`.
- Dashes removed from user-facing copy per brand voice.

### Added
- Template library: create, edit, duplicate, delete with 30-day recovery, folders, tags, favorites, pins, search, five sort orders.
- Dynamic variables with personalization form and live preview; sender name and meeting link from optional saved details.
- Copy and popup Insert into the focused field (activeTab).
- Per-site text shortcut expansion with explicit Tab/Enter, Esc dismiss, undo support, closed shadow-DOM prompt.
- 13 optional starter templates.
- Local analytics with estimated time saved and configurable typing speed.
- Light, Kryz Signature and System themes; motion preference; no startup flash.
- Onboarding with privacy commitment and separate, unchecked privacy acknowledgment and Terms acceptance.
- Privacy & Security Center: status, permissions, revoke, export all, clear stats, empty trash, delete all, reset.
- Import/export with validation, 2 MB limit, merge/replace.
- Draft Privacy Policy and Terms rendered in-app.
### Security
- Strict CSP (`connect-src 'none'`, no unsafe-*), no remote code, validated runtime messages and imports, sensitive-field protection, static security gate, SBOM.
