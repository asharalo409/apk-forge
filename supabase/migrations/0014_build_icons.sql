-- 0014 — App icons for builds.
-- The Builder already uploads the user's chosen icon to the `uploads`
-- bucket as <user_id>/<project_id>-icon.png and hands the path to the
-- build runner, but the path was never saved on the build — so the
-- Gallery, Downloads and the Home "recent builds" strip could only show
-- a generic phone glyph. This migration stores the path, backfills it
-- for existing builds (the path is deterministic), exposes it through
-- the public_builds view, and lets anyone read the icon of a PUBLIC
-- build (app icons are public-facing by nature; the ZIPs and APKs in
-- the same bucket stay private — this policy only matches names that
-- appear as a public build's icon_path).

alter table public.builds
  add column if not exists icon_path text;

-- Backfill: every build whose user picked a custom icon already has the
-- file at exactly this path. Builds without one simply 404 on the
-- client, which falls back to the generic tile.
update public.builds
set icon_path = user_id::text || '/' || project_id::text || '-icon.png'
where project_id is not null
  and icon_path is null;

-- The view's column list is fixed at creation time — recreate it so
-- icon_path flows through (same definition as 0009).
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

-- Anyone (including signed-out gallery visitors) may read the icon file
-- of a public build. The subquery reads public_builds, which anon can
-- read — never the RLS-locked builds table (the 0011 lesson).
drop policy if exists "uploads_select_public_build_icon" on storage.objects;
create policy "uploads_select_public_build_icon" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'uploads' and exists (
      select 1 from public.public_builds pb
      where pb.icon_path = storage.objects.name
    )
  );

notify pgrst, 'reload schema';
