// dispatch-build — Supabase Edge Function (Deno).
//
// Replaces the Vercel /api/builds/create endpoint: this project's Vercel
// serverless functions fail at invocation time (FUNCTION_INVOCATION_FAILED
// before any code runs, proven with a zero-dependency probe), while Supabase
// Edge Functions work (report-build is live). The logic mirrors the old
// endpoint exactly:
//   1. The caller's JWT is verified by the Supabase gateway (Verify JWT ON)
//      and the build row is read through RLS, so only the owner (or an
//      admin) can dispatch it.
//   2. The per-build token must match the stored report_token_hash.
//   3. Admin build switches (global + per-user) refuse the dispatch.
//   4. Short-lived signed URLs are created with the service role.
//   5. The GitHub Actions workflow is dispatched with GH_TOKEN, a function
//      secret (never exposed to the browser or the workflow).
//
// Required function secret: GH_TOKEN (fine-grained GitHub token with
// Actions: Read and write on the apk-forge repo). SUPABASE_URL,
// SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method !== "POST") return json(405, { error: "Method not allowed" });

    const { build_id, token, icon_path } = await req.json().catch(() => ({})) as {
      build_id?: string; token?: string; icon_path?: string | null;
    };
    if (!build_id || !token) return json(400, { error: "build_id and token are required." });

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Read the build as the caller (RLS: owner or admin only).
    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: build, error: buildError } = await userClient
      .from("builds").select("*, projects(original_file_path)").eq("id", build_id).single();
    if (buildError || !build) return json(404, { error: "Build not found." });
    if (build.report_token_hash !== (await sha256Hex(token))) {
      return json(403, { error: "Build token does not match." });
    }

    const admin = createClient(url, service);

    // Admin build switches — refuse before signing anything.
    try {
      const { data: globalRow } = await admin.from("system_settings")
        .select("setting_value").eq("setting_key", "builds_enabled_globally").single();
      if (globalRow?.setting_value === "false") {
        return json(403, {
          error: "Builds are temporarily stopped by the admin. Please try again later. / অ্যাডমিন সাময়িকভাবে APK তৈরি বন্ধ রেখেছেন। অনুগ্রহ করে পরে আবার চেষ্টা করুন।",
        });
      }
      const { data: limitRow } = await admin.from("usage_limits")
        .select("builds_enabled").eq("user_id", build.user_id).single();
      if (limitRow && limitRow.builds_enabled === false) {
        return json(403, {
          error: "Your APK building access is stopped — please contact the admin. / আপনার APK তৈরির সুবিধা বন্ধ আছে — অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।",
        });
      }
    } catch { /* settings unavailable — defaults apply (builds enabled) */ }

    const zipPath = (build.projects as { original_file_path?: string } | null)?.original_file_path;
    if (!zipPath) return json(400, { error: "The project has no uploaded ZIP." });
    const apkPath = `${build.user_id}/${build.id}.apk`;
    const aabPath = `${build.user_id}/${build.id}.aab`;
    // output_format exists after migration 0004; older rows simply lack it.
    const outputFormat = ["apk", "aab", "both"].includes(build.output_format) ? build.output_format : "apk";
    const wantsAab = outputFormat === "aab" || outputFormat === "both";

    const { data: zipUrl, error: zipErr } = await admin.storage.from("uploads").createSignedUrl(zipPath, 3600);
    if (zipErr || !zipUrl) return json(500, { error: "Could not sign the ZIP download URL." });
    const { data: apkUpload, error: apkErr } = await admin.storage.from("apks").createSignedUploadUrl(apkPath);
    if (apkErr || !apkUpload) return json(500, { error: "Could not sign the APK upload URL." });
    let aabUploadUrl = "";
    if (wantsAab) {
      const { data: aabUpload, error: aabErr } = await admin.storage.from("apks").createSignedUploadUrl(aabPath);
      if (aabErr || !aabUpload) return json(500, { error: "Could not sign the AAB upload URL." });
      aabUploadUrl = aabUpload.signedUrl;
    }
    // Live preview ZIP (compiled web app) — bucket exists after migration
    // 0008; if signing fails (migration not run yet) the build simply goes
    // ahead without a preview instead of failing.
    const previewPath = `${build.user_id}/${build.id}.zip`;
    let previewUploadUrl = "";
    const { data: previewUpload } = await admin.storage.from("previews").createSignedUploadUrl(previewPath);
    if (previewUpload) previewUploadUrl = previewUpload.signedUrl;

    let iconUrl = "";
    if (icon_path) {
      const { data } = await admin.storage.from("uploads").createSignedUrl(icon_path, 3600);
      iconUrl = data?.signedUrl ?? "";
    }

    const ghToken = Deno.env.get("GH_TOKEN");
    const ghOwner = Deno.env.get("GH_OWNER") ?? "asharalo409";
    const ghRepo = Deno.env.get("GH_REPO") ?? "apk-forge";
    if (!ghToken) {
      return json(200, {
        build_id, dispatched: false,
        message: "Build queued. The GH_TOKEN secret is not set on the dispatch-build function yet.",
      });
    }

    const legacyInputs = {
      build_id: build.id,
      zip_signed_url: zipUrl.signedUrl,
      apk_upload_signed_url: apkUpload.signedUrl,
      apk_storage_path: apkPath,
      build_token: token,
      app_name: build.app_name || "My App",
      package_name: build.package_name || "com.apkforge.app",
      build_type: build.build_type || "debug",
      icon_signed_url: iconUrl,
    };
    const dispatchInputs = {
      ...legacyInputs,
      output_format: outputFormat,
      aab_upload_signed_url: aabUploadUrl,
      aab_storage_path: wantsAab ? aabPath : "",
      preview_upload_signed_url: previewUploadUrl,
      preview_storage_path: previewUploadUrl ? previewPath : "",
    };

    const dispatchUrl = `https://api.github.com/repos/${ghOwner}/${ghRepo}/actions/workflows/apk-build.yml/dispatches`;
    const dispatchHeaders = {
      Authorization: `Bearer ${ghToken}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    };
    let dispatch = await fetch(dispatchUrl, {
      method: "POST",
      headers: dispatchHeaders,
      body: JSON.stringify({ ref: "main", inputs: dispatchInputs }),
    });

    // Safety net: a workflow file that does not yet declare the AAB inputs
    // makes GitHub reject the dispatch outright (422). Retry once with the
    // legacy input set so ordinary APK builds keep working even if the
    // workflow update has not been applied yet.
    if (!dispatch.ok && wantsAab) {
      const firstText = await dispatch.text();
      console.warn(`Full-input dispatch failed (${dispatch.status}), retrying legacy inputs: ${firstText.slice(0, 200)}`);
      dispatch = await fetch(dispatchUrl, {
        method: "POST",
        headers: dispatchHeaders,
        body: JSON.stringify({ ref: "main", inputs: legacyInputs }),
      });
    }

    if (!dispatch.ok) {
      const text = await dispatch.text();
      return json(502, {
        build_id, dispatched: false,
        error: `GitHub rejected the dispatch (${dispatch.status}). The build remains queued. Details: ${text.slice(0, 300)}`,
      });
    }

    await admin.from("build_logs").insert({
      build_id: build.id, log_level: "info",
      message: "Build dispatched to the GitHub Actions runner.",
    });

    return json(200, { build_id, dispatched: true, message: "Build dispatched to GitHub Actions." });
  } catch (e) {
    return json(500, { error: `Internal error: ${e instanceof Error ? e.message : String(e)}` });
  }
});
