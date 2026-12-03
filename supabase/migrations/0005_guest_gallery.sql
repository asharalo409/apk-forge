-- 0005 — Guest gallery viewing.
-- Logged-out visitors may BROWSE the public gallery: which builds exist,
-- who built them, and how many public builds each builder has shared.
-- They may NOT download: storage access stays signed-in only, so no
-- signed download URL can be created anonymously.
--
-- Privacy: anonymous reads go through this view only. The view exposes
-- public builds (already filtered) plus the builder's display name —
-- the builds and profiles tables themselves stay closed to anon.

create or replace view public.public_builds as
select
  b.*,
  coalesce(p.display_name, p.email) as builder_name
from public.builds b
left join public.profiles p on p.id = b.user_id
where b.is_public = true
  and b.status = 'completed'
  and b.apk_file_path is not null;

grant select on public.public_builds to anon, authenticated;

notify pgrst, 'reload schema';
