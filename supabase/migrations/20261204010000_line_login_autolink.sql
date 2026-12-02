-- LINE sign-in links LINE notifications without a link code.
--
-- The LINE Login channel and the Messaging API channel live under the same LINE
-- provider, so the LINE user id in the sign-in identity (auth.identities,
-- provider 'custom:line') is the id the official account pushes to.
--
-- An existing link is never replaced: neither a provider who already linked
-- another LINE account, nor a LINE account already linked to another provider.
-- A provider who unlinks in settings is not linked again automatically
-- (line_autolink_off) until they link with a code again.

alter table public.providers
  add column line_autolink_off boolean not null default false;

create or replace function public.unlink_line()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers
  set line_user_id = null, line_link_code = null, line_link_expires_at = null, line_autolink_off = true
  where id = auth.uid();
$$;

create or replace function public.link_line_by_code(p_code text, p_line_user_id text)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers
  set line_user_id = p_line_user_id, line_link_code = null, line_link_expires_at = null, line_autolink_off = false
  where line_link_code = upper(replace(trim(p_code), '-', ''))
    and line_link_expires_at > now()
  returning jsonb_build_object('display_name', display_name, 'locale', locale);
$$;

-- Signed-in provider: link their own LINE sign-in identity. The app calls this
-- only after checking the user is a friend of the official account; calling it
-- otherwise only links the caller's own LINE id, so it can't affect anyone else.
create function public.link_line_from_login()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_line_user_id text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select i.provider_id into v_line_user_id
  from auth.identities i
  where i.user_id = auth.uid() and i.provider = 'custom:line'
  limit 1;

  if v_line_user_id is null then
    return false;
  end if;

  update public.providers p
  set line_user_id = v_line_user_id, line_link_code = null, line_link_expires_at = null
  where p.id = auth.uid()
    and p.line_user_id is null
    and not p.line_autolink_off
    and not exists (select 1 from public.providers o where o.line_user_id = v_line_user_id);

  return found;
end;
$$;

-- Webhook only: a LINE user added the official account as a friend. Links the
-- provider who signed in with that LINE account. Returns the provider or null.
create function public.link_line_by_follow(p_line_user_id text)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers p
  set line_user_id = p_line_user_id, line_link_code = null, line_link_expires_at = null
  from auth.identities i
  where i.provider = 'custom:line'
    and i.provider_id = p_line_user_id
    and p.id = i.user_id
    and p.line_user_id is null
    and not p.line_autolink_off
    and not exists (select 1 from public.providers o where o.line_user_id = p_line_user_id)
  returning jsonb_build_object('display_name', p.display_name, 'locale', p.locale);
$$;

revoke execute on function public.link_line_from_login() from public, anon;
revoke execute on function public.link_line_by_follow(text) from public, anon, authenticated;

grant execute on function public.link_line_from_login() to authenticated;
grant execute on function public.link_line_by_follow(text) to service_role;
