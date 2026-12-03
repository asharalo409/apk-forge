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

-- Admin may delete screenshot files (delete frees the space for real).
drop policy if exists "support_images_delete_admin" on storage.objects;
create policy "support_images_delete_admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'support-images' and public.is_admin());

-- The chat thread of a support message.
create table if not exists public.support_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.support_messages(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  is_admin boolean not null default false,
  body text not null,
  created_at timestamptz not null default now()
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
