-- LINE notifications for providers through the platform's LINE Official Account.
--
-- Linking: the provider creates a short-lived code in settings, adds the official
-- account as a friend and sends the code there. The webhook (service role) matches
-- the code and stores the provider's LINE user id. Providers can never write the
-- LINE user id themselves; their column-level update grants don't include it.

alter table public.providers
  add column line_user_id text,
  add column line_link_code text unique,
  add column line_link_expires_at timestamptz;

create index providers_line_user_id_idx on public.providers (line_user_id) where line_user_id is not null;

-- 8 characters without look-alikes (no 0/O, 1/I/L): ~8.5e11 combinations,
-- so guessing someone else's code within 15 minutes is not practical.
create function public.create_line_link_code()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  v_bytes := extensions.gen_random_bytes(8);
  select string_agg(substr(v_alphabet, (get_byte(v_bytes, i) % length(v_alphabet)) + 1, 1), '' order by i)
    into v_code
  from generate_series(0, 7) as i;

  update public.providers
  set line_link_code = v_code, line_link_expires_at = v_expires
  where id = auth.uid();

  if not found then
    raise exception 'provider_not_found';
  end if;

  return jsonb_build_object('code', v_code, 'expires_at', v_expires);
end;
$$;

create function public.unlink_line()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers
  set line_user_id = null, line_link_code = null, line_link_expires_at = null
  where id = auth.uid();
$$;

-- Webhook only: link the LINE user that sent a valid code. Returns the provider or null.
create function public.link_line_by_code(p_code text, p_line_user_id text)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers
  set line_user_id = p_line_user_id, line_link_code = null, line_link_expires_at = null
  where line_link_code = upper(replace(trim(p_code), '-', ''))
    and line_link_expires_at > now()
  returning jsonb_build_object('display_name', display_name, 'locale', locale);
$$;

-- Webhook only: the user blocked / removed the official account.
create function public.unlink_line_user(p_line_user_id text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers set line_user_id = null where line_user_id = p_line_user_id;
$$;

revoke execute on function public.create_line_link_code() from public, anon;
revoke execute on function public.unlink_line() from public, anon;
revoke execute on function public.link_line_by_code(text, text) from public, anon, authenticated;
revoke execute on function public.unlink_line_user(text) from public, anon, authenticated;

grant execute on function public.create_line_link_code() to authenticated;
grant execute on function public.unlink_line() to authenticated;
grant execute on function public.link_line_by_code(text, text) to service_role;
grant execute on function public.unlink_line_user(text) to service_role;
