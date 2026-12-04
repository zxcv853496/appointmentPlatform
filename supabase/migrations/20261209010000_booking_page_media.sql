-- Booking page media: service descriptions and photos, provider avatar and cover.
-- Images live in the public "media" bucket under <provider id>/..., uploaded from the
-- browser (compressed to WebP / JPEG first). Only the owner can write their folder.

-- Services: plain-text description (line breaks kept) and up to 3 photos, first = cover.
alter table public.services
  add column description text check (char_length(description) <= 500),
  add column image_paths text[] not null default '{}' check (cardinality(image_paths) <= 3);

-- Providers: avatar and cover photo; null = the default look.
alter table public.providers
  add column avatar_path text check (char_length(avatar_path) <= 200),
  add column cover_path text check (char_length(cover_path) <= 200);
grant update (avatar_path, cover_path) on public.providers to authenticated;

-- Storage bucket: public read, 2 MB per file, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Owners manage files in their own folder. Public reads go through the public URL,
-- so no select policy for anon is needed (and listing a folder stays private).
create policy media_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Same as 20261208010000 apart from the media fields.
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
      'avatar_path', v_provider.avatar_path,
      'cover_path', v_provider.cover_path,
      'buffer_minutes', v_provider.buffer_minutes,
      'booking_window_days', v_days,
      'min_notice_hours', v_provider.min_notice_hours,
      'cancel_deadline_hours', v_provider.cancel_deadline_hours,
      'show_branding', v_provider.plan = 'free',
      'accepting', not public.provider_quota_reached(v_provider.id)
    ),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'name', s.name,
        'description', s.description,
        'image_paths', s.image_paths,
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
        and not (b.status = 'pending_payment' and b.payment_due_at <= now())
        and b.blocked_until > now() and b.starts_at < v_until
    ), '[]'::jsonb)
  );
end;
$$;
