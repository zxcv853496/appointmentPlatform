-- LINE sign-in finds the account by LINE user id before falling back to email.
--
-- A provider who signed up with Google can link LINE sign-in on the account page
-- (the app sets app_metadata.line_user_id after a LINE consent made while signed
-- in). Their LINE account usually has a different email, so matching only by
-- email made a LINE sign-in create a second, empty account.
--
-- Linking LINE notifications (providers.line_user_id) does not grant sign-in:
-- a link code can be handed to someone else, a signed-in LINE consent cannot.
-- Both functions are service role only.

-- The account that signed in with or linked this LINE user id. app_metadata
-- isn't unique across users, so the oldest one if several (from before linking).
create function public.find_user_for_line_login(p_line_user_id text)
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text
  from auth.users u
  where u.raw_app_meta_data ->> 'line_user_id' = p_line_user_id
    and u.email is not null
  order by u.created_at
  limit 1;
$$;

-- Links LINE sign-in to a user, moving it off any other user that had it, or
-- unlinks it when p_line_user_id is null. Notifications are left as they are.
create function public.set_line_login(p_user_id uuid, p_line_user_id text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_line_user_id is not null then
    update auth.users
    set raw_app_meta_data = raw_app_meta_data - 'line_user_id'
    where raw_app_meta_data ->> 'line_user_id' = p_line_user_id
      and id <> p_user_id;
  end if;

  update auth.users
  set raw_app_meta_data = case
    when p_line_user_id is null then coalesce(raw_app_meta_data, '{}'::jsonb) - 'line_user_id'
    else coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('line_user_id', p_line_user_id)
  end
  where id = p_user_id;
end;
$$;

revoke execute on function public.find_user_for_line_login(text) from public, anon, authenticated;
revoke execute on function public.set_line_login(uuid, text) from public, anon, authenticated;
grant execute on function public.find_user_for_line_login(text) to service_role;
grant execute on function public.set_line_login(uuid, text) to service_role;
