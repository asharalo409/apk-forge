-- 0003 — Public builds.
-- Default stays private: nobody can download or rerun another user's build.
-- The owner can mark a build public; then any signed-in user can see it in
-- the gallery (who built it, how many public builds they shared) and
-- download its APK. Admins keep full access as before.

alter table public.builds
  add column if not exists is_public boolean not null default false;

drop policy if exists "builds_select_public" on public.builds;
create policy "builds_select_public" on public.builds
  for select to authenticated
  using (is_public = true);

drop policy if exists "apks_select_public" on storage.objects;
create policy "apks_select_public" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'apks' and exists (
      select 1 from public.builds b
      where b.apk_file_path = storage.objects.name and b.is_public = true
    )
  );

-- The gallery shows builder names, so signed-in users may read profiles.
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated
  using (true);

notify pgrst, 'reload schema';
