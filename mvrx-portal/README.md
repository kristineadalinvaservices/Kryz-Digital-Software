# MVRX Labs Operations Portal

Private daily workspace for the MVRX Labs team: Home (what needs attention), Sales CRM, Clients and onboarding, Content Calendar, Invoices and HR.

Stack: Next.js 16 (App Router, server actions), TypeScript, Tailwind CSS 4, Supabase (Auth, Postgres with row level security, private Storage), three.js for the Home sculpture.

All sample records are fictional.

## Setup (local)

Requirements: Node 22, Docker (for the local Supabase stack).

```bash
cd mvrx-portal
npm install
npx supabase start          # starts Postgres, Auth, Storage and the API locally
npx supabase db reset       # applies supabase/migrations and loads supabase/seed.sql
cp .env.example .env.local  # then paste the values printed by `npx supabase status`
npm run dev                 # http://localhost:3000
```

`.env.local` values from `npx supabase status`: `API_URL` goes in `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` in `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SERVICE_ROLE_KEY` in `SUPABASE_SERVICE_ROLE_KEY`.

### Demo accounts (local seed only, password `mvrx-demo-2026`)

| Email | Role | Sees |
|---|---|---|
| ava.admin@mvrx-demo.test | Admin | Everything, plus Settings (roles, Apollo) |
| sam.sales@mvrx-demo.test | Sales | CRM, clients, onboarding, Apollo import |
| dee.content@mvrx-demo.test | Delivery and content | Clients, onboarding, content calendar |
| finn.finance@mvrx-demo.test | Finance | Invoices and private invoice files |
| hana.hr@mvrx-demo.test | HR | HR, including feedback, compensation and contracts |
| pat.pending@mvrx-demo.test | none | "Waiting for access" page only |

## Production (hosted Supabase)

1. Create a Supabase project. Link it and push the schema with `npx supabase link --project-ref <ref>` and `npx supabase db push`. Do **not** run `seed.sql` in production.
2. In Supabase Auth, turn off public sign-ups. Admins invite people from Settings, then assign roles. Configure SMTP so invites are delivered.
3. Create the first admin: invite yourself (Supabase dashboard, Authentication, Invite user), sign in, then run once in the SQL editor:
   `update public.profiles set roles = '{admin}' where email = 'you@yourdomain';`
4. Host the app on any Next.js host (for example Vercel). Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only) and `SITE_URL` (the public address, used for questionnaire links). Leave `APOLLO_API_BASE_URL` empty.

Nothing has been deployed. Deploying needs the owner's approval.

## Roles and security

- Every internal page requires sign-in (`src/proxy.ts` and `requireStaff`). The questionnaire at `/q/<token>` is the only public page.
- Permissions are checked twice: in server actions (`src/lib/domain/permissions.ts`) and in the database with row level security (`supabase/migrations`). Hiding a button is never the only guard.
- Restricted data lives in separate tables: invoices (finance), `candidate_feedback` and `team_member_private` (HR: compensation, contracts). Storage buckets `invoices` and `hr-private` are private. Files open through 60 second signed links.
- Questionnaire links are random 48 character tokens. Each one works once, can be revoked, and can only reach two database functions: read the client name, and submit answers.
- The Apollo key sits in a table that has no access policies at all. Only the server can read it, using the service role key.

## Apollo (optional)

1. In Apollo, open Settings, Integrations, API and create an API key. It needs access to the "Search for Contacts" endpoint.
2. In the portal, sign in as an admin, open **Settings**, paste the key, tick **Enable Apollo import for Sales** and save. The portal tests the key before saving it. Only the last 4 characters are shown again.
3. Sales then see **Import from Apollo** in the CRM. It lists contacts already saved in the Apollo workspace (`POST /api/v1/contacts/search`, which uses no Apollo credits). Tick contacts and import.
4. Matching: by Apollo ID first, then by work email. On a match only empty contact fields are filled in. Notes, owner, stage and follow-up dates are never overwritten. New contacts become leads with source Apollo, stage New.
5. Outreach sequences stay in Apollo for this version. **Disconnect Apollo** deletes the key. Manual entry and CSV import work either way.

## Tests

```bash
npm run check      # typecheck, unit tests, production build
npm run build && npm run test:e2e   # resets the local DB, runs the real app in Chromium
```

See `VERIFICATION.md` for what the last run covered.

## Brand

No official MVRX Labs logo, colours or fonts were supplied. The portal uses an editable text wordmark (`src/brand/brand.ts`) with near-black `#0a0b0e`, off-white `#f2f0ea` and electric blue `#2f66f5` (tokens in `src/app/globals.css`). Fonts are Space Grotesk (headings) and Inter (body), bundled locally. To use official assets, put the files in `public/brand/`, set `logoSrc`, and update the tokens.
