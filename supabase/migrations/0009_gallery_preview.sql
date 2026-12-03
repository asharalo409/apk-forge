-- 0009 — Gallery live previews for public builds.
-- The public_builds view was created (0005) before the preview columns
-- existed (0008); a stored view's `b.*` does not pick up later columns,
-- so recreate it. Also let any signed-in user read the preview ZIP of a
-- PUBLIC build (same rule as the APK itself in 0003), so gallery visitors
-- can run the preview. Guests still cannot — storage stays signed-in only.

-- The new preview columns change the view's column list, which CREATE OR
-- REPLACE cannot do — drop and recreate instead.
drop view if exists public.public_builds;

create view public.public_builds as
select
  b.*,
  coalesce(p.display_name, p.email) as builder_name
from public.builds b
left join public.profiles p on p.id = b.user_id
where b.is_public = true
  and b.status = 'completed'
  and b.apk_file_path is not null;

grant select on public.public_builds to anon, authenticated;

drop policy if exists "previews_select_public" on storage.objects;
create policy "previews_select_public" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'previews' and exists (
      select 1 from public.builds b
      where b.preview_file_path = storage.objects.name and b.is_public = true
    )
  );

notify pgrst, 'reload schema';
