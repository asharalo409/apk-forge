-- ============================================================================
-- APK Forge — 0001_init.sql
-- Complete database schema: profiles, projects, builds, build_logs,
-- build_workers, usage_limits, system_settings + RLS + private storage.
-- Safe to run once on a fresh Supabase project (SQL Editor or supabase CLI).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helper: updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Helper: is the current user an admin?
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================================
-- profiles
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row when a user signs up (email or Google OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.usage_limits (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- projects
-- ============================================================================
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_name text not null,
  original_file_path text,               -- path inside the private `uploads` bucket
  detected_type text check (detected_type in ('static', 'react', 'vite', 'native-android', 'hybrid', 'unknown')),
  detected_framework text,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'detected', 'queued', 'building', 'completed', 'failed', 'unsupported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id);
create index projects_created_at_idx on public.projects (created_at desc);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ============================================================================
-- builds
-- ============================================================================
create table public.builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued', 'uploading', 'inspecting', 'detecting', 'preparing',
                      'installing', 'compiling', 'generating', 'validating',
                      'storing', 'completed', 'failed', 'cancelled', 'unsupported')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  app_name text,
  package_name text,
  version_name text not null default '1.0.0',
  version_code integer not null default 1,
  build_type text not null default 'debug' check (build_type in ('debug', 'release')),
  apk_file_path text,                    -- path inside the private `apks` bucket; NULL until a real APK exists
  apk_size bigint,
  checksum text,                         -- SHA-256 of the APK
  error_message text,
  report_token_hash text,                -- SHA-256 hash of the per-build token used by the build runner / Edge Function
  worker_name text,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index builds_user_id_idx on public.builds (user_id);
create index builds_project_id_idx on public.builds (project_id);
create index builds_status_idx on public.builds (status);
create index builds_created_at_idx on public.builds (created_at desc);

create trigger builds_set_updated_at
  before update on public.builds
  for each row execute function public.set_updated_at();

-- ============================================================================
-- build_logs
-- ============================================================================
create table public.build_logs (
  id bigint generated always as identity primary key,
  build_id uuid not null references public.builds (id) on delete cascade,
  log_level text not null default 'info' check (log_level in ('info', 'warn', 'error', 'success')),
  message text not null,
  created_at timestamptz not null default now()
);

create index build_logs_build_id_idx on public.build_logs (build_id, created_at);

-- ============================================================================
-- build_workers
-- ============================================================================
create table public.build_workers (
  id uuid primary key default gen_random_uuid(),
  worker_name text not null unique,
  status text not null default 'offline' check (status in ('online', 'busy', 'offline')),
  active_jobs integer not null default 0,
  last_heartbeat timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger build_workers_set_updated_at
  before update on public.build_workers
  for each row execute function public.set_updated_at();

-- ============================================================================
-- usage_limits
-- ============================================================================
create table public.usage_limits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  daily_build_limit integer not null default 5,
  daily_upload_limit integer not null default 10,
  builds_used_today integer not null default 0,
  usage_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger usage_limits_set_updated_at
  before update on public.usage_limits
  for each row execute function public.set_updated_at();

-- ============================================================================
-- system_settings
-- ============================================================================
create table public.system_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger system_settings_set_updated_at
  before update on public.system_settings
  for each row execute function public.set_updated_at();

insert into public.system_settings (setting_key, setting_value) values
  ('max_zip_size_mb', '100'),
  ('guest_daily_builds', '2'),
  ('user_daily_builds', '5'),
  ('apk_expiry_days', '7'),
  ('zip_expiry_days', '2'),
  ('build_timeout_minutes', '30'),
  ('platform_name', 'APK Forge')
on conflict (setting_key) do nothing;

-- ============================================================================
-- Row Level Security — users only ever see their own data; admins see all.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.builds enable row level security;
alter table public.build_logs enable row level security;
alter table public.build_workers enable row level security;
alter table public.usage_limits enable row level security;
alter table public.system_settings enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id and role = 'user');

-- projects
create policy "projects_select_own_or_admin" on public.projects
  for select using (auth.uid() = user_id or public.is_admin());
create policy "projects_insert_own" on public.projects
  for insert with check (auth.uid() = user_id);
create policy "projects_update_own" on public.projects
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
create policy "projects_delete_own" on public.projects
  for delete using (auth.uid() = user_id or public.is_admin());

-- builds
create policy "builds_select_own_or_admin" on public.builds
  for select using (auth.uid() = user_id or public.is_admin());
create policy "builds_insert_own" on public.builds
  for insert with check (auth.uid() = user_id);
create policy "builds_update_own_or_admin" on public.builds
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
create policy "builds_delete_own" on public.builds
  for delete using (auth.uid() = user_id or public.is_admin());

-- build_logs (readable by the build owner; written by the Edge Function / worker)
create policy "build_logs_select_own_or_admin" on public.build_logs
  for select using (
    exists (select 1 from public.builds b where b.id = build_id and (b.user_id = auth.uid() or public.is_admin()))
  );

-- build_workers (status is readable by signed-in users; writes are service-role only)
create policy "build_workers_select_authenticated" on public.build_workers
  for select using (auth.role() = 'authenticated');

-- usage_limits
create policy "usage_limits_select_own_or_admin" on public.usage_limits
  for select using (auth.uid() = user_id or public.is_admin());
create policy "usage_limits_update_admin" on public.usage_limits
  for update using (public.is_admin()) with check (public.is_admin());

-- system_settings (readable by signed-in users; writable by admins only)
create policy "system_settings_select_authenticated" on public.system_settings
  for select using (auth.role() = 'authenticated');
create policy "system_settings_update_admin" on public.system_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- Storage — two PRIVATE buckets: `uploads` (user ZIPs) and `apks` (results).
-- Files are stored under "<user_id>/..." so policies can check the owner.
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false), ('apks', 'apks', false)
on conflict (id) do nothing;

create policy "uploads_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'uploads' and auth.uid()::text = (storage.foldername(name))[1]
  );
create policy "uploads_select_own_or_admin" on storage.objects
  for select using (
    bucket_id = 'uploads' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );
create policy "uploads_delete_own" on storage.objects
  for delete using (
    bucket_id = 'uploads' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "apks_select_own_or_admin" on storage.objects
  for select using (
    bucket_id = 'apks' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );
create policy "apks_delete_own" on storage.objects
  for delete using (
    bucket_id = 'apks' and auth.uid()::text = (storage.foldername(name))[1]
  );
