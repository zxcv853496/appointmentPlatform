-- Weekly active providers (docs/LAUNCH_PLAN.md).
-- Run every Monday in the Supabase SQL editor. Needs migration 20261208030000_booking_source.
--
-- Active = at least one booking that a customer made themselves on the public booking page
-- (source = 'customer') in that week, whatever happened to it afterwards. Bookings the
-- provider added by hand don't count: they show the link isn't in use yet.
-- Weeks run Monday–Sunday, Asia/Taipei. Only completed weeks are counted (the current
-- one has barely started on a Monday).

-- 1. Last 8 completed weeks: how many providers were active, and how many customer bookings came in.
with weeks as (
  select generate_series(
    date_trunc('week', now() at time zone 'Asia/Taipei') - interval '8 weeks',
    date_trunc('week', now() at time zone 'Asia/Taipei') - interval '1 week',
    interval '1 week'
  ) as week_start
),
customer_bookings as (
  select provider_id, date_trunc('week', created_at at time zone 'Asia/Taipei') as week_start
  from public.bookings
  where source = 'customer'
)
select
  to_char(w.week_start, 'YYYY-MM-DD') as week_of,
  count(distinct b.provider_id) as active_providers,
  count(b.provider_id) as customer_bookings
from weeks w
left join customer_bookings b on b.week_start = w.week_start
group by w.week_start
order by w.week_start;

-- 2. Per provider: customer bookings in each of the last 4 completed weeks (oldest first)
--    and the streak of active weeks up to last week. The goal is 10 providers with a streak of 4.
with weeks as (
  select generate_series(1, 4) as weeks_ago
),
counts as (
  select
    p.id,
    p.display_name,
    p.slug,
    w.weeks_ago,
    count(b.id) as bookings
  from public.providers p
  cross join weeks w
  left join public.bookings b
    on b.provider_id = p.id
    and b.source = 'customer'
    and date_trunc('week', b.created_at at time zone 'Asia/Taipei')
      = date_trunc('week', now() at time zone 'Asia/Taipei') - make_interval(weeks => w.weeks_ago)
  group by p.id, p.display_name, p.slug, w.weeks_ago
)
select
  display_name,
  slug,
  array_agg(bookings order by weeks_ago desc) as last_4_weeks,
  -- Consecutive active weeks counting back from last week (0 if none last week).
  coalesce(min(weeks_ago) filter (where bookings = 0), 5) - 1 as streak
from counts
group by id, display_name, slug
order by streak desc, display_name;
