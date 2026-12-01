# APK Forge — Turn Your ZIP Into An Android App

**Upload your project ZIP. APK Forge will automatically detect, prepare, build and generate your Android APK.**

একদম সহজ: ZIP আপলোড করুন → সিস্টেম নিজে প্রজেক্ট চিনবে → APK তৈরি হবে → ডাউনলোড করুন।
কোনো প্রোগ্রামিং জানার দরকার নেই।

APK Forge is a zero-budget, production-shaped platform that converts uploaded
project ZIPs into genuine Android APKs:

- **Web projects** (static HTML, React, Vite, Capacitor) are built and wrapped
  with **Capacitor**, then compiled with the Android SDK + Gradle.
- **Native Android projects** (Java/Kotlin, Android Studio, Gradle) are
  compiled with their own Gradle wrapper.
- Detection is automatic and multi-indicator (index.html, package.json, Vite
  config, settings.gradle, AndroidManifest.xml, …). Unsupported ZIPs get a
  clear explanation — **results are never faked**.

## Architecture ($0 infrastructure)

| Part | Technology | Cost |
|---|---|---|
| Frontend + API | React + TypeScript + Vite + Tailwind, on Vercel Hobby | Free |
| Database / Auth / Storage | Supabase Free (PostgreSQL, Auth, private buckets) | Free |
| Build runner (MVP) | **GitHub Actions** (`workflow_dispatch`) | Free minutes |
| Build runner (later) | Optional Docker worker in `worker/` | Any spare machine |

```
apps/web/            React frontend + Vercel-style API handlers (api/)
supabase/
  migrations/        0001_init.sql — all tables, RLS, storage buckets
  functions/         report-build Edge Function (per-build token reporting)
scripts/             detect.mjs · build-web.mjs · build-native.sh · report.mjs
.github/workflows/   apk-build.yml — the zero-budget build pipeline
worker/              Optional dedicated Docker build worker (same scripts)
```

## How a build flows

1. The user signs in, uploads a ZIP in the Builder. The browser shows an
   instant detection preview (JSZip file listing) and uploads the ZIP to the
   **private** `uploads` Supabase bucket.
2. A `projects` row and a `builds` row are created (RLS: owner only). A random
   per-build token is generated; only its SHA-256 hash is stored.
3. `POST /api/builds/create` verifies ownership + token, creates short-lived
   signed URLs (ZIP download, APK upload), and dispatches the GitHub Actions
   workflow. If dispatch is not configured, the build stays **queued** for the
   Docker worker — the UI always shows the real status.
4. The workflow downloads the ZIP via the signed URL, extracts it safely
   (path-traversal + zip-bomb guards), runs `scripts/detect.mjs`, builds with
   Capacitor or Gradle, validates the APK (exists, size, contains
   AndroidManifest.xml, aapt when available), computes SHA-256, uploads the
   APK through the signed upload URL, and reports every stage through the
   `report-build` Edge Function using the per-build token.
5. The Build Console polls Supabase and shows real progress + logs. The
   Download Center enables the download button **only** when a real
   `apk_file_path` exists, and serves a short-lived signed URL / QR code.

## Security model

- The **service-role key never leaves the server**: it exists only in the API
  environment, the Edge Function, and the trusted Docker worker. The browser
  uses the anon key + Row Level Security; users can only see their own rows.
- Build runners that execute **untrusted user code never hold the
  service-role key**. GitHub Actions reports status through the Edge Function
  with a single-build token (hash stored in `builds.report_token_hash`); a
  leaked token can only affect its own build.
- Uploaded ZIPs are extracted with traversal/bomb protection, built in
  ephemeral environments with timeouts, and deleted afterwards (ZIPs after 2
  days, APKs after 7 days by default settings).
- Guest mode is a **local-only preview** (detection on your own device). Real
  builds require a free account so files stay private and owned — guest build
  limits (`guest_daily_builds`) apply to the free tier via `usage_limits`.

## Quick start (development)

```bash
cd apps/web
cp .env.example .env        # fill in your Supabase URL + anon key
npm install
npm run dev
```

Without Supabase variables the app still runs and clearly shows a
"Supabase is not configured" setup state — nothing is faked.

## Setup (production)

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full beginner-friendly guide:
Supabase project + migration, Edge Function deploy, Vercel deploy, GitHub
Actions secret, and how to make yourself admin.

## Admin & user controls

Migration `0002_admin_controls.sql` adds the owner controls:

- **Admin bootstrap** — set the `admin_email` system setting to the owner's
  email before signup and that account is created with `role = 'admin'`
  automatically. Manual fallback:
  `update public.profiles set role = 'admin' where email = '<owner email>';`
- **Per-user build switch** — `usage_limits.builds_enabled`. Admins toggle it
  per user in the Admin page's Users table, along with each user's daily
  build limit and role (promote/demote, with confirmation).
- **Global build switch** — `system_settings.builds_enabled_globally`, plus
  editable settings (max ZIP size, guest/user daily builds, APK expiry).
- **Enforcement is double-sided** — the Builder checks the switches in the
  browser *and* `POST /api/builds/create` refuses with a clear Bangla +
  English message when builds are stopped globally or for that user.
- **Users see only themselves** — the Dashboard shows the signed-in user's
  own stats and a "My Settings" section (display name, their daily limit,
  and whether their building is enabled). RLS keeps every other user's data
  invisible.

## Honest limitations

- GitHub Actions is an **experimental free runner**, not a guaranteed
  production worker for unrestricted public uploads. Free minutes are
  limited; builds queue fairly. The `worker/` Docker service can replace it
  later without any redesign — it runs the same `scripts/`.
- Release APKs are unsigned unless you add your own signing key
  configuration; debug APKs install on any Android phone.
- Some projects cannot become APKs (e.g. a ZIP with no buildable app, or a
  web project that never produces a static `index.html`). APK Forge explains
  exactly what is missing instead of pretending.

## License

MIT — free to use, learn from, and modify.
