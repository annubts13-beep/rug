-- =====================================================================
-- Rug showroom demo: database schema (Supabase / PostgreSQL)
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to re-run: every statement is idempotent.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Admin users ----------
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

-- ---------- Settings (single row, JSON document) ----------
create table if not exists app_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into app_settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ---------- Visitor analytics (privacy friendly: no IP, no fingerprinting) ----------
create table if not exists visitors (
  visitor_id text primary key,               -- random first-party id stored in the browser
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  sessions int not null default 1,
  page_views int not null default 0,
  first_source text,
  device text,
  lead_id uuid,
  is_demo boolean not null default false
);

create table if not exists page_views (
  id bigint generated always as identity primary key,
  visitor_id text not null,
  session_id text not null,
  path text not null,
  title text,
  referrer text,
  source text not null default 'direct',    -- google | direct | social | referral | email | other
  device text not null default 'desktop',   -- desktop | mobile | tablet
  browser text,
  country text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  is_new_session boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on page_views (created_at desc);
create index if not exists page_views_visitor_idx on page_views (visitor_id);

create table if not exists events (
  id bigint generated always as identity primary key,
  visitor_id text,
  name text not null,                        -- e.g. rug_finder_search, booking_started
  path text,
  props jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists events_created_idx on events (created_at desc);

-- ---------- Leads ----------
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  message text,
  source text not null default 'contact_form', -- contact_form | booking | rug_finder | import
  status text not null default 'new'
    check (status in ('new','contacted','interested','converted','not_interested')),
  notes text,
  follow_up_date date,
  consent boolean not null default false,      -- explicit opt-in to receive emails
  room text,
  rug_size text,
  color text,
  visitor_id text,
  last_contacted_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_email_idx on leads (lower(email));

-- ---------- Appointments ----------
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  room text,
  rug_size text,
  color text,
  requirements text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  customer_timezone text not null default 'America/New_York',
  status text not null default 'scheduled'
    check (status in ('scheduled','completed','cancelled')),
  meeting_provider text not null default 'jitsi',
  meeting_room text not null,
  meeting_url text not null,
  manage_token text not null unique default encode(gen_random_bytes(18), 'hex'),
  reschedule_count int not null default 0,
  cancelled_at timestamptz,
  cancel_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists appointments_start_idx on appointments (start_at);
-- Double-booking guard: only one *scheduled* appointment may start at a given instant.
create unique index if not exists appointments_one_per_slot
  on appointments (start_at) where status = 'scheduled';

-- ---------- Reminders (one row per appointment x offset x recipient) ----------
create table if not exists reminders (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references appointments(id) on delete cascade,
  offset_minutes int not null,                 -- 10 or 5
  recipient text not null check (recipient in ('customer','admin')),
  send_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending','sending','sent','failed','cancelled','skipped')),
  attempts int not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Duplicate guard: a given reminder can exist only once per appointment.
  unique (appointment_id, offset_minutes, recipient)
);
create index if not exists reminders_due_idx on reminders (send_at) where status = 'pending';

-- ---------- Email log ----------
create table if not exists email_log (
  id bigint generated always as identity primary key,
  kind text not null,                -- booking_customer | booking_admin | reminder | follow_up | cancel | reschedule | test
  to_email text not null,            -- where it was actually sent
  intended_to text,                  -- original recipient when redirected in demo mode
  subject text not null,
  status text not null,              -- sent | failed | skipped
  provider text,
  provider_id text,
  error text,
  appointment_id uuid,
  lead_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists email_log_created_idx on email_log (created_at desc);

-- ---------- Row Level Security ----------
-- All access goes through the server with the secret key. With RLS on and no
-- policies, the public (publishable/anon) key cannot read or write anything.
alter table admin_users enable row level security;
alter table app_settings enable row level security;
alter table visitors enable row level security;
alter table page_views enable row level security;
alter table events enable row level security;
alter table leads enable row level security;
alter table appointments enable row level security;
alter table reminders enable row level security;
alter table email_log enable row level security;

-- ---------- Atomic visitor upsert used by the tracker ----------
create or replace function track_visitor(
  p_visitor_id text, p_source text, p_device text, p_new_session boolean, p_is_demo boolean, p_at timestamptz default now()
) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into visitors (visitor_id, first_seen, last_seen, sessions, page_views, first_source, device, is_demo)
  values (p_visitor_id, p_at, p_at, 1, 1, p_source, p_device, p_is_demo)
  on conflict (visitor_id) do update
    set last_seen = greatest(visitors.last_seen, excluded.last_seen),
        page_views = visitors.page_views + 1,
        sessions = visitors.sessions + case when p_new_session then 1 else 0 end,
        device = excluded.device;
end $$;
revoke all on function track_visitor(text, text, text, boolean, boolean, timestamptz) from public, anon, authenticated;
