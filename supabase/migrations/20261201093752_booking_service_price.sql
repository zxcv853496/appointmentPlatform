-- Snapshot the service's total price on each booking, so pages can show
-- total / deposit / balance even after the service is edited or deleted.

alter table public.bookings
  add column service_price integer check (service_price >= 0);

-- Existing rows: best effort from the service's current price.
update public.bookings b
set service_price = s.price
from public.services s
where s.id = b.service_id and b.service_price is null;

create function public.bookings_snapshot_price()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.service_price is null and new.service_id is not null then
    select s.price into new.service_price from public.services s where s.id = new.service_id;
  end if;
  return new;
end;
$$;

create trigger bookings_snapshot_price
before insert on public.bookings
for each row execute function public.bookings_snapshot_price();

revoke execute on function public.bookings_snapshot_price() from public, anon, authenticated;

-- Customer page: also return the total price.
create or replace function public.get_booking_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'service_name', b.service_name,
    'service_price', b.service_price,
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
