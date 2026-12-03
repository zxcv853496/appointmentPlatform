-- LINE sign-in is now handled by the app instead of a Supabase custom OIDC provider
-- (LINE web-login ID tokens are HS256, which that provider can't verify). The app
-- signs the user in through Supabase and stores the LINE user id in
-- auth.users.raw_app_meta_data ->> 'line_user_id' (service role only), so the
-- auto-link functions read it there instead of auth.identities 'custom:line'.

create or replace function public.link_line_from_login()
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

  select nullif(u.raw_app_meta_data ->> 'line_user_id', '') into v_line_user_id
  from auth.users u
  where u.id = auth.uid();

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

create or replace function public.link_line_by_follow(p_line_user_id text)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  update public.providers p
  set line_user_id = p_line_user_id, line_link_code = null, line_link_expires_at = null
  -- Unlike identities, app_metadata isn't unique across users: link the oldest one only.
  where p.id = (
      select u.id from auth.users u
      where u.raw_app_meta_data ->> 'line_user_id' = p_line_user_id
      order by u.created_at
      limit 1
    )
    and p.line_user_id is null
    and not p.line_autolink_off
    and not exists (select 1 from public.providers o where o.line_user_id = p_line_user_id)
  returning jsonb_build_object('display_name', p.display_name, 'locale', p.locale);
$$;
