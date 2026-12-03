-- 0008 — In-app live preview. Web builds also upload a ZIP of the compiled
-- web app (the same files Capacitor wraps) to a private `previews` bucket,
-- so the owner can run and test the app inside APK Forge before/without
-- installing the APK. Native Android builds have no web output, so they
-- simply never set these columns.

alter table public.builds
  add column if not exists preview_file_path text,
  add column if not exists preview_size bigint;

insert into storage.buckets (id, name, public)
values ('previews', 'previews', false)
on conflict (id) do nothing;

drop policy if exists "previews_select_own_or_admin" on storage.objects;
create policy "previews_select_own_or_admin" on storage.objects
  for select using (
    bucket_id = 'previews' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );

drop policy if exists "previews_delete_own" on storage.objects;
create policy "previews_delete_own" on storage.objects
  for delete using (
    bucket_id = 'previews' and auth.uid()::text = (storage.foldername(name))[1]
  );

notify pgrst, 'reload schema';
