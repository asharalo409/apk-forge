// POST /api/builds/create
// Body: { build_id, token, icon_path? }
// The build row itself is created by the browser (RLS-checked insert). This
// endpoint then:
//   1. Verifies the caller owns the build and that `token` matches the
//      stored report_token_hash.
//   2. Creates short-lived signed URLs: download for the project ZIP,
//      upload for the finished APK (service-role, server-side only).
//   3. Dispatches the GitHub Actions workflow when GITHUB_* env vars are
//      configured. If they are not, the build honestly stays "queued"
//      (the Docker worker can pick it up) and the response says so.
import {
  adminClient, bodyOf, isBackendConfigured, methodGuard, requireUser, sha256Hex,
  type ApiRequest, type ApiResponse,
} from "../_lib";

interface Body { build_id?: string; token?: string; icon_path?: string }

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    await handleCreate(req, res);
  } catch (e) {
    // Never return a bare 500: the caller needs the real reason.
    try {
      res.status(500).json({ error: `Internal error: ${e instanceof Error ? e.message : String(e)}` });
    } catch { /* response already sent */ }
  }
}

async function handleCreate(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "POST")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;

  const { build_id, token, icon_path } = bodyOf<Body>(req);
  if (!build_id || !token) return res.status(400).json({ error: "build_id and token are required." });

  // RLS ensures this select only succeeds for the owner (or an admin).
  const { data: build, error: buildError } = await auth.client
    .from("builds").select("*, projects(original_file_path)").eq("id", build_id).single();
  if (buildError || !build) return res.status(404).json({ error: "Build not found." });
  if (build.report_token_hash !== sha256Hex(token)) {
    return res.status(403).json({ error: "Build token does not match." });
  }

  const zipPath = (build.projects as { original_file_path?: string } | null)?.original_file_path;
  if (!zipPath) return res.status(400).json({ error: "The project has no uploaded ZIP." });

  const admin = adminClient();

  // Admin build switches (migration 0002_admin_controls.sql). Refuse BEFORE
  // signing any URL or dispatching when the admin has stopped builds —
  // globally (system_settings.builds_enabled_globally = 'false') or for this
  // user (usage_limits.builds_enabled = false). If the settings/columns do
  // not exist yet (migration not applied), the defaults apply: enabled.
  try {
    const { data: globalRow } = await admin.from("system_settings")
      .select("setting_value").eq("setting_key", "builds_enabled_globally").single();
    if (globalRow?.setting_value === "false") {
      return res.status(403).json({
        error: "Builds are temporarily stopped by the admin. Please try again later. / অ্যাডমিন সাময়িকভাবে APK তৈরি বন্ধ রেখেছেন। অনুগ্রহ করে পরে আবার চেষ্টা করুন।",
      });
    }
    const { data: limitRow } = await admin.from("usage_limits")
      .select("builds_enabled").eq("user_id", build.user_id).single();
    if (limitRow && limitRow.builds_enabled === false) {
      return res.status(403).json({
        error: "Your APK building access is stopped — please contact the admin. / আপনার APK তৈরির সুবিধা বন্ধ আছে — অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।",
      });
    }
  } catch { /* settings unavailable — defaults apply (builds enabled) */ }
  const apkPath = `${build.user_id}/${build.id}.apk`;

  const { data: zipUrl, error: zipErr } = await admin.storage.from("uploads").createSignedUrl(zipPath, 3600);
  if (zipErr || !zipUrl) return res.status(500).json({ error: "Could not sign the ZIP download URL." });
  const { data: apkUpload, error: apkErr } = await admin.storage.from("apks").createSignedUploadUrl(apkPath);
  if (apkErr || !apkUpload) return res.status(500).json({ error: "Could not sign the APK upload URL." });

  let iconUrl = "";
  if (icon_path) {
    const { data } = await admin.storage.from("uploads").createSignedUrl(icon_path, 3600);
    iconUrl = data?.signedUrl ?? "";
  }

  const ghToken = process.env.GITHUB_TOKEN;
  const ghOwner = process.env.GITHUB_OWNER;
  const ghRepo = process.env.GITHUB_REPO;
  const ghWorkflow = process.env.GITHUB_WORKFLOW || "apk-build.yml";

  if (!ghToken || !ghOwner || !ghRepo) {
    return res.status(200).json({
      build_id, dispatched: false,
      message: "Build queued. GitHub dispatch is not configured on the server (GITHUB_TOKEN/GITHUB_OWNER/GITHUB_REPO), so the build will start when the Docker worker or a manual workflow dispatch picks it up.",
    });
  }

  const dispatch = await fetch(
    `https://api.github.com/repos/${ghOwner}/${ghRepo}/actions/workflows/${ghWorkflow}/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: process.env.GITHUB_REF || "main",
        inputs: {
          build_id: build.id,
          zip_signed_url: zipUrl.signedUrl,
          apk_upload_signed_url: apkUpload.signedUrl,
          apk_storage_path: apkPath,
          build_token: token,
          app_name: build.app_name || "My App",
          package_name: build.package_name || "com.apkforge.app",
          build_type: build.build_type || "debug",
          icon_signed_url: iconUrl,
        },
      }),
    },
  );

  if (!dispatch.ok) {
    const text = await dispatch.text();
    return res.status(502).json({
      build_id, dispatched: false,
      error: `GitHub rejected the dispatch (${dispatch.status}). The build remains queued. Details: ${text.slice(0, 300)}`,
    });
  }

  await auth.client.from("build_logs").insert({
    build_id: build.id, log_level: "info",
    message: "Build dispatched to the GitHub Actions runner.",
  }).then(() => undefined, () => undefined); // logs are best-effort here; the runner reports real progress

  return res.status(200).json({ build_id, dispatched: true, message: "Build dispatched to GitHub Actions." });
}
