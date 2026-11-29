# GlowKit: mobile app publishing roadmap

How GlowKit goes from free web app (Phase 1) to Google Play and the Apple App Store. **Nothing here is bought, submitted or published without the owner's approval.** Fees and rules below are as I understand them in late 2026: confirm each on the official page when you enrol, because stores change them.

## Phases at a glance
| Phase | What | Cost | Needs approval for |
|---|---|---|---|
| 1 Web app (now) | Installable PWA on free hosting (GitHub Pages) | 0 | Deploy |
| 2 Native wrap | Add Capacitor, Android + iOS projects, native local notifications | 0 | Nothing (code only) |
| 3 Google Play | Developer account, closed test, production release | 25 USD once | Account purchase, every release |
| 4 App Store | Apple Developer Program, TestFlight, review | 99 USD per year | Membership purchase, every release |

## Phase 2: wrap with Capacitor (no rewrite)
Already prepared in code: relative paths (`base: './'`), hash routing, `apps/glowkit/capacitor.config.json`, platform seam in `src/lib/platform.ts` (notifications, file save, haptics), storage seam in `src/lib/db.ts`, safe area insets, portrait layout, offline first.

Steps (about one working day):
1. `npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios @capacitor/local-notifications @capacitor/splash-screen` (all free, MIT).
2. From `apps/glowkit`: `npx cap add android` and `npx cap add ios`.
3. In `platform.ts`, when `isNative()`, use LocalNotifications.schedule for routine times (works with the app closed) and Filesystem/Share for backup export.
4. Generate native icons and splash with `@capacitor/assets` from the official icon (resize only).
5. `npm run glowkit:build && npx cap sync`, then open Android Studio / Xcode.
6. Re run all GlowKit tests plus a manual pass on a real phone.

## Phase 3: Google Play
**Account:** Google Play Console developer account, one time fee 25 USD. Choose *Organization* for Kryz Digital Partners (needs a free D-U-N-S number, a company website and email, identity verification) or *Personal* (faster, but new personal accounts must run a closed test with at least 12 testers for 14 continuous days before production).
**Technical:** signed Android App Bundle (.aab); Play App Signing; target the Android API level Google requires that year; 512 x 512 icon, 1024 x 500 feature graphic, 2 to 8 phone screenshots (we have a generator: `tests/glowkit/screenshots.mjs`).
**Privacy and policy:**
- Privacy policy URL (public page). Draft: `docs/glowkit/PRIVACY-POLICY-DRAFT.md`, needs legal review.
- Data safety form: "No data collected, no data shared" is accurate for the current build. Re check if anything changes.
- Content rating questionnaire (IARC). Target audience: adults or 13+, decide with counsel.
- Health claims: describe GlowKit as an organizer, never as diagnosis or treatment.
- POST_NOTIFICATIONS permission on Android 13+: ask only when the user turns reminders on (already how the app works). Exact alarms are not needed.
**Submission:** internal test, then closed test, then production with staged rollout. Review usually takes from hours to a few days.

## Phase 4: Apple App Store
**Account:** Apple Developer Program, 99 USD per year (fee waivers exist only for some nonprofits, schools and government). Organization enrolment needs a D-U-N-S number and legal entity; individual enrolment shows your personal name as seller.
**Technical:** a Mac with Xcode is required to build and upload (or a cloud Mac build service; some have free tiers, check limits). App icon 1024 x 1024 without transparency. Screenshots for 6.9 inch iPhone (and iPad if supported). Built with the current required Xcode/iOS SDK.
**Privacy and policy:**
- Privacy policy URL and App Privacy "nutrition label": *Data Not Collected* matches the current build.
- No account, so the account deletion rule does not apply. If accounts are ever added, in app deletion is mandatory.
- Guideline 4.2 (minimum functionality): wrapped websites get rejected. GlowKit's offline storage, native local notifications and full app flows are what make it acceptable. Ship Phase 2 native notifications before submitting.
- No medical claims (guideline 1.4); keep the "not medical advice" line.
- Age rating questionnaire; export compliance: the app uses no non exempt encryption (set `ITSAppUsesNonExemptEncryption` to false after confirming).
**Submission:** archive in Xcode, upload, TestFlight internal testers, then submit for review. Typical review is one to three days; first reviews can bounce on metadata.

## Shared checklist before any store submission
- [ ] Owner approval of name, icon (dedicated GlowKit artwork if wanted), descriptions, screenshots
- [ ] Learn guides reviewed by a qualified professional, or Learn hidden
- [ ] Privacy policy and terms approved by counsel and hosted at a public URL
- [ ] Support email and website for the listing
- [ ] Manual test on at least one real Android and one real iPhone
- [ ] Version number and changelog updated; `npm run glowkit:check` and `npm run glowkit:test:e2e` green

## Free now, paid later
Decision (2026-11-29): GlowKit launches free. A paid tier comes later, after approval.

**Model I recommend: free core, paid extras ("GlowKit Plus").**
- Everything in the app today stays free forever. Taking away features people already use breaks trust and invites bad reviews.
- Plus adds new extras only, for example progress photos, longer history charts, barcode scan, extra themes, multiple profiles, home screen widgets. Candidate list: `apps/glowkit/src/lib/plan.ts`.
- Privacy controls (export, delete) are never paid.
- Wording: say "free" for the core app, never "free forever" for everything.

**How to charge without breaking the no account, no tracking promise:**
| Route | How | Fee (confirm when enrolling) | Fits the privacy promise? |
|---|---|---|---|
| App stores (recommended) | Google Play Billing and Apple In App Purchase inside the Phase 2 native apps | 15% on the first 1M USD a year via Google's reduced rate and Apple's Small Business Program; 30% above that | Yes. The store handles payment and identity; GlowKit needs no account of its own |
| Web app | Payment link plus license key, or accounts | Card processor fees, roughly 3% plus a small fixed fee | Weaker. Checking a license needs a network request or an account; skip for now |

So the web app stays free and the store apps sell Plus. Apple and Google require their own billing for digital extras sold inside the app, so plan for that rather than a website checkout. The rules on linking out to web payments are changing by country: check current rules before deciding.

**Before turning paid on:** price and one time vs subscription decision; Terms of Use with purchase and refund terms (and auto renew disclosures if subscription); updated privacy policy, Data safety form and App Privacy label if any purchase data is processed; Restore Purchases button (Apple requires it); tax and banking set up in both consoles; flip `PAID_TIER_ENABLED` in `plan.ts` and gate only the new extras.

**Pricing:** not set. Keep it out of public copy until you decide.

## Running costs
Hosting 0 (GitHub Pages). No servers, no paid APIs, no analytics subscriptions. Only recurring cost if you go native: Apple 99 USD per year. Google 25 USD one time.
