-- 0013: public-build reports (gallery moderation)
-- Signed-in users can report a public build; only admins can read/manage reports.
-- Admin can resolve a report, or take the build down (make it private) and resolve it.

create table if not exists public.build_reports (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('malware', 'inappropriate', 'copied', 'other')),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.build_reports enable row level security;

drop policy if exists "users can report public builds" on public.build_reports;
create policy "users can report public builds" on public.build_reports
  for insert to authenticated with check (auth.uid() = reporter_id);

drop policy if exists "admins can read reports" on public.build_reports;
create policy "admins can read reports" on public.build_reports
  for select to authenticated using (public.is_admin());

drop policy if exists "admins can update reports" on public.build_reports;
create policy "admins can update reports" on public.build_reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins can delete reports" on public.build_reports;
create policy "admins can delete reports" on public.build_reports
  for delete to authenticated using (public.is_admin());

create index if not exists build_reports_build_idx on public.build_reports (build_id);
create index if not exists build_reports_status_idx on public.build_reports (status);
