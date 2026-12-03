-- 0010 — Fix review posting. The build_reviews table had insert/update/
-- delete policies but NO select policy (reads were meant to go through
-- the public_reviews view only). Postgres upserts (INSERT ... ON CONFLICT
-- DO UPDATE) need to see the conflicting row, so posting a review failed
-- with an RLS error. Let users read their OWN review rows directly; other
-- people's reviews still only show through the public_reviews view.

drop policy if exists "reviews_select_own" on public.build_reviews;
create policy "reviews_select_own" on public.build_reviews
  for select to authenticated
  using (user_id = auth.uid());

grant select on public.build_reviews to authenticated;

notify pgrst, 'reload schema';
