-- ============================================================================
-- APK Forge — 0002_admin_controls.sql
-- Admin & user controls:
--   1. Per-user build switch (usage_limits.builds_enabled)
--   2. Global build switch + admin bootstrap email (system_settings)
--   3. handle_new_user() promotes the owner automatically when the signup
--      email matches system_settings.admin_email
--   4. Admin write policies for profiles (role changes) and system_settings
--      inserts (upserts from the Admin page)
-- Run AFTER 0001_init.sql. Safe to run once; re-running is harmless.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Per-user build switch. Default true = existing users keep building.
-- ---------------------------------------------------------------------------
alter table public.usage_limits
  add column if not exists builds_enabled boolean not null default true;

-- ---------------------------------------------------------------------------
-- 2. Global settings: platform-wide build switch + admin bootstrap email.
--    Set admin_email to the owner's email BEFORE the owner signs up, e.g.:
--      update public.system_settings
--        set setting_value = 'owner@example.com'
--        where setting_key = 'admin_email';
-- ---------------------------------------------------------------------------
insert into public.system_settings (setting_key, setting_value) values
  ('builds_enabled_globally', 'true'),
  ('admin_email', '')
on conflict (setting_key) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Signup trigger: auto-admin for the configured owner email.
--    The comparison is case-insensitive and ignores an empty admin_email.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  admin_email_setting text;
  user_role text := 'user';
begin
  select setting_value into admin_email_setting
  from public.system_settings
  where setting_key = 'admin_email';

  if admin_email_setting is not null
     and length(trim(admin_email_setting)) > 0
     and lower(trim(admin_email_setting)) = lower(new.email) then
    user_role := 'admin';
  end if;

  insert into public.profiles (id, email, display_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    user_role
  )
  on conflict (id) do nothing;

  insert into public.usage_limits (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Admin write policies.
--    0001 already gives admins UPDATE on usage_limits and system_settings.
--    profiles_update_own only lets a user edit their own row while keeping
--    role = 'user', so admins need their own policy to promote/demote.
--    Policies are permissive (OR-ed), so this does not weaken the own-row
--    policy — it only adds admin access.
-- ---------------------------------------------------------------------------
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- The Admin page saves settings with upsert, which also needs an INSERT
-- policy for admins (updates of existing keys are covered by 0001).
create policy "system_settings_insert_admin" on public.system_settings
  for insert with check (public.is_admin());

-- ============================================================================
-- Manual fallback (unchanged from 0001): if the owner already signed up
-- before admin_email was configured, promote them directly:
--
--   update public.profiles set role = 'admin' where email = '<owner email>';
-- ============================================================================
