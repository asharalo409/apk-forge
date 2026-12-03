-- 0011 — Guests (no account) may RUN previews of public builds and read
-- reviews; only downloads stay signed-in only (owner's ask 2026-12-03).
-- Reviews were already readable anonymously via the public_reviews view
-- (0006). This adds the matching anonymous SELECT policy on the previews
-- bucket, restricted to files belonging to public builds.
--
-- CORRECTED 2026-12-03 evening: the first version checked the builds
-- TABLE inside the policy, but anon cannot read builds at all (RLS hides
-- every row), so the EXISTS check always failed and guests still got
-- "Object not found". The check must go through the public_builds VIEW,
-- which is granted to anon and only contains public builds.

drop policy if exists "previews_select_public_anon" on storage.objects;
create policy "previews_select_public_anon" on storage.objects
  for select to anon
  using (
    bucket_id = 'previews' and exists (
      select 1 from public.public_builds b
      where b.preview_file_path = storage.objects.name
    )
  );

notify pgrst, 'reload schema';
