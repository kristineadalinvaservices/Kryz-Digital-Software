# Verification report

Run: 3 December 2026, local Supabase stack (Docker) and a production build (`next build && next start`), driven by Chromium through Playwright (`tests/e2e/run.mjs`). Result: **24 of 24 checks passed**. Unit tests: 19 of 19 passed.

## Workflows verified in the real app
1. Add a lead with only the company name.
2. Edit the lead, move it to Won. Values survive a page refresh.
3. Convert to Client: company, contact and agreed scope carried over, deal stays linked.
4. Repeated conversion is safe: calling it twice returns the same client, with no duplicate client or contact.
5. Copy Questionnaire Link: the link is copied to the clipboard and stays the same after a refresh.
6. Questionnaire submitted while signed out on a phone-sized screen, confirmation shown. A second visit says the answers are already in. The link opens nothing else.
7. Answers reviewed internally, onboarding marked complete, still complete after refresh.
8. Post scheduled, flagged "Approval at risk", moved to Needs Approval, opened from Home's Needs attention list, Slack approval recorded, marked Published with its live URL. All of it persists after refresh, and the post appears on the client page.
9. Overdue invoice marked paid; persists after refresh; GBP, USD and INR totals shown separately.
10. Invoice recorded with a PDF upload: finance can open it through a signed link; a delivery user cannot, and cannot list the storage bucket.
11. HR checklist item completed; still ticked after refresh.
12. CSV import: new leads added, an existing lead (same work email) left unchanged.

## Permissions verified
- Signed-out visitors are sent to sign in from every internal page and file link.
- A delivery user is redirected away from CRM, leads, invoices and Settings. Their Home shows no invoices or leads. Candidate feedback and compensation are hidden from them.
- Checked directly against the database API, bypassing the UI: restricted tables return nothing to the wrong roles, a delivery user cannot create invoices, a sales user cannot make themselves admin, and anonymous users read no clients.
- A user with no role sees only the "waiting for access" page.
- A revoked questionnaire link shows "not found" and can no longer submit.

## Apollo
**Not tested with a real, configured Apollo account.** No Apollo credentials were available. The import flow was tested end to end against a local mock of Apollo's Search for Contacts endpoint (`tests/e2e/mock-apollo.mjs`), covering:
- a wrong key is rejected and not saved
- the saved key never appears in the page and is unreadable by other users
- preview, then import of selected contacts, with matching by Apollo ID and work email
- notes, owner, stage and existing fields preserved; importing again changes nothing
- disconnecting removes the import while manual entry and CSV import stay available

The request format follows Apollo's published API (`POST https://api.apollo.io/api/v1/contacts/search` with an `x-api-key` header). Before relying on it, run one import with a real key.

## Experience checks
- Home shows the dashboard first, then loads the 3D sculpture on desktop.
- The static artwork is used with reduced motion, on mobile, and when rendering is too slow. This container renders WebGL in software, so the slow-rendering fallback triggered here as designed.
- Mobile menu and the content list view work by touch.
- Keyboard: the skip link comes first; form dialogs open with Enter and close with Escape.

## Not verified
Hosted Supabase, invite emails (needs SMTP) and a real deployment. Nothing was deployed.
