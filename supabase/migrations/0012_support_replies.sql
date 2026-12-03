-- 0012 — Support CHAT: each help message becomes a conversation thread.
-- The sender and the admin can exchange messages back and forth inside
-- the app (Help page <-> admin inbox). Also: senders can read their own
-- messages, and the admin can delete a screenshot file itself, so
-- deleting a conversation truly frees the storage space.
-- (Requested 2026-12-03: "আর চ্যাট এর ব্যবস্থা থাকবে".)

-- Senders can read their OWN support messages.
drop policy if exists "support_select_own" on public.support_messages;
create policy "support_select_own" on public.support_messages
  for select to authenticated
  using (user_id = auth.uid());

-- Read receipts (WhatsApp-style ticks): each side's last-read moment on
-- the thread. A sender may stamp their own read time.
alter table public.support_messages
  add column if not exists admin_last_read_at timestamptz,
  add column if not exists user_last_read_at timestamptz;

drop policy if exists "support_update_own" on public.support_messages;
create policy "support_update_own" on public.support_messages
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Admin may delete screenshot files (delete frees the space for real).
drop policy if exists "support_images_delete_admin" on storage.objects;
create policy "support_images_delete_admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'support-images' and public.is_admin());

-- The chat thread of a support message. A chat message may carry one
-- image, stored in the support-images bucket under chat/<message_id>/.
create table if not exists public.support_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.support_messages(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  is_admin boolean not null default false,
  body text not null default '',
  image_path text,
  created_at timestamptz not null default now()
);

-- Chat images: the thread's sender may read the images of their own
-- thread (admins already can, via support_images_select_admin).
drop policy if exists "support_images_select_thread" on storage.objects;
create policy "support_images_select_thread" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'support-images'
    and (storage.foldername(name))[1] = 'chat'
    and exists (
      select 1 from public.support_messages m
      where m.id::text = (storage.foldername(name))[2] and m.user_id = auth.uid()
    )
  );

alter table public.support_replies enable row level security;

drop policy if exists "support_replies_select" on public.support_replies;
create policy "support_replies_select" on public.support_replies
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.support_messages m
      where m.id = message_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "support_replies_insert" on public.support_replies;
create policy "support_replies_insert" on public.support_replies
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      (is_admin and public.is_admin())
      or (not is_admin and exists (
        select 1 from public.support_messages m
        where m.id = message_id and m.user_id = auth.uid()
      ))
    )
  );

drop policy if exists "support_replies_delete" on public.support_replies;
create policy "support_replies_delete" on public.support_replies
  for delete to authenticated
  using (public.is_admin() or sender_id = auth.uid());

grant select, insert, delete on public.support_replies to authenticated;

notify pgrst, 'reload schema';
