-- 0012 — Support replies: the admin answers a help message inside the app
-- and the sender reads the reply on the Help page. Also lets the admin
-- delete the screenshot file itself, so deleting a message truly frees
-- the storage space (the request of 2026-12-03).

alter table public.support_messages
  add column if not exists reply text,
  add column if not exists replied_at timestamptz;

-- Senders can read their OWN messages (and the admin's reply). Guests
-- (user_id null) have no identity to read back with — replies are for
-- signed-in senders.
drop policy if exists "support_select_own" on public.support_messages;
create policy "support_select_own" on public.support_messages
  for select to authenticated
  using (user_id = auth.uid());

-- Admin may delete screenshot files (so delete frees the space for real).
drop policy if exists "support_images_delete_admin" on storage.objects;
create policy "support_images_delete_admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'support-images' and public.is_admin());

notify pgrst, 'reload schema';
