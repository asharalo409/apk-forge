// APK Forge — report-build Edge Function
// ----------------------------------------------------------------------------
// The build runner (GitHub Actions or the Docker worker) uses this function to
// report progress, logs and the final result for ONE build.
//
// Security model:
//  - The runner NEVER receives the Supabase service-role key while it executes
//    untrusted user code.
//  - When a build is created, the API generates a random per-build token and
//    stores only its SHA-256 hash in builds.report_token_hash.
//  - The runner sends the raw token in the `x-build-token` header. This
//    function hashes it, compares it with the stored hash, and only then uses
//    its own service-role client (which lives only inside Supabase) to update
//    that single build row and append log lines.
//  - A leaked token can only affect its own build, and only until the build
//    reaches a terminal state.
//
// Deploy:  supabase functions deploy report-build
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase
//          automatically for Edge Functions.
// ----------------------------------------------------------------------------

import { createClient } from "jsr:@supabase/supabase-js@2";

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const TERMINAL = ["completed", "failed", "cancelled", "unsupported"];
const ALLOWED_STATUS = [
  "queued", "uploading", "inspecting", "detecting", "preparing", "installing",
  "compiling", "generating", "validating", "storing",
  ...TERMINAL,
];

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const token = req.headers.get("x-build-token");
  if (!token) {
    return new Response(JSON.stringify({ error: "Missing x-build-token header" }), { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400 });
  }

  const buildId = body.build_id as string | undefined;
  if (!buildId) {
    return new Response(JSON.stringify({ error: "build_id is required" }), { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: build, error: fetchError } = await supabase
    .from("builds")
    .select("id, status, report_token_hash")
    .eq("id", buildId)
    .single();

  if (fetchError || !build) {
    return new Response(JSON.stringify({ error: "Build not found" }), { status: 404 });
  }

  const tokenHash = await sha256Hex(token);
  if (!build.report_token_hash || tokenHash !== build.report_token_hash) {
    return new Response(JSON.stringify({ error: "Invalid build token" }), { status: 403 });
  }

  if (TERMINAL.includes(build.status)) {
    return new Response(JSON.stringify({ error: "Build already finished" }), { status: 409 });
  }

  // Append log lines first (logs are immutable history).
  const logs = Array.isArray(body.logs) ? body.logs : [];
  for (const entry of logs.slice(0, 100)) {
    const level = ["info", "warn", "error", "success"].includes(entry?.level) ? entry.level : "info";
    const message = String(entry?.message ?? "").slice(0, 2000);
    if (message) {
      await supabase.from("build_logs").insert({ build_id: buildId, log_level: level, message });
    }
  }

  const update: Record<string, unknown> = {};
  if (typeof body.status === "string" && ALLOWED_STATUS.includes(body.status)) {
    update.status = body.status;
    if (body.status !== "queued" && !body.started_at) update.started_at = new Date().toISOString();
    if (TERMINAL.includes(body.status)) update.completed_at = new Date().toISOString();
  }
  if (typeof body.progress === "number") {
    update.progress = Math.max(0, Math.min(100, Math.round(body.progress)));
  }
  if (typeof body.error_message === "string") update.error_message = body.error_message.slice(0, 2000);
  if (typeof body.apk_file_path === "string") update.apk_file_path = body.apk_file_path;
  if (typeof body.apk_size === "number") update.apk_size = body.apk_size;
  if (typeof body.checksum === "string") update.checksum = body.checksum;
  if (typeof body.aab_file_path === "string") update.aab_file_path = body.aab_file_path;
  if (typeof body.aab_size === "number") update.aab_size = body.aab_size;
  if (typeof body.aab_checksum === "string") update.aab_checksum = body.aab_checksum;
  if (typeof body.preview_file_path === "string") update.preview_file_path = body.preview_file_path;
  if (typeof body.preview_size === "number") update.preview_size = body.preview_size;
  if (typeof body.worker_name === "string") update.worker_name = body.worker_name.slice(0, 80);

  // An artifact path may only be recorded together with a completed status,
  // so the UI can never offer a download for a build that did not really finish.
  if ((update.apk_file_path || update.aab_file_path) && update.status !== "completed") {
    return new Response(JSON.stringify({ error: "artifact paths require status=completed" }), { status: 400 });
  }

  if (Object.keys(update).length > 0) {
    const { error: updateError } = await supabase.from("builds").update(update).eq("id", buildId);
    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), { status: 500 });
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
