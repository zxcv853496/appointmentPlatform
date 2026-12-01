-- Locale per provider / booking (for future emails) and the landing page waitlist.

-- ---------------------------------------------------------------------------
-- Locale columns
-- ---------------------------------------------------------------------------

alter table public.providers
  add column locale text not null default 'zh-TW' check (locale in ('zh-TW', 'en'));
alter table public.bookings
  add column locale text not null default 'zh-TW' check (locale in ('zh-TW', 'en'));

grant insert (locale), update (locale) on public.providers to authenticated;

-- create_booking gains p_locale: the language the customer booked in.
drop function public.create_booking(text, uuid, timestamptz, text, text, text);

create function public.create_booking(
  p_slug text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_locale text default 'zh-TW'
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
      customer_name, customer_phone, customer_email, status, amount_due, payment_due_at, locale
    ) values (
      v_provider.id, v_service.id, v_service.name, p_starts_at, v_ends_at,
      v_ends_at + make_interval(mins => v_provider.buffer_minutes),
      trim(p_customer_name), p_customer_phone, lower(trim(p_customer_email)),
      v_status, v_amount,
      case when v_amount > 0
        then least(now() + make_interval(hours => v_provider.payment_deadline_hours), p_starts_at)
      end,
      case when p_locale in ('zh-TW', 'en') then p_locale else 'zh-TW' end
    )
    returning access_token into v_token;
  exception
    when exclusion_violation then
      raise exception 'slot_taken';
  end;

  return v_token;
end;
$$;

revoke execute on function public.create_booking(text, uuid, timestamptz, text, text, text, text)
  from public;
grant execute on function public.create_booking(text, uuid, timestamptz, text, text, text, text)
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Waitlist (SPEC 8: landing page waitlist and early-bird interest)
-- ---------------------------------------------------------------------------

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  -- Stored lower-cased; one row per email.
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and email = lower(email)),
  ig_handle text check (char_length(ig_handle) <= 30),
  occupation text not null check (occupation in ('nail', 'lash', 'photo', 'tutor', 'other')),
  early_bird boolean not null default false,
  locale text not null default 'zh-TW' check (locale in ('zh-TW', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- No policies: only the Supabase dashboard / service role reads the list.
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

-- Upserts by email and never reveals whether the email was already listed.
create function public.join_waitlist(
  p_email text,
  p_ig_handle text,
  p_occupation text,
  p_early_bird boolean,
  p_locale text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into public.waitlist (email, ig_handle, occupation, early_bird, locale)
  values (
    lower(trim(p_email)),
    nullif(ltrim(trim(p_ig_handle), '@'), ''),
    p_occupation,
    coalesce(p_early_bird, false),
    case when p_locale in ('zh-TW', 'en') then p_locale else 'zh-TW' end
  )
  on conflict (email) do update set
    ig_handle = excluded.ig_handle,
    occupation = excluded.occupation,
    early_bird = excluded.early_bird,
    locale = excluded.locale,
    updated_at = now();
exception
  when check_violation then
    raise exception 'invalid_input';
end;
$$;

revoke execute on function public.join_waitlist(text, text, text, boolean, text) from public;
grant execute on function public.join_waitlist(text, text, text, boolean, text) to anon, authenticated;
