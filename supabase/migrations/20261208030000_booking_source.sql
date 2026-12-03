-- Where a booking came from: the customer on the public booking page, or the provider
-- adding it by hand. Used to count providers whose link customers actually use
-- (docs/LAUNCH_PLAN.md, weekly active providers).

alter table public.bookings
  add column source text not null default 'customer' check (source in ('customer', 'manual'));

-- Existing rows: customers always give an email, so an unpaid booking without
-- one was added by hand. Manual bookings that do have an email can't be told apart and
-- stay 'customer'.
update public.bookings
set source = 'manual'
where customer_email is null and amount_due = 0 and payment_due_at is null;

-- Same as 20261202035305 apart from setting source.
create or replace function public.create_manual_booking(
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
      customer_name, customer_phone, customer_email, status, amount_due, locale, source
    ) values (
      v_provider.id, v_service.id, v_service.name, p_starts_at, v_ends_at,
      v_ends_at + make_interval(mins => v_provider.buffer_minutes),
      trim(p_customer_name), p_customer_phone,
      nullif(lower(trim(coalesce(p_customer_email, ''))), ''),
      'confirmed', 0, v_provider.locale, 'manual'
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
