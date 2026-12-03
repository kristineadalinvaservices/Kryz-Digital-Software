-- MVRX Labs Operations Portal: initial schema, role helpers and row level security.
-- Every table has RLS enabled. Access is decided by roles on public.profiles.
-- Roles: admin (everything), sales, delivery (accounts and content), finance, hr.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Profiles and role helpers
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  roles text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint profiles_roles_valid check (roles <@ array['admin','sales','delivery','finance','hr']::text[])
);

create or replace function public.has_role(r text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and ('admin' = any (p.roles) or r = any (p.roles))
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active and cardinality(p.roles) > 0
  );
$$;

revoke all on function public.has_role(text) from public, anon;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_staff() to authenticated;

-- New sign-ins get a profile with no roles: they see nothing until an admin assigns roles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "staff read profiles" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_staff()));
create policy "admin manages profiles" on public.profiles
  for update to authenticated using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));

-- Shared updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  website text,
  owner_id uuid references public.profiles (id) on delete set null,
  status text not null default 'active' check (status in ('active','paused','ended')),
  services text[] not null default '{}',
  agreed_scope text,
  shared_links jsonb not null default '[]'::jsonb check (jsonb_typeof(shared_links) = 'array'),
  onboarding_status text not null default 'not_started'
    check (onboarding_status in ('not_started','link_sent','submitted','complete')),
  onboarding_completed_at timestamptz,
  requires_approval boolean not null default true,
  contract_start date,
  renewal_date date,
  notice_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger clients_touch before update on public.clients for each row execute function public.touch_updated_at();

create table public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  email text,
  phone text,
  job_title text,
  is_primary boolean not null default false,
  is_approval_contact boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.client_contacts (client_id);

alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
create policy "staff read clients" on public.clients for select to authenticated using ((select public.is_staff()));
create policy "sales or delivery write clients" on public.clients for insert to authenticated
  with check ((select public.has_role('sales')) or (select public.has_role('delivery')));
create policy "sales or delivery update clients" on public.clients for update to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')));
create policy "admin delete clients" on public.clients for delete to authenticated using ((select public.has_role('admin')));

create policy "staff read contacts" on public.client_contacts for select to authenticated using ((select public.is_staff()));
create policy "sales or delivery write contacts" on public.client_contacts for all to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')))
  with check ((select public.has_role('sales')) or (select public.has_role('delivery')));

-- ---------------------------------------------------------------------------
-- Sales CRM
-- ---------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(company_name) between 1 and 200),
  contact_name text,
  job_title text,
  work_email text,
  phone text,
  linkedin_url text,
  website text,
  source text not null default 'Other'
    check (source in ('Apollo','LinkedIn','Referral','Inbound','CSV import','Other')),
  service_interest text,
  owner_id uuid references public.profiles (id) on delete set null,
  stage text not null default 'New'
    check (stage in ('New','Contacted','Call Booked','Proposal Sent','Won','Lost')),
  notes text,
  next_follow_up date,
  agreed_scope text,
  apollo_id text unique,
  client_id uuid references public.clients (id) on delete set null,
  converted_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index leads_work_email_unique on public.leads (lower(work_email)) where work_email is not null;
create index on public.leads (stage);
create index on public.leads (owner_id);
create index on public.leads (next_follow_up);
create trigger leads_touch before update on public.leads for each row execute function public.touch_updated_at();

alter table public.leads enable row level security;
create policy "sales read leads" on public.leads for select to authenticated using ((select public.has_role('sales')));
create policy "sales write leads" on public.leads for insert to authenticated with check ((select public.has_role('sales')));
create policy "sales update leads" on public.leads for update to authenticated using ((select public.has_role('sales')));
create policy "admin delete leads" on public.leads for delete to authenticated using ((select public.has_role('admin')));

-- Convert a Won lead into a client account. Safe to call repeatedly: once a lead
-- is linked it returns the existing client. Runs as the caller, so RLS applies.
create or replace function public.convert_lead_to_client(
  p_lead_id uuid,
  p_existing_client_id uuid default null,
  p_scope text default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead public.leads;
  v_client_id uuid;
begin
  if not public.has_role('sales') then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then raise exception 'lead not found' using errcode = 'P0002'; end if;
  if v_lead.stage <> 'Won' then raise exception 'only Won deals can be converted' using errcode = '22023'; end if;
  if v_lead.client_id is not null then return v_lead.client_id; end if;

  if p_existing_client_id is not null then
    select id into v_client_id from public.clients where id = p_existing_client_id;
    if not found then raise exception 'client not found' using errcode = 'P0002'; end if;
    update public.clients
      set agreed_scope = coalesce(nullif(trim(p_scope), ''), agreed_scope, v_lead.agreed_scope)
      where id = v_client_id;
  else
    insert into public.clients (name, website, owner_id, agreed_scope, services, onboarding_status)
    values (
      v_lead.company_name, v_lead.website, coalesce(v_lead.owner_id, auth.uid()),
      coalesce(nullif(trim(p_scope), ''), v_lead.agreed_scope),
      case when v_lead.service_interest is null then '{}' else array[v_lead.service_interest] end,
      'not_started'
    ) returning id into v_client_id;
  end if;

  if v_lead.contact_name is not null and not exists (
    select 1 from public.client_contacts c
    where c.client_id = v_client_id
      and (lower(c.email) = lower(v_lead.work_email) or (c.email is null and c.name = v_lead.contact_name))
  ) then
    insert into public.client_contacts (client_id, name, email, phone, job_title, is_primary)
    values (v_client_id, v_lead.contact_name, v_lead.work_email, v_lead.phone, v_lead.job_title,
            not exists (select 1 from public.client_contacts where client_id = v_client_id));
  end if;

  update public.leads
    set client_id = v_client_id, converted_at = now(),
        agreed_scope = coalesce(nullif(trim(p_scope), ''), agreed_scope)
    where id = p_lead_id;
  return v_client_id;
end;
$$;
revoke all on function public.convert_lead_to_client(uuid, uuid, text) from public, anon;
grant execute on function public.convert_lead_to_client(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Onboarding questionnaire (public, token based)
-- ---------------------------------------------------------------------------
create table public.onboarding_links (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index onboarding_links_one_active on public.onboarding_links (client_id) where revoked_at is null;

create table public.questionnaire_responses (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  link_id uuid references public.onboarding_links (id) on delete set null,
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 60000),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz
);
create index on public.questionnaire_responses (client_id);

alter table public.onboarding_links enable row level security;
alter table public.questionnaire_responses enable row level security;
create policy "account staff read links" on public.onboarding_links for select to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')));
create policy "account staff write links" on public.onboarding_links for all to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')))
  with check ((select public.has_role('sales')) or (select public.has_role('delivery')));
create policy "account staff read responses" on public.questionnaire_responses for select to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')));
create policy "account staff review responses" on public.questionnaire_responses for update to authenticated
  using ((select public.has_role('sales')) or (select public.has_role('delivery')));

-- Public read: only the client's display name and whether this link was already used.
create or replace function public.questionnaire_lookup(p_token text)
returns table (client_name text, already_submitted boolean)
language sql stable security definer set search_path = ''
as $$
  select c.name,
         exists (select 1 from public.questionnaire_responses r where r.link_id = l.id)
  from public.onboarding_links l
  join public.clients c on c.id = l.client_id
  where l.token = p_token and l.revoked_at is null and char_length(p_token) = 48;
$$;

-- Public write: one submission per link, answers saved to the link's client.
create or replace function public.questionnaire_submit(p_token text, p_answers jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_link public.onboarding_links;
  v_key text;
begin
  if char_length(coalesce(p_token, '')) <> 48 then return false; end if;
  select * into v_link from public.onboarding_links where token = p_token and revoked_at is null for update;
  if not found then return false; end if;
  if exists (select 1 from public.questionnaire_responses where link_id = v_link.id) then return false; end if;
  if jsonb_typeof(p_answers) <> 'object' or pg_column_size(p_answers) >= 60000 then
    raise exception 'invalid answers' using errcode = '22023';
  end if;
  for v_key in select jsonb_object_keys(p_answers) loop
    if v_key not in ('goals','audience','brand_guidelines','asset_links','approval_contacts',
                     'communication','tool_access','submitted_by_name','submitted_by_email','anything_else') then
      raise exception 'invalid answers' using errcode = '22023';
    end if;
    if jsonb_typeof(p_answers -> v_key) <> 'string' then
      raise exception 'invalid answers' using errcode = '22023';
    end if;
  end loop;

  insert into public.questionnaire_responses (client_id, link_id, answers)
  values (v_link.client_id, v_link.id, p_answers);
  update public.clients set onboarding_status = 'submitted'
    where id = v_link.client_id and onboarding_status <> 'complete';
  return true;
end;
$$;

revoke all on function public.questionnaire_lookup(text) from public;
revoke all on function public.questionnaire_submit(text, jsonb) from public;
grant execute on function public.questionnaire_lookup(text) to anon, authenticated;
grant execute on function public.questionnaire_submit(text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Content calendar
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  platform text not null check (platform in ('Instagram','LinkedIn','TikTok','Facebook','X','YouTube','Blog','Newsletter','Other')),
  planned_date date not null,
  status text not null default 'Idea' check (status in ('Idea','Draft','Needs Approval','Approved','Published')),
  owner_id uuid references public.profiles (id) on delete set null,
  caption text,
  draft_link text,
  asset_link text,
  approval_deadline date,
  approval_channel text check (approval_channel in ('Slack','Email','Other')),
  approval_note text,
  approved_at timestamptz,
  approved_recorded_by uuid references public.profiles (id) on delete set null,
  published_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.posts (client_id);
create index on public.posts (planned_date);
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;
create policy "staff read posts" on public.posts for select to authenticated using ((select public.is_staff()));
create policy "delivery write posts" on public.posts for insert to authenticated with check ((select public.has_role('delivery')));
create policy "delivery update posts" on public.posts for update to authenticated using ((select public.has_role('delivery')));
create policy "delivery delete posts" on public.posts for delete to authenticated using ((select public.has_role('delivery')));

-- ---------------------------------------------------------------------------
-- HR
-- ---------------------------------------------------------------------------
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 200),
  role_title text,
  department text,
  employment_type text not null default 'Employee' check (employment_type in ('Employee','Contractor','Freelancer','Intern')),
  email text,
  location text,
  timezone text,
  start_date date,
  end_date date,
  status text not null default 'Active' check (status in ('Onboarding','Active','Offboarding','Left')),
  created_at timestamptz not null default now()
);
-- Compensation, contract and private notes: HR only.
create table public.team_member_private (
  team_member_id uuid primary key references public.team_members (id) on delete cascade,
  compensation text,
  contract_url text,
  contract_file_path text,
  private_notes text,
  updated_at timestamptz not null default now()
);

create table public.job_roles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  department text,
  status text not null default 'Open' check (status in ('Open','Paused','Closed')),
  description text,
  created_at timestamptz not null default now()
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  role_id uuid references public.job_roles (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text,
  portfolio_url text,
  stage text not null default 'Applied' check (stage in ('Applied','Screening','Interview','Trial Task','Offer','Hired','Rejected')),
  next_step text,
  next_step_date date,
  source text,
  owner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
-- Candidate feedback and offer details: HR only.
create table public.candidate_feedback (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('Onboarding','Offboarding')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now()
);
create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  team_member_id uuid not null references public.team_members (id) on delete cascade,
  kind text not null check (kind in ('Onboarding','Offboarding')),
  title text not null,
  due_date date,
  created_at timestamptz not null default now()
);
create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references public.checklists (id) on delete cascade,
  title text not null,
  category text not null default 'Other' check (category in ('Agreement','Account access','Handover','Equipment','Other')),
  position int not null default 0,
  done boolean not null default false,
  done_at timestamptz,
  done_by uuid references public.profiles (id) on delete set null
);
create index on public.checklist_items (checklist_id);

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  team_member_id uuid not null references public.team_members (id) on delete cascade,
  kind text not null default 'Annual leave' check (kind in ('Annual leave','Sick leave','Unpaid leave','Public holiday','Unavailable')),
  start_date date not null,
  end_date date not null,
  status text not null default 'Pending' check (status in ('Pending','Approved','Declined')),
  note text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.hr_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  category text not null default 'Policy' check (category in ('Policy','Handbook','Template','Agreement','Other')),
  url text,
  file_path text,
  restricted boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.team_members enable row level security;
alter table public.team_member_private enable row level security;
alter table public.job_roles enable row level security;
alter table public.candidates enable row level security;
alter table public.candidate_feedback enable row level security;
alter table public.checklist_templates enable row level security;
alter table public.checklists enable row level security;
alter table public.checklist_items enable row level security;
alter table public.leave_requests enable row level security;
alter table public.hr_documents enable row level security;

create policy "staff read directory" on public.team_members for select to authenticated using ((select public.is_staff()));
create policy "hr write directory" on public.team_members for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "hr only private" on public.team_member_private for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "staff read roles" on public.job_roles for select to authenticated using ((select public.is_staff()));
create policy "hr write roles" on public.job_roles for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "staff read candidates" on public.candidates for select to authenticated using ((select public.is_staff()));
create policy "hr write candidates" on public.candidates for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "hr only feedback" on public.candidate_feedback for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "staff read templates" on public.checklist_templates for select to authenticated using ((select public.is_staff()));
create policy "hr write templates" on public.checklist_templates for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "hr read checklists" on public.checklists for select to authenticated
  using ((select public.has_role('hr')) or exists (
    select 1 from public.team_members m where m.id = team_member_id and m.profile_id = (select auth.uid())));
create policy "hr write checklists" on public.checklists for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "hr read items" on public.checklist_items for select to authenticated
  using (exists (select 1 from public.checklists c where c.id = checklist_id));
create policy "hr write items" on public.checklist_items for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));
create policy "staff read leave" on public.leave_requests for select to authenticated using ((select public.is_staff()));
create policy "own or hr create leave" on public.leave_requests for insert to authenticated
  with check ((select public.has_role('hr')) or exists (
    select 1 from public.team_members m where m.id = team_member_id and m.profile_id = (select auth.uid())));
create policy "hr update leave" on public.leave_requests for update to authenticated using ((select public.has_role('hr')));
create policy "hr delete leave" on public.leave_requests for delete to authenticated using ((select public.has_role('hr')));
create policy "staff read open documents" on public.hr_documents for select to authenticated
  using ((select public.is_staff()) and (not restricted or (select public.has_role('hr'))));
create policy "hr write documents" on public.hr_documents for all to authenticated
  using ((select public.has_role('hr'))) with check ((select public.has_role('hr')));

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('client','contractor')),
  client_id uuid references public.clients (id) on delete restrict,
  team_member_id uuid references public.team_members (id) on delete restrict,
  invoice_number text not null check (char_length(invoice_number) between 1 and 60),
  period_start date,
  period_end date,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null check (currency in ('GBP','USD','INR')),
  hours numeric(8,2) check (hours >= 0),
  rate numeric(12,2) check (rate >= 0),
  due_date date,
  status text not null default 'Pending' check (status in ('Pending','Approved','Paid')),
  paid_at timestamptz,
  document_url text,
  file_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'client' and client_id is not null and team_member_id is null)
      or (kind = 'contractor' and team_member_id is not null and client_id is null)),
  unique (kind, invoice_number)
);
create index on public.invoices (client_id);
create index on public.invoices (due_date);
create trigger invoices_touch before update on public.invoices for each row execute function public.touch_updated_at();

alter table public.invoices enable row level security;
create policy "finance all invoices" on public.invoices for all to authenticated
  using ((select public.has_role('finance'))) with check ((select public.has_role('finance')));

-- ---------------------------------------------------------------------------
-- Integrations (Apollo). The credential table has RLS on and NO policies:
-- only the server, using the service role key, can read or write it.
-- ---------------------------------------------------------------------------
create table public.integration_secrets (
  provider text primary key check (provider in ('apollo')),
  api_key text not null,
  updated_at timestamptz not null default now()
);
alter table public.integration_secrets enable row level security;
revoke all on public.integration_secrets from anon, authenticated;

-- Non-secret status any signed-in staff member may read (to show or hide Apollo import).
create table public.integration_status (
  provider text primary key check (provider in ('apollo')),
  enabled boolean not null default false,
  key_last4 text,
  connected_by uuid references public.profiles (id) on delete set null,
  last_checked_at timestamptz,
  last_check_ok boolean,
  updated_at timestamptz not null default now()
);
alter table public.integration_status enable row level security;
create policy "staff read integration status" on public.integration_status for select to authenticated using ((select public.is_staff()));
create policy "admin write integration status" on public.integration_status for all to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));
insert into public.integration_status (provider, enabled) values ('apollo', false);

-- ---------------------------------------------------------------------------
-- Private file storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('invoices', 'invoices', false, 20971520, array['application/pdf','image/png','image/jpeg']),
  ('hr-private', 'hr-private', false, 20971520, array['application/pdf','image/png','image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "finance invoice files" on storage.objects for all to authenticated
  using (bucket_id = 'invoices' and (select public.has_role('finance')))
  with check (bucket_id = 'invoices' and (select public.has_role('finance')));
create policy "hr private files" on storage.objects for all to authenticated
  using (bucket_id = 'hr-private' and (select public.has_role('hr')))
  with check (bucket_id = 'hr-private' and (select public.has_role('hr')));
-- Open (non-restricted) HR documents are readable by all staff; everything else in hr-private is HR only.
create policy "staff read open hr documents" on storage.objects for select to authenticated
  using (bucket_id = 'hr-private' and name like 'documents/open/%' and (select public.is_staff()));
