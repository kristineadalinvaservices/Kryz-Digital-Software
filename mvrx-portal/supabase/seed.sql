-- Fictional sample data for local development and tests only.
-- Every person, company, email and amount below is made up.
-- Demo password for every account: mvrx-demo-2026  (local development only)

do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('00000000-0000-4000-a000-000000000001'::uuid, 'ava.admin@mvrx-demo.test',   'Ava Admin',      array['admin']),
      ('00000000-0000-4000-a000-000000000002'::uuid, 'sam.sales@mvrx-demo.test',   'Sam Sales',      array['sales']),
      ('00000000-0000-4000-a000-000000000003'::uuid, 'dee.content@mvrx-demo.test', 'Dee Content',    array['delivery']),
      ('00000000-0000-4000-a000-000000000004'::uuid, 'finn.finance@mvrx-demo.test','Finn Finance',   array['finance']),
      ('00000000-0000-4000-a000-000000000005'::uuid, 'hana.hr@mvrx-demo.test',     'Hana HR',        array['hr']),
      ('00000000-0000-4000-a000-000000000006'::uuid, 'pat.pending@mvrx-demo.test', 'Pat Pending',    array[]::text[])
    ) as t(id, email, full_name, roles)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('mvrx-demo-2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(),
      '', '', '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
      'email', now(), now(), now());
    update public.profiles set roles = u.roles, full_name = u.full_name where id = u.id;
  end loop;
end $$;

-- Clients
insert into public.clients (id, name, website, owner_id, services, agreed_scope, shared_links, onboarding_status, requires_approval, contract_start, renewal_date, notice_date) values
  ('10000000-0000-4000-a000-000000000001', 'Northwind Botanicals', 'https://northwind-botanicals.example', '00000000-0000-4000-a000-000000000003',
    array['Social media management','Paid social'], 'Three Instagram posts and one LinkedIn article per week, monthly report.',
    '[{"label":"Shared drive","url":"https://drive.example/northwind"},{"label":"Brand kit","url":"https://brand.example/northwind"}]',
    'complete', true, current_date - 200, current_date + 25, current_date + 10),
  ('10000000-0000-4000-a000-000000000002', 'Harbour & Pine Studio', 'https://harbourpine.example', '00000000-0000-4000-a000-000000000002',
    array['Content strategy'], 'Quarterly content strategy and two blog posts per month.', '[]', 'submitted', false,
    current_date - 90, current_date + 120, current_date + 60),
  ('10000000-0000-4000-a000-000000000003', 'Lumen Fitness Co', 'https://lumenfit.example', '00000000-0000-4000-a000-000000000003',
    array['Short form video','Social media management'], 'Twelve short videos per month for TikTok and Instagram.', '[]', 'link_sent', true,
    current_date - 30, null, null);

insert into public.client_contacts (client_id, name, email, job_title, is_primary, is_approval_contact) values
  ('10000000-0000-4000-a000-000000000001', 'Iris Fernhill', 'iris@northwind-botanicals.example', 'Marketing Lead', true, true),
  ('10000000-0000-4000-a000-000000000002', 'Marco Delacroix', 'marco@harbourpine.example', 'Founder', true, true),
  ('10000000-0000-4000-a000-000000000003', 'Priya Ramaswamy', 'priya@lumenfit.example', 'Head of Growth', true, false);

insert into public.onboarding_links (client_id, token, created_by) values
  ('10000000-0000-4000-a000-000000000002', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '00000000-0000-4000-a000-000000000002'),
  ('10000000-0000-4000-a000-000000000003', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '00000000-0000-4000-a000-000000000003');

insert into public.questionnaire_responses (client_id, link_id, answers, submitted_at)
select '10000000-0000-4000-a000-000000000002', l.id, jsonb_build_object(
  'goals', 'Grow newsletter sign ups and position the studio as a design leader.',
  'audience', 'Independent hotel owners in the UK and Portugal.',
  'brand_guidelines', 'https://harbourpine.example/brand',
  'asset_links', 'https://drive.example/harbourpine-assets',
  'approval_contacts', 'Marco Delacroix, marco@harbourpine.example',
  'communication', 'Email for approvals, a short call every second Monday.',
  'tool_access', 'Canva team, Google Analytics, Mailchimp',
  'submitted_by_name', 'Marco Delacroix',
  'submitted_by_email', 'marco@harbourpine.example'), now() - interval '1 day'
from public.onboarding_links l where l.token = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

-- Leads
insert into public.leads (company_name, contact_name, job_title, work_email, source, service_interest, owner_id, stage, notes, next_follow_up) values
  ('Copperleaf Coffee Roasters', 'Tomas Brandt', 'Owner', 'tomas@copperleaf.example', 'Referral', 'Social media management',
    '00000000-0000-4000-a000-000000000002', 'Contacted', 'Introduced by Iris at Northwind.', current_date - 2),
  ('Quillstone Legal', 'Amara Okafor', 'Partner', 'amara@quillstone.example', 'LinkedIn', 'Content strategy',
    '00000000-0000-4000-a000-000000000002', 'Call Booked', null, current_date + 3),
  ('Brightwater Dental', 'Leo Marsh', 'Practice Manager', 'leo@brightwater.example', 'Inbound', 'Paid social',
    '00000000-0000-4000-a000-000000000001', 'Proposal Sent', 'Waiting on budget sign off.', current_date - 5),
  ('Saltmarsh Outdoor', null, null, null, 'Apollo', 'Short form video', null, 'New', null, null),
  ('Velvet Fern Florals', 'Rosa Lindqvist', 'Founder', 'rosa@velvetfern.example', 'Referral', 'Social media management',
    '00000000-0000-4000-a000-000000000002', 'Lost', 'Chose an in house hire.', null);

-- Content
insert into public.posts (client_id, title, platform, planned_date, status, owner_id, caption, approval_deadline) values
  ('10000000-0000-4000-a000-000000000001', 'Winter herb guide carousel', 'Instagram', current_date + 2, 'Needs Approval',
    '00000000-0000-4000-a000-000000000003', 'Five herbs that love a cold windowsill.', current_date + 1),
  ('10000000-0000-4000-a000-000000000001', 'Founder story article', 'LinkedIn', current_date + 9, 'Draft',
    '00000000-0000-4000-a000-000000000003', null, current_date + 6),
  ('10000000-0000-4000-a000-000000000003', 'January challenge teaser', 'TikTok', current_date + 5, 'Idea', null, null, null),
  ('10000000-0000-4000-a000-000000000002', 'Lobby redesign case study', 'Blog', current_date - 3, 'Published',
    '00000000-0000-4000-a000-000000000003', null, null);
update public.posts set published_url = 'https://harbourpine.example/blog/lobby', published_at = now() - interval '3 days'
  where title = 'Lobby redesign case study';

-- Team
insert into public.team_members (id, profile_id, full_name, role_title, department, employment_type, email, location, timezone, start_date, status) values
  ('20000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000001', 'Ava Admin', 'Operations Director', 'Leadership', 'Employee', 'ava.admin@mvrx-demo.test', 'London', 'Europe/London', current_date - 700, 'Active'),
  ('20000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000003', 'Dee Content', 'Content Lead', 'Delivery', 'Employee', 'dee.content@mvrx-demo.test', 'Manchester', 'Europe/London', current_date - 300, 'Active'),
  ('20000000-0000-4000-a000-000000000003', null, 'Ravi Kumar', 'Video Editor', 'Delivery', 'Contractor', 'ravi.editor@mvrx-demo.test', 'Pune', 'Asia/Kolkata', current_date - 120, 'Active'),
  ('20000000-0000-4000-a000-000000000004', null, 'Jo Winters', 'Social Media Executive', 'Delivery', 'Employee', 'jo.winters@mvrx-demo.test', 'Leeds', 'Europe/London', current_date + 7, 'Onboarding');

insert into public.team_member_private (team_member_id, compensation, contract_url) values
  ('20000000-0000-4000-a000-000000000003', 'INR 1,800 per hour', 'https://docs.example/contracts/ravi'),
  ('20000000-0000-4000-a000-000000000004', 'GBP 29,000 per year', 'https://docs.example/contracts/jo');

insert into public.checklist_templates (name, kind, items) values
  ('Standard team onboarding', 'Onboarding', '[
    {"title":"Contract signed","category":"Agreement"},
    {"title":"NDA signed","category":"Agreement"},
    {"title":"Google Workspace account created","category":"Account access"},
    {"title":"Slack invite sent","category":"Account access"},
    {"title":"Canva and Meta Business Suite access granted","category":"Account access"},
    {"title":"Laptop delivered","category":"Equipment"},
    {"title":"Intro call with client owners","category":"Handover"}]'),
  ('Standard team offboarding', 'Offboarding', '[
    {"title":"Handover document completed","category":"Handover"},
    {"title":"Client accounts reassigned","category":"Handover"},
    {"title":"Google Workspace suspended","category":"Account access"},
    {"title":"Slack deactivated","category":"Account access"},
    {"title":"Tool and client logins revoked","category":"Account access"},
    {"title":"Equipment returned","category":"Equipment"},
    {"title":"Final invoice or payroll confirmed","category":"Agreement"}]');

insert into public.checklists (id, team_member_id, kind, title, due_date) values
  ('30000000-0000-4000-a000-000000000001', '20000000-0000-4000-a000-000000000004', 'Onboarding', 'Onboarding: Jo Winters', current_date + 7);
insert into public.checklist_items (checklist_id, title, category, position, done)
select '30000000-0000-4000-a000-000000000001', e ->> 'title', e ->> 'category', (o - 1)::int, o <= 2
from public.checklist_templates t, jsonb_array_elements(t.items) with ordinality as x(e, o)
where t.name = 'Standard team onboarding';

insert into public.job_roles (id, title, department, status, description) values
  ('40000000-0000-4000-a000-000000000001', 'Motion Designer', 'Delivery', 'Open', 'Freelance motion designer for short form video.');
insert into public.candidates (id, role_id, full_name, email, portfolio_url, stage, next_step, next_step_date, source, owner_id) values
  ('50000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000001', 'Mika Sato', 'mika.sato@candidate.example', 'https://portfolio.example/mika', 'Trial Task', 'Review trial edit', current_date + 2, 'Referral', '00000000-0000-4000-a000-000000000005'),
  ('50000000-0000-4000-a000-000000000002', '40000000-0000-4000-a000-000000000001', 'Ellis Grant', 'ellis.grant@candidate.example', 'https://portfolio.example/ellis', 'Screening', 'Book screening call', current_date + 4, 'LinkedIn', '00000000-0000-4000-a000-000000000005');
insert into public.candidate_feedback (candidate_id, author_id, body) values
  ('50000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000005', 'Strong pacing and typography. Asked for day rate expectations: GBP 320.');

insert into public.leave_requests (team_member_id, kind, start_date, end_date, status, note) values
  ('20000000-0000-4000-a000-000000000002', 'Annual leave', current_date + 14, current_date + 18, 'Approved', null),
  ('20000000-0000-4000-a000-000000000003', 'Unavailable', current_date + 3, current_date + 3, 'Pending', 'Festival day');

insert into public.hr_documents (title, category, url, restricted) values
  ('Team handbook', 'Handbook', 'https://docs.example/mvrx-handbook', false),
  ('Remote working policy', 'Policy', 'https://docs.example/remote-policy', false),
  ('Contractor agreement template', 'Agreement', 'https://docs.example/contractor-template', true);

-- Invoices
insert into public.invoices (kind, client_id, team_member_id, invoice_number, period_start, period_end, amount, currency, hours, rate, due_date, status) values
  ('client', '10000000-0000-4000-a000-000000000001', null, 'MVRX-1041', date_trunc('month', current_date - 30)::date, (date_trunc('month', current_date) - interval '1 day')::date, 2400.00, 'GBP', null, null, current_date - 4, 'Approved'),
  ('client', '10000000-0000-4000-a000-000000000002', null, 'MVRX-1042', date_trunc('month', current_date)::date, current_date + 20, 1850.00, 'USD', null, null, current_date + 5, 'Pending'),
  ('client', '10000000-0000-4000-a000-000000000001', null, 'MVRX-1035', current_date - 75, current_date - 45, 2400.00, 'GBP', null, null, current_date - 35, 'Paid'),
  ('contractor', null, '20000000-0000-4000-a000-000000000003', 'RK-0012', date_trunc('month', current_date - 30)::date, (date_trunc('month', current_date) - interval '1 day')::date, 72000.00, 'INR', 40, 1800, current_date + 2, 'Pending');
update public.invoices set paid_at = now() - interval '30 days' where status = 'Paid';
