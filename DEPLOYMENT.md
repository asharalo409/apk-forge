# APK Forge — Beginner Deployment Guide

Follow the steps in order. Everything is free. You do **not** need to know
programming — just copy, paste, and click where this guide says.

সব ধাপ একে একে করুন — সবকিছু ফ্রি।

---

## Step 1 — Create the Supabase project (database + login + storage)

1. Go to https://supabase.com and sign up / sign in.
2. Click **New project**, give it a name (e.g. `apk-forge`), choose a region
   close to you, and set a database password (save it somewhere safe).
3. Wait until the project is ready.
4. Open **SQL Editor → New query**, paste the **entire** content of
   `supabase/migrations/0001_init.sql`, and click **Run**.
   This creates all tables, security rules, the two private storage buckets
   (`uploads`, `apks`) and the default settings.
5. Run `supabase/migrations/0002_admin_controls.sql` the same way. This adds
   the admin controls: a per-user build on/off switch, a global build
   on/off switch, and the `admin_email` setting used in Step 4.
6. (Optional) Run `supabase/seed.sql` the same way.
6. Open **Project Settings → API** and copy two values:
   - **Project URL** (looks like `https://xxxx.supabase.co`)
   - **anon public** key
   - Also copy the **service_role** key — keep it secret, you will paste it
     only into server settings in Step 3, never into the website code.

### Enable Google login (optional)
**Authentication → Providers → Google** → enable and paste a Google OAuth
client ID/secret from https://console.cloud.google.com (free). Email login
works without this step.

### Deploy the report function
If you use the Supabase CLI:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase functions deploy report-build
```

No CLI? You can create the function in the Supabase dashboard
(**Edge Functions → New function**, name it `report-build`) and paste the
content of `supabase/functions/report-build/index.ts`.

---

## Step 2 — Put the code on GitHub

1. Create a new **private** repository on https://github.com (do not upload
   users' ZIPs to GitHub — this repo only holds the APK Forge code).
2. Upload/push this whole `apk-forge` folder to it.
3. In the repo: **Settings → Secrets and variables → Actions → New secret**
   - Name: `REPORT_URL`
   - Value: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/report-build`

---

## Step 3 — Deploy the website on Vercel

1. Go to https://vercel.com, sign in with GitHub, **Add New → Project**, and
   import your repository.
2. Set **Root Directory** to `apps/web`.
3. Add these **Environment Variables**:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon key
   - `SUPABASE_URL` = same Project URL
   - `SUPABASE_ANON_KEY` = same anon key
   - `SUPABASE_SERVICE_ROLE_KEY` = the service_role key (server only)
   - `GITHUB_TOKEN` = a fine-grained GitHub token with **Actions: write**
     permission on your repo (GitHub → Settings → Developer settings →
     Personal access tokens). This lets the website start builds.
   - `GITHUB_OWNER` = your GitHub username
   - `GITHUB_REPO` = your repository name
   - `GITHUB_WORKFLOW` = `apk-build.yml`
   - `WORKER_SHARED_SECRET` = any long random text (only needed for the
     optional Docker worker)
4. Click **Deploy**. Your site is live.

> Vercel Hobby is for personal/non-commercial use. The Android compilation
> never runs on Vercel — it runs on GitHub Actions.

---

## Step 4 — Make yourself the admin

**Easiest way (automatic):** before you sign up on your own site, set your
email as the admin email in Supabase **SQL Editor**:

```sql
update public.system_settings set setting_value = 'your-email@example.com'
where setting_key = 'admin_email';
```

Then sign up on your site with exactly that email — your account is created
as **admin** automatically (migration `0002_admin_controls.sql`).

**Manual fallback:** if you already signed up, promote the account directly:

```sql
update public.profiles set role = 'admin' where email = 'your-email@example.com';
```

### What the admin can do (Admin page)

- **Stop or allow APK building for one user** — a switch next to each user
  in the Users table. A stopped user sees a clear message ("Your APK building
  access is stopped — please contact the admin" / "আপনার APK তৈরির সুবিধা বন্ধ
  আছে") and the server refuses the build too.
- **Change a user's daily build limit.**
- **Promote / demote** other admins (with a confirmation).
- **Stop ALL builds** with the global "APK building for everyone" switch.
- **Edit platform settings**: max ZIP size, guest/user daily builds, APK
  expiry days, and the admin email.

Regular users only ever see their own data: their Dashboard shows their own
stats plus a **My Settings** section (display name, daily limit, and whether
their building is enabled).

---

## Step 5 — Test the whole flow

1. Open your site, create an account, go to **Builder**.
2. Upload a small ZIP — for example a folder with one `index.html` file,
   zipped. You should see "Project detected successfully".
3. Press **Build APK** and watch the Build Console.
4. When it finishes, download the APK from the **Download Center** and
   install it on an Android phone.

If the build stays "queued", check: the `REPORT_URL` secret exists, the
`GITHUB_*` variables are set on Vercel, and the workflow file is on the
`main` branch.

---

## Optional — dedicated Docker worker (later)

When GitHub's free minutes are not enough, run the worker on any Linux
machine (even an old laptop):

```bash
cd worker
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY \
docker compose up -d --build
```

It polls for queued builds and runs exactly the same pipeline.

---

## Costs

$0 — Vercel Hobby + Supabase Free + GitHub Free/Actions free minutes.
No credit card is required for any step above.
