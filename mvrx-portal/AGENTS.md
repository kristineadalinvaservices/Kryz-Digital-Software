# Agent instructions: MVRX Operations Portal (this folder only)

This folder is a separate web app, not the Kryz Quick Reply extension. The extension rules in the repo root (no network requests, extension permissions) do not apply here. These do:

- The owner is not a programmer: explain decisions in plain language.
- Never weaken row level security. Every new table gets RLS plus policies in a new migration in `supabase/migrations`. Check permissions in server actions too (`requireCapability`).
- The service role key is used only in `src/lib/supabase/admin.ts` for the Apollo credential store. Never import it into client code.
- The questionnaire (`/q/[token]`) must only show the questionnaire and its confirmation.
- Sample data stays fictional. Never invent client data or send messages for the user.
- Do not deploy or publish without explicit owner approval.
- Before calling work done: `npm run check`, then `npm run build && npm run test:e2e` (needs `npx supabase start`). Update VERIFICATION.md.
