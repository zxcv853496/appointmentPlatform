-- Feedback from providers, sent from the dashboard. Read only from the Supabase dashboard;
-- each new entry is also emailed to ADMIN_EMAIL by the server action.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null default auth.uid() references public.providers (id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  contact text check (char_length(contact) <= 100),
  created_at timestamptz not null default now()
);

create index feedback_provider_id_idx on public.feedback (provider_id);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Providers may add their own feedback, and can't read anyone's (not even their own).
grant insert (provider_id, message, contact) on public.feedback to authenticated;

create policy feedback_insert_own on public.feedback
  for insert to authenticated with check (provider_id = (select auth.uid()));
