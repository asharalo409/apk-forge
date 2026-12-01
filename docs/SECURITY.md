# APK Forge — Security Notes

## Keys and where they may live

| Key | Browser | API server | Edge Function | Docker worker | GitHub Actions |
|---|---|---|---|---|---|
| Supabase anon key | ✅ (RLS protects data) | ✅ | — | — | ❌ |
| Supabase service-role key | ❌ NEVER | ✅ | ✅ (injected by Supabase) | ✅ | ❌ NEVER |
| Per-build token | created in browser, sent once to API | verifies hash | verifies hash | — | ✅ (single build only) |
| GitHub token (dispatch) | ❌ | ✅ | — | — | — |

## Rules enforced by the code

- Every table has Row Level Security; users can only read/write their own
  `projects`, `builds`, `build_logs`, `profiles`, `usage_limits`.
- Storage buckets `uploads` and `apks` are **private**; object paths start
  with the owner's user id and storage policies check it. Downloads use
  signed URLs that expire in 10 minutes.
- A build's `apk_file_path` can only be recorded together with
  `status = 'completed'` (enforced in the report-build Edge Function), and
  the Download API returns 404 for anything else — a download can never be
  offered for an APK that does not exist.
- ZIP extraction (workflow + worker) rejects path traversal (`../`) and
  archives expanding beyond 2 GB, runs in ephemeral environments with a
  30-minute timeout, and deletes the working directory afterwards.
- Uploaded code is never executed on the API/web server.
- Logs never contain passwords, tokens, or private keys; the per-build
  token is stored only as a SHA-256 hash.
- Release signing keys are **not** collected by the default flow. If you add
  signing later, store keys encrypted server-side and never in the repo.
