-- A provider who signs in with LINE links LINE notifications with one button in
-- settings, instead of a link code.
--
-- Unlike link_line_from_login (automatic, after sign-in), this is the provider's
-- own request, so it also links after they unlinked (line_autolink_off) and turns
-- automatic linking back on. A LINE account already linked to another provider
-- is still never taken over. The app checks the official-account friendship first.

create function public.link_line_from_login_button()
returns text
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
    return 'no_login';
  end if;

  if exists (select 1 from public.providers o where o.line_user_id = v_line_user_id and o.id <> auth.uid()) then
    return 'taken';
  end if;

  update public.providers p
  set line_user_id = v_line_user_id, line_link_code = null, line_link_expires_at = null, line_autolink_off = false
  where p.id = auth.uid();

  return case when found then 'linked' else 'no_provider' end;
end;
$$;

revoke execute on function public.link_line_from_login_button() from public, anon;
grant execute on function public.link_line_from_login_button() to authenticated;
