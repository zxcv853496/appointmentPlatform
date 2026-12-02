-- Easier start for new providers:
-- 1. Every new provider gets business hours Mon–Sun 10:00–19:00, so adding a single
--    service is enough for the booking page to work. Providers can change them later.
-- 2. During the beta everyone is on the unlimited plan (SPEC 2: the test period is free).
--    Switch the default back before paid plans launch.

create or replace function public.providers_default_hours()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.business_hours (provider_id, weekday, start_time, end_time)
  select new.id, d, '10:00', '19:00'
  from generate_series(0, 6) as d
  on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.providers_default_hours() from public, anon, authenticated;

create trigger providers_default_hours
  after insert on public.providers
  for each row execute function public.providers_default_hours();

-- Existing providers that never saved any hours get the same defaults.
insert into public.business_hours (provider_id, weekday, start_time, end_time)
select p.id, d, '10:00', '19:00'
from public.providers p
cross join generate_series(0, 6) as d
where not exists (select 1 from public.business_hours h where h.provider_id = p.id);

-- Beta: unlimited for everyone, new and existing.
alter table public.providers alter column plan set default 'unlimited';
update public.providers set plan = 'unlimited' where plan <> 'unlimited';
