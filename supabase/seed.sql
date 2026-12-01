-- APK Forge — optional seed data (safe defaults only; no user accounts).
-- The migration already inserts system_settings; this file adds the default
-- GitHub Actions worker record so the Admin dashboard has something to show
-- before the first real heartbeat arrives.
insert into public.build_workers (worker_name, status, active_jobs)
values ('github-actions', 'offline', 0)
on conflict (worker_name) do nothing;
