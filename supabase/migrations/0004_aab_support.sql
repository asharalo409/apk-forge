-- APK Forge — migration 0004: AAB (Android App Bundle) support.
-- A build can now produce an APK, an AAB (the format Google Play requires
-- for uploads), or both. The chosen format is stored on the build row, and
-- the finished AAB gets its own path/size/checksum columns, mirroring the
-- APK ones. The AAB file itself lives in the same private `apks` bucket.
alter table public.builds
  add column if not exists output_format text not null default 'apk'
    check (output_format in ('apk', 'aab', 'both'));
alter table public.builds add column if not exists aab_file_path text;
alter table public.builds add column if not exists aab_size bigint;
alter table public.builds add column if not exists aab_checksum text;
