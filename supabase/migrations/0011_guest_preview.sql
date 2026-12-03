-- 0011 — Guests (no account) may RUN previews of public builds and read
-- reviews; only downloads stay signed-in only (owner's ask 2026-12-03).
-- Reviews were already readable anonymously via the public_reviews view
-- (0006). This adds the matching anonymous SELECT policy on the previews
-- bucket, restricted to files belonging to public builds — the same rule
-- 0009 gave signed-in users. Guest preview runs use the restricted
-- sandbox in the app (no allow-same-origin), as for other people's apps.

drop policy if exists "previews_select_public_anon" on storage.objects;
create policy "previews_select_public_anon" on storage.objects
  for select to anon
  using (
    bucket_id = 'previews' and exists (
      select 1 from public.builds b
      where b.preview_file_path = storage.objects.name and b.is_public = true
    )
  );

notify pgrst, 'reload schema';
