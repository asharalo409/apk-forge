-- 0007 — Help / support messages (with screenshot) + download tracking.
-- Anyone (even a logged-out visitor stuck on sign-in) can send the admin a
-- support message with one screenshot. Only admins can read them.
-- Downloads are logged per user so the admin dashboard can show who
-- downloaded how much (counting starts when this migration runs).

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null default '',
  message text not null,
  image_path text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.support_messages enable row level security;

drop policy if exists "support_insert_anyone" on public.support_messages;
create policy "support_insert_anyone" on public.support_messages
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

drop policy if exists "support_select_admin" on public.support_messages;
create policy "support_select_admin" on public.support_messages
  for select to authenticated
  using (public.is_admin());

drop policy if exists "support_update_admin" on public.support_messages;
create policy "support_update_admin" on public.support_messages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "support_delete_admin" on public.support_messages;
create policy "support_delete_admin" on public.support_messages
  for delete to authenticated
  using (public.is_admin());

grant insert on public.support_messages to anon, authenticated;
grant select, update, delete on public.support_messages to authenticated;

-- Screenshot bucket (private): anyone may upload, only admins may read.
insert into storage.buckets (id, name, public)
values ('support-images', 'support-images', false)
on conflict (id) do nothing;

drop policy if exists "support_images_insert" on storage.objects;
create policy "support_images_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'support-images');

drop policy if exists "support_images_select_admin" on storage.objects;
create policy "support_images_select_admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'support-images' and public.is_admin());

-- Download events: users log their own downloads; admins read all.
create table if not exists public.download_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  build_id uuid references public.builds(id) on delete set null,
  kind text not null default 'apk',
  created_at timestamptz not null default now()
);

alter table public.download_events enable row level security;

drop policy if exists "downloads_insert_own" on public.download_events;
create policy "downloads_insert_own" on public.download_events
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "downloads_select_admin" on public.download_events;
create policy "downloads_select_admin" on public.download_events
  for select to authenticated
  using (public.is_admin());

grant insert on public.download_events to authenticated;
grant select on public.download_events to authenticated;

notify pgrst, 'reload schema';
