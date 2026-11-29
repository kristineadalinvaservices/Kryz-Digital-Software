# GlowKit by Kryz

> **Moved (2026-11-29):** GlowKit now lives in its own private repository, `kristineadalinvaservices/glowkit`. This copy is frozen; make all changes there.

Mobile first, installable web app (PWA) for skincare and self care: routines, product shelf, skin journal. Local first, no account, no tracking, works offline. Built so it can later be wrapped with Capacitor for Google Play and the App Store without a rewrite.

Status: **MVP 0.1.0, live at https://glowkit-kryz.netlify.app (Netlify free plan, deployed 2026-11-29 with owner approval).**

## The eight modules
| # | Module | What it does | Where |
|---|---|---|---|
| 1 | Today | Today's routines as a checklist, progress ring, streak, shelf alert, journal nudge | `src/modules/Today.tsx` |
| 2 | Routines | Create morning, evening or other routines; days of week; ordered steps; link products; reminder time | `Routines.tsx` |
| 3 | Shelf | Products with opened date, months after opening (PAO) and printed expiry; computes use by date; Fresh / Use soon / Past use by; search, filters, swipe to remove | `Shelf.tsx` |
| 4 | Journal | Daily check in: skin and mood 1 to 5, tags, notes | `Journal.tsx` |
| 5 | Insights | Streak, 30 day completion, 7 day completion and skin charts, top tags | `Insights.tsx` |
| 6 | Reminders | Opt in notifications for routines and shelf alerts; permission only on tap | `Reminders.tsx` |
| 7 | Learn | Guides. **Drafts are unverified and excluded from the public build** | `Learn.tsx`, `learnDrafts.ts` |
| 8 | Settings and privacy | Light / Dark / Match device, reduce motion, export and import backup, delete all data, install guide, about | `Settings.tsx` |

Platform: bottom tab bar, swipe between tabs, swipe left to delete, bottom sheets, Android back gesture (hash routes), safe area insets, haptic tick, branded splash and icons, offline service worker, IndexedDB storage with persistence request.

## Commands (from the repo root)
| Command | What |
|---|---|
| `npm ci` | Install (once) |
| `npm run glowkit:dev` | Live dev server on port 5180 |
| `npm run glowkit:check` | Typecheck, unit tests, production + preview builds, release gate |
| `npm run glowkit:test:e2e` | 20 phone sized browser checks incl. offline and install |
| `node tests/glowkit/serve.mjs apps/glowkit/dist 4180` | Serve the production build locally |
| `node tests/glowkit/screenshots.mjs` | Regenerate screenshots (sample data) into `apps/glowkit/screenshots` |

Builds: `apps/glowkit/dist` = public production build. `apps/glowkit/dist-preview` = internal preview with unverified Learn drafts, marked on screen. Never host the preview publicly.

## Decisions made without waiting (all reversible)
- Lives in this repo at `apps/glowkit`, reusing the Kryz tokens (`src/ui/theme/tokens.css`), fonts and icon style from Kryz Quick Reply.
- App icon = official Kryz website icon, resized only. A dedicated GlowKit icon needs owner supplied artwork (logo rules forbid drawing one).
- Storage = IndexedDB, one record. Small and fast; swappable for Capacitor storage in `src/lib/db.ts`.
- Hosting = Netlify free plan, site `glowkit-kryz` in the owner's existing Netlify team (owner chose Netlify for the app and GoHighLevel for marketing). Only the checked `apps/glowkit/dist` build plus `netlify.toml` headers is uploaded, never the repo. Production is public; Netlify preview deploys stay behind team login. GitHub Pages workflow kept as a manual backup.
- To update the live site: `npm run glowkit:check && npm run glowkit:test:e2e`, then upload `apps/glowkit/dist` with the Netlify deploy tool (owner approval each release).
- The repo is public, so the unverified Learn draft text is readable in source code (not in the app). Move it to a private place before launch if that matters to you.
- Capacitor app id `com.kryzdigital.glowkit` (placeholder until the owner confirms the domain/company name).
- Free now, paid later: all current features are free and stay free; future paid extras plug in at `src/lib/plan.ts` (switched off, no purchase code). Plan: roadmap doc, "Free now, paid later".
- Example routines on first run are generic and editable; no skincare advice.

## Privacy and security
No network requests with user data (app code has no `fetch`), strict CSP, no inline scripts, no analytics, no third party code at runtime, fonts bundled. Imports are validated field by field (`src/lib/schema.ts`). Release gate: `scripts/glowkit-check.mjs`.

## Known limits (honest)
- Web reminders fire only while GlowKit is open or recently used. Closed app reminders need the Capacitor build (Local Notifications plugin).
- iPhone: notifications only after Add to Home Screen, iOS 16.4+.
- Data lives in one browser on one device; backup is manual export.

## Deferred to later releases
Progress photos, product barcode scan, ingredient lookup, cloud sync, multiple profiles, widgets, verified Learn guides, translations.

See `docs/glowkit/MOBILE-PUBLISHING-ROADMAP.md` for Google Play and App Store steps.
