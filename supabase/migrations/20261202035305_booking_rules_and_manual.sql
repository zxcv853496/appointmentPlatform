-- 1. Monthly quota no longer counts cancelled bookings.
-- 2. Minimum notice before a booking (provider setting, default 2 hours).
-- 3. Unpaid bookings past their deadline are released without a scheduler.
-- 4. Providers can add bookings by hand (walk-ins, IG DMs).

-- ---------------------------------------------------------------------------
-- 1. Quota
-- ---------------------------------------------------------------------------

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
    and b.status <> 'cancelled'
    and b.created_at >= (date_trunc('month', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei');
$$;

-- ---------------------------------------------------------------------------
-- 2. Minimum notice
-- ---------------------------------------------------------------------------

alter table public.providers
  add column min_notice_hours integer not null default 2 check (min_notice_hours between 0 and 72);

grant update (min_notice_hours) on public.providers to authenticated;

-- Window + notice checks for customer bookings. Bookings a provider adds by
-- hand set app.manual_booking and skip them (a walk-in can start right now).
create or replace function public.bookings_check_window()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_days integer;
  v_notice integer;
begin
  if coalesce(current_setting('app.manual_booking', true), '') = 'on' then
    return new;
  end if;

  select p.booking_window_days, p.min_notice_hours into v_days, v_notice
  from public.providers p where p.id = new.provider_id;

  if (new.starts_at at time zone 'Asia/Taipei')::date
     >= (now() at time zone 'Asia/Taipei')::date + v_days then
    raise exception 'outside_booking_window';
  end if;

  if new.starts_at < now() + make_interval(hours => v_notice) then
    raise exception 'too_soon';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Releasing unpaid bookings without a scheduler
-- ---------------------------------------------------------------------------

-- Before any new booking, cancel that provider's overdue unpaid bookings, so an
-- expired hold never blocks the slot (the exclusion check runs after this).
create function public.bookings_expire_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.bookings
  set status = 'cancelled', cancel_reason = 'auto'
  where provider_id = new.provider_id
    and status = 'pending_payment'
    and payment_due_at <= now();
  return new;
end;
$$;

-- Runs before the window check (trigger names fire alphabetically).
create trigger bookings_a_expire_before_insert
before insert on public.bookings
for each row execute function public.bookings_expire_before_insert();

revoke execute on function public.bookings_expire_before_insert() from public, anon, authenticated;

-- Service role (public booking page) or the provider themselves (dashboard):
-- cancel overdue unpaid bookings and return their tokens for notifications.
create function public.expire_unpaid_for_provider(p_provider_id uuid)
returns setof text
language sql
volatile
security definer
set search_path = ''
as $$
  update public.bookings
  set status = 'cancelled', cancel_reason = 'auto'
  where provider_id = p_provider_id
    and status = 'pending_payment'
    and payment_due_at <= now()
  returning access_token;
$$;

create function public.expire_my_unpaid()
returns setof text
language sql
volatile
security definer
set search_path = ''
as $$
  select public.expire_unpaid_for_provider(auth.uid()) where auth.uid() is not null;
$$;

revoke execute on function public.expire_unpaid_for_provider(uuid) from public, anon, authenticated;
revoke execute on function public.expire_my_unpaid() from public, anon;
grant execute on function public.expire_unpaid_for_provider(uuid) to service_role;
grant execute on function public.expire_my_unpaid() to authenticated;

-- Public page: overdue unpaid bookings no longer count as busy, even before
-- anything has cancelled them; also expose the minimum notice.
create or replace function public.get_booking_page(p_slug text, p_days integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_provider public.providers;
  v_days integer;
  v_until timestamptz;
begin
  select * into v_provider from public.providers where slug = lower(p_slug);
  if not found then
    return null;
  end if;

  v_days := least(coalesce(p_days, v_provider.booking_window_days), v_provider.booking_window_days, 365);
  v_until := now() + make_interval(days => v_days + 1);

  return jsonb_build_object(
    'provider', jsonb_build_object(
      'display_name', v_provider.display_name,
      'slug', v_provider.slug,
      'buffer_minutes', v_provider.buffer_minutes,
      'booking_window_days', v_days,
      'min_notice_hours', v_provider.min_notice_hours,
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
        and not (b.status = 'pending_payment' and b.payment_due_at <= now())
        and b.blocked_until > now() and b.starts_at < v_until
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.get_booking_page(text, integer) from public;
grant execute on function public.get_booking_page(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Bookings added by the provider
-- ---------------------------------------------------------------------------

-- Email is optional for these (a walk-in may not give one).
alter table public.bookings alter column customer_email drop not null;

create function public.create_manual_booking(
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_provider public.providers;
  v_service public.services;
  v_ends_at timestamptz;
  v_id uuid;
begin
  select * into v_provider from public.providers where id = auth.uid();
  if not found then
    raise exception 'provider_not_found';
  end if;

  select * into v_service from public.services
  where id = p_service_id and provider_id = v_provider.id;
  if not found then
    raise exception 'service_not_found';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_minutes);

  -- Skip the customer-facing window / notice checks; overlap is still enforced.
  perform set_config('app.manual_booking', 'on', true);

  begin
    insert into public.bookings (
      provider_id, service_id, service_name, starts_at, ends_at, blocked_until,
      customer_name, customer_phone, customer_email, status, amount_due, locale
    ) values (
      v_provider.id, v_service.id, v_service.name, p_starts_at, v_ends_at,
      v_ends_at + make_interval(mins => v_provider.buffer_minutes),
      trim(p_customer_name), p_customer_phone,
      nullif(lower(trim(coalesce(p_customer_email, ''))), ''),
      'confirmed', 0, v_provider.locale
    )
    returning id into v_id;
  exception
    when exclusion_violation then
      raise exception 'slot_taken';
  end;

  perform set_config('app.manual_booking', 'off', true);
  return v_id;
end;
$$;

revoke execute on function public.create_manual_booking(uuid, timestamptz, text, text, text) from public, anon;
grant execute on function public.create_manual_booking(uuid, timestamptz, text, text, text) to authenticated;
