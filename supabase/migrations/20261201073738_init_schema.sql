-- Initial schema for the IG booking platform MVP.
-- See docs/SPEC.md sections 3, 4 and 6.
--
-- Access model:
--   * Providers (auth users) read/write their own rows through RLS.
--   * Customers have no account; anon never touches tables directly and only
--     calls the security definer functions at the bottom of this file.

create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.plan_tier as enum ('free', 'lite', 'standard', 'unlimited');
create type public.payment_mode as enum ('none', 'deposit', 'full');
create type public.booking_status as enum (
  'pending_payment',
  'payment_reported',
  'confirmed',
  'completed',
  'no_show',
  'cancelled'
);
create type public.cancel_reason as enum ('auto', 'customer', 'provider');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.providers (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$')
    check (slug not in ('dashboard', 'login', 'signup', 'logout', 'auth', 'api', 'b', 'admin', 'settings', 'privacy', 'terms')),
  display_name text not null check (char_length(display_name) between 1 and 50),
  plan public.plan_tier not null default 'free',
  payment_deadline_hours integer not null default 24 check (payment_deadline_hours between 1 and 168),
  cancel_deadline_hours integer not null default 24 check (cancel_deadline_hours between 0 and 336),
  buffer_minutes integer not null default 0 check (buffer_minutes between 0 and 240),
  bank_name text check (char_length(bank_name) <= 50),
  bank_account text check (char_length(bank_account) <= 30),
  account_holder text check (char_length(account_holder) <= 50),
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  duration_minutes integer not null check (duration_minutes between 5 and 720),
  price integer not null check (price >= 0),
  payment_mode public.payment_mode not null default 'none',
  deposit_amount integer check (deposit_amount > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint services_deposit_matches_mode check (
    (payment_mode = 'deposit' and deposit_amount is not null and deposit_amount <= price)
    or (payment_mode <> 'deposit' and deposit_amount is null)
  )
);
create index services_provider_id_idx on public.services (provider_id);

-- One opening range per weekday. A weekday without a row is a closed day.
-- weekday follows Postgres extract(dow): 0 = Sunday ... 6 = Saturday.
create table public.business_hours (
  provider_id uuid not null references public.providers (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  primary key (provider_id, weekday),
  check (start_time < end_time)
);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  note text check (char_length(note) <= 100),
  check (starts_at < ends_at)
);
create index time_off_provider_id_idx on public.time_off (provider_id, ends_at);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  -- Snapshot of the service at booking time, so later edits don't rewrite history.
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- ends_at + provider buffer at booking time; the slot is occupied until here.
  blocked_until timestamptz not null,
  customer_name text not null check (char_length(customer_name) between 1 and 50),
  customer_phone text not null check (customer_phone ~ '^09[0-9]{8}$'),
  customer_email text not null check (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status public.booking_status not null,
  cancel_reason public.cancel_reason,
  amount_due integer not null default 0 check (amount_due >= 0),
  transfer_last5 text check (transfer_last5 ~ '^[0-9]{5}$'),
  access_token text not null unique
    default encode(extensions.gen_random_bytes(24), 'hex'),
  payment_due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at and ends_at <= blocked_until),
  check ((status = 'cancelled') = (cancel_reason is not null)),
  -- Database-level double booking guard (SPEC 3.2 / 4): only these statuses hold a slot.
  constraint bookings_no_overlap exclude using gist (
    provider_id with =,
    tstzrange(starts_at, blocked_until, '[)') with &&
  ) where (status in ('pending_payment', 'payment_reported', 'confirmed'))
);
create index bookings_provider_starts_idx on public.bookings (provider_id, starts_at);
create index bookings_provider_created_idx on public.bookings (provider_id, created_at);
create index bookings_pending_due_idx on public.bookings (payment_due_at)
  where status = 'pending_payment';

-- ---------------------------------------------------------------------------
-- Status transition guard (SPEC 4 flowchart)
-- ---------------------------------------------------------------------------

create or replace function public.bookings_guard_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'pending_payment' and new.status in ('payment_reported', 'confirmed', 'cancelled'))
    or (old.status = 'payment_reported' and new.status in ('confirmed', 'cancelled'))
    or (old.status = 'confirmed' and new.status in ('completed', 'no_show', 'cancelled'))
  ) then
    raise exception 'invalid booking status transition: % -> %', old.status, new.status
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger bookings_guard_transition
before update on public.bookings
for each row execute function public.bookings_guard_transition();

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.providers enable row level security;
alter table public.services enable row level security;
alter table public.business_hours enable row level security;
alter table public.time_off enable row level security;
alter table public.bookings enable row level security;

revoke all on public.providers, public.services, public.business_hours,
  public.time_off, public.bookings from anon, authenticated;

-- providers: plan is changed only from the Supabase dashboard (SPEC 2).
grant select on public.providers to authenticated;
grant insert (id, slug, display_name) on public.providers to authenticated;
grant update (slug, display_name, payment_deadline_hours, cancel_deadline_hours,
  buffer_minutes, bank_name, bank_account, account_holder) on public.providers to authenticated;

create policy providers_select_own on public.providers
  for select to authenticated using (id = (select auth.uid()));
create policy providers_insert_own on public.providers
  for insert to authenticated with check (id = (select auth.uid()));
create policy providers_update_own on public.providers
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, update, delete on public.services, public.business_hours, public.time_off
  to authenticated;

create policy services_own on public.services
  for all to authenticated
  using (provider_id = (select auth.uid())) with check (provider_id = (select auth.uid()));
create policy business_hours_own on public.business_hours
  for all to authenticated
  using (provider_id = (select auth.uid())) with check (provider_id = (select auth.uid()));
create policy time_off_own on public.time_off
  for all to authenticated
  using (provider_id = (select auth.uid())) with check (provider_id = (select auth.uid()));

-- bookings: providers read theirs and may only change status / cancel_reason.
-- Customers create and act on bookings through the functions below.
grant select on public.bookings to authenticated;
grant update (status, cancel_reason) on public.bookings to authenticated;

create policy bookings_select_own on public.bookings
  for select to authenticated using (provider_id = (select auth.uid()));
create policy bookings_update_own on public.bookings
  for update to authenticated
  using (provider_id = (select auth.uid())) with check (provider_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.plan_monthly_limit(p_plan public.plan_tier)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan
    when 'free' then 10
    when 'lite' then 30
    when 'standard' then 90
    else null -- unlimited
  end;
$$;

-- Bookings created in the current natural month, Asia/Taipei (SPEC 2).
create or replace function public.provider_month_booking_count(p_provider_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.bookings b
  where b.provider_id = p_provider_id
    and b.created_at >= (date_trunc('month', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei');
$$;

create or replace function public.provider_quota_reached(p_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.provider_month_booking_count(p.id) >= public.plan_monthly_limit(p.plan),
    false
  )
  from public.providers p
  where p.id = p_provider_id;
$$;

-- ---------------------------------------------------------------------------
-- Public (anon) API
-- ---------------------------------------------------------------------------

-- Everything the public booking page needs. Busy ranges carry no personal data.
create or replace function public.get_booking_page(p_slug text, p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_provider public.providers;
  v_until timestamptz := now() + make_interval(days => least(greatest(p_days, 1), 60));
begin
  select * into v_provider from public.providers where slug = lower(p_slug);
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'provider', jsonb_build_object(
      'display_name', v_provider.display_name,
      'slug', v_provider.slug,
      'buffer_minutes', v_provider.buffer_minutes,
      'show_branding', v_provider.plan = 'free',
      'accepting', not public.provider_quota_reached(v_provider.id)
    ),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'name', s.name,
        'duration_minutes', s.duration_minutes,
        'price', s.price,
        'payment_mode', s.payment_mode,
        'deposit_amount', s.deposit_amount
      ) order by s.created_at)
      from public.services s
      where s.provider_id = v_provider.id and s.is_active
    ), '[]'::jsonb),
    'business_hours', coalesce((
      select jsonb_agg(jsonb_build_object(
        'weekday', h.weekday,
        'start_time', to_char(h.start_time, 'HH24:MI'),
        'end_time', to_char(h.end_time, 'HH24:MI')
      ) order by h.weekday)
      from public.business_hours h
      where h.provider_id = v_provider.id
    ), '[]'::jsonb),
    'time_off', coalesce((
      select jsonb_agg(jsonb_build_object('start', t.starts_at, 'end', t.ends_at))
      from public.time_off t
      where t.provider_id = v_provider.id and t.ends_at > now() and t.starts_at < v_until
    ), '[]'::jsonb),
    'busy', coalesce((
      select jsonb_agg(jsonb_build_object('start', b.starts_at, 'end', b.blocked_until))
      from public.bookings b
      where b.provider_id = v_provider.id
        and b.status in ('pending_payment', 'payment_reported', 'confirmed')
        and b.blocked_until > now() and b.starts_at < v_until
    ), '[]'::jsonb)
  );
end;
$$;

-- Creates a booking and returns its access token.
-- Raises with a stable message code the app maps to UI text.
create or replace function public.create_booking(
  p_slug text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_provider public.providers;
  v_service public.services;
  v_ends_at timestamptz;
  v_local_start timestamp;
  v_hours public.business_hours;
  v_amount integer;
  v_status public.booking_status;
  v_token text;
begin
  select * into v_provider from public.providers where slug = lower(p_slug);
  if not found then
    raise exception 'provider_not_found';
  end if;

  -- Serialise bookings per provider so the quota check can't be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_provider.id::text, 0));

  if public.provider_quota_reached(v_provider.id) then
    raise exception 'quota_reached';
  end if;

  select * into v_service from public.services
  where id = p_service_id and provider_id = v_provider.id and is_active;
  if not found then
    raise exception 'service_not_found';
  end if;

  if p_starts_at <= now() then
    raise exception 'slot_in_past';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_minutes);
  v_local_start := p_starts_at at time zone 'Asia/Taipei';

  -- Compare in minutes from local midnight so a booking may end exactly at 24:00.
  select * into v_hours from public.business_hours
  where provider_id = v_provider.id and weekday = extract(dow from v_local_start);
  if not found
    or extract(epoch from v_local_start::time) / 60 < extract(epoch from v_hours.start_time) / 60
    or extract(epoch from v_local_start::time) / 60 + v_service.duration_minutes
       > extract(epoch from v_hours.end_time) / 60 then
    raise exception 'outside_business_hours';
  end if;

  if exists (
    select 1 from public.time_off t
    where t.provider_id = v_provider.id
      and tstzrange(t.starts_at, t.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then
    raise exception 'time_off';
  end if;

  v_amount := case v_service.payment_mode
    when 'deposit' then v_service.deposit_amount
    when 'full' then v_service.price
    else 0
  end;
  v_status := case when v_amount > 0 then 'pending_payment' else 'confirmed' end;

  begin
    insert into public.bookings (
      provider_id, service_id, service_name, starts_at, ends_at, blocked_until,
      customer_name, customer_phone, customer_email, status, amount_due, payment_due_at
    ) values (
      v_provider.id, v_service.id, v_service.name, p_starts_at, v_ends_at,
      v_ends_at + make_interval(mins => v_provider.buffer_minutes),
      trim(p_customer_name), p_customer_phone, lower(trim(p_customer_email)),
      v_status, v_amount,
      case when v_amount > 0
        then least(now() + make_interval(hours => v_provider.payment_deadline_hours), p_starts_at)
      end
    )
    returning access_token into v_token;
  exception
    when exclusion_violation then
      raise exception 'slot_taken';
  end;

  return v_token;
end;
$$;

-- Booking detail for the customer's private link.
create or replace function public.get_booking_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'service_name', b.service_name,
    'starts_at', b.starts_at,
    'ends_at', b.ends_at,
    'customer_name', b.customer_name,
    'status', b.status,
    'cancel_reason', b.cancel_reason,
    'amount_due', b.amount_due,
    'transfer_last5', b.transfer_last5,
    'payment_due_at', b.payment_due_at,
    'cancel_deadline', b.starts_at - make_interval(hours => p.cancel_deadline_hours),
    'provider', jsonb_build_object('display_name', p.display_name, 'slug', p.slug),
    -- Bank details only while payment is still outstanding.
    'bank', case when b.amount_due > 0 and b.status in ('pending_payment', 'payment_reported') then
      jsonb_build_object('bank_name', p.bank_name, 'bank_account', p.bank_account,
        'account_holder', p.account_holder)
    end
  )
  from public.bookings b
  join public.providers p on p.id = b.provider_id
  where b.access_token = p_token;
$$;

-- Customer reports the last five digits of their transfer; pauses auto-cancel.
create or replace function public.report_transfer(p_token text, p_last5 text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_last5 !~ '^[0-9]{5}$' then
    raise exception 'invalid_last5';
  end if;

  update public.bookings
  set transfer_last5 = p_last5, status = 'payment_reported'
  where access_token = p_token and status in ('pending_payment', 'payment_reported');

  if not found then
    raise exception 'not_reportable';
  end if;
end;
$$;

-- Customer self-cancels before the provider's cancel deadline.
create or replace function public.cancel_booking_by_customer(p_token text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.bookings b
  set status = 'cancelled', cancel_reason = 'customer'
  from public.providers p
  where p.id = b.provider_id
    and b.access_token = p_token
    and b.status in ('pending_payment', 'payment_reported', 'confirmed')
    and now() <= b.starts_at - make_interval(hours => p.cancel_deadline_hours);

  if not found then
    raise exception 'not_cancellable';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Scheduled job API (called by the cron route with the service role key)
-- ---------------------------------------------------------------------------

-- Cancels unpaid bookings past their deadline and returns their ids for email.
create or replace function public.expire_unpaid_bookings()
returns setof uuid
language sql
volatile
security definer
set search_path = ''
as $$
  update public.bookings
  set status = 'cancelled', cancel_reason = 'auto'
  where status = 'pending_payment' and payment_due_at <= now()
  returning id;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.get_booking_page(text, integer) to anon, authenticated;
grant execute on function public.create_booking(text, uuid, timestamptz, text, text, text)
  to anon, authenticated;
grant execute on function public.get_booking_by_token(text) to anon, authenticated;
grant execute on function public.report_transfer(text, text) to anon, authenticated;
grant execute on function public.cancel_booking_by_customer(text) to anon, authenticated;
grant execute on function public.expire_unpaid_bookings() to service_role;
