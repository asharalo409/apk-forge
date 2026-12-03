-- 0006 — Reviews for public builds.
-- Everyone (including logged-out visitors) can READ reviews through the
-- public_reviews view. Only signed-in users can write, and only their own
-- review (one per user per build, editable). The base table has no SELECT
-- policy at all: all reads go through the view, which adds the reviewer's
-- display name without opening the profiles table to anonymous users.

create table if not exists public.build_reviews (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (build_id, user_id)
);

alter table public.build_reviews enable row level security;

drop policy if exists "reviews_insert_own" on public.build_reviews;
create policy "reviews_insert_own" on public.build_reviews
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "reviews_update_own" on public.build_reviews;
create policy "reviews_update_own" on public.build_reviews
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "reviews_delete_own" on public.build_reviews;
create policy "reviews_delete_own" on public.build_reviews
  for delete to authenticated
  using (user_id = auth.uid());

grant insert, update, delete on public.build_reviews to authenticated;

create or replace view public.public_reviews as
select
  r.*,
  coalesce(p.display_name, p.email) as reviewer_name
from public.build_reviews r
left join public.profiles p on p.id = r.user_id;

grant select on public.public_reviews to anon, authenticated;

notify pgrst, 'reload schema';
