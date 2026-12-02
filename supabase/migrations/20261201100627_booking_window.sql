-- How far ahead customers can book: provider setting, default 90 days, up to a year.

alter table public.providers
  add column booking_window_days integer not null default 90
    check (booking_window_days between 7 and 365);

grant update (booking_window_days) on public.providers to authenticated;

-- Database-level guard: a booking must start within the provider's window
-- (counted in Taipei calendar days, today = day 1).
create function public.bookings_check_window()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_days integer;
begin
  select p.booking_window_days into v_days from public.providers p where p.id = new.provider_id;
  if (new.starts_at at time zone 'Asia/Taipei')::date
     >= (now() at time zone 'Asia/Taipei')::date + v_days then
    raise exception 'outside_booking_window';
  end if;
  return new;
end;
$$;

create trigger bookings_check_window
before insert on public.bookings
for each row execute function public.bookings_check_window();

revoke execute on function public.bookings_check_window() from public, anon, authenticated;

-- Public booking page data now covers the provider's window. p_days is kept for
-- compatibility and can only shorten it.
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

-- Signature changed (default), so privileges are re-applied explicitly.
revoke execute on function public.get_booking_page(text, integer) from public;
grant execute on function public.get_booking_page(text, integer) to anon, authenticated;
