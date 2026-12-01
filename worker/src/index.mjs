#!/usr/bin/env node
// APK Forge — dedicated build worker (future replacement for GitHub Actions).
// ----------------------------------------------------------------------------
// Polls Supabase for queued builds, claims one at a time, downloads the ZIP
// with a service-role signed URL (server-side only), runs the SAME scripts/
// pipeline used by the GitHub Actions workflow, uploads the APK and reports
// the result directly (the worker is a trusted server, unlike the ephemeral
// Actions runner, so it may update rows itself — user code still runs inside
// the isolated job directory and is cleaned up afterwards).
//
// Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Optional env: WORKER_NAME (default "docker-worker-1"), POLL_MS (default 15000)
import { createClient } from "@supabase/supabase-js";
import { execFile } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";

const run = promisify(execFile);
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Worker needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server-side only).");
  process.exit(1);
}
const WORKER_NAME = process.env.WORKER_NAME || "docker-worker-1";
const POLL_MS = Number(process.env.POLL_MS || 15000);
const SCRIPTS = process.env.SCRIPTS_DIR || "/app/scripts";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
let busy = false;

async function heartbeat() {
  await supabase.from("build_workers").upsert({
    worker_name: WORKER_NAME,
    status: busy ? "busy" : "online",
    active_jobs: busy ? 1 : 0,
    last_heartbeat: new Date().toISOString(),
  }, { onConflict: "worker_name" });
}

async function log(buildId, message, level = "info") {
  await supabase.from("build_logs").insert({ build_id: buildId, log_level: level, message });
}
async function setStatus(buildId, status, progress, extra = {}) {
  await supabase.from("builds").update({ status, progress, worker_name: WORKER_NAME, ...extra }).eq("id", buildId);
}

async function processBuild(build) {
  busy = true;
  const jobDir = join("/tmp", `apk-forge-${build.id}`);
  try {
    await setStatus(build.id, "inspecting", 10, { started_at: new Date().toISOString() });
    await log(build.id, `Worker ${WORKER_NAME} picked up the build.`);

    const project = await supabase.from("projects").select("*").eq("id", build.project_id).single();
    if (project.error || !project.data?.original_file_path) throw new Error("Project ZIP not found.");
    const { data: signed, error: signErr } = await supabase.storage
      .from("uploads").createSignedUrl(project.data.original_file_path, 3600);
    if (signErr || !signed) throw new Error("Could not create a download URL for the ZIP.");

    mkdirSync(jobDir, { recursive: true });
    const res = await fetch(signed.signedUrl);
    if (!res.ok) throw new Error("ZIP download failed.");
    await pipeline(res.body, createWriteStream(join(jobDir, "project.zip")));
    await run("python3", ["-c",
      "import zipfile,os,sys; d=os.path.abspath('extracted'); z=zipfile.ZipFile('project.zip');" +
      " [sys.exit('unsafe path') if not os.path.abspath(os.path.join(d,i.filename)).startswith(d+os.sep) else z.extract(i,d) for i in z.infolist()]",
    ], { cwd: jobDir });

    await setStatus(build.id, "detecting", 20);
    const { stdout } = await run("node", [join(SCRIPTS, "detect.mjs"), join(jobDir, "extracted")]);
    const detection = JSON.parse(stdout);
    await log(build.id, `Detected: ${detection.framework} (${detection.confidence}% confidence).`);
    if (detection.type === "unknown") {
      await setStatus(build.id, "unsupported", 100, {
        completed_at: new Date().toISOString(),
        error_message: "No buildable app found in the ZIP (need index.html, package.json, or a full Android Gradle project).",
      });
      return;
    }

    await setStatus(build.id, "compiling", 50);
    let apkPath;
    const projRoot = detection.rootDir === "." ? join(jobDir, "extracted") : join(jobDir, "extracted", detection.rootDir);
    if (detection.type === "native-android") {
      const { stdout: out } = await run("bash", [join(SCRIPTS, "build-native.sh"), projRoot, build.build_type],
        { env: { ...process.env, APK_FORGE_WORKDIR: join(jobDir, "native-work") }, maxBuffer: 64 * 1024 * 1024 });
      apkPath = out.split("\n").find((l) => l.startsWith("APK_PATH="))?.slice(9);
    } else {
      const { stdout: out } = await run("node", [join(SCRIPTS, "build-web.mjs"),
        "--root", projRoot, "--app-name", build.app_name || "My App",
        "--app-id", build.package_name || "com.apkforge.app", "--build-type", build.build_type],
        { cwd: jobDir, maxBuffer: 64 * 1024 * 1024 });
      apkPath = out.split("\n").find((l) => l.startsWith("APK_PATH="))?.slice(9);
    }
    if (!apkPath || !existsSync(apkPath)) throw new Error("Build finished without producing an APK.");

    await setStatus(build.id, "validating", 80);
    const { createHash } = await import("node:crypto");
    const { readFileSync, statSync } = await import("node:fs");
    const buf = readFileSync(apkPath);
    if (statSync(apkPath).size < 50_000) throw new Error("Generated APK is too small to be valid.");
    const checksum = createHash("sha256").update(buf).digest("hex");

    await setStatus(build.id, "storing", 90);
    const storagePath = `${build.user_id}/${build.id}.apk`;
    const { error: upErr } = await supabase.storage.from("apks")
      .upload(storagePath, buf, { contentType: "application/vnd.android.package-archive", upsert: true });
    if (upErr) throw new Error(`APK upload failed: ${upErr.message}`);

    await setStatus(build.id, "completed", 100, {
      apk_file_path: storagePath, apk_size: buf.length, checksum,
      completed_at: new Date().toISOString(),
    });
    await log(build.id, "APK built and validated successfully.", "success");
  } catch (err) {
    await setStatus(build.id, "failed", 100, {
      completed_at: new Date().toISOString(),
      error_message: String(err?.message || err).slice(0, 2000),
    });
    await log(build.id, `Build failed: ${String(err?.message || err).slice(0, 500)}`, "error");
  } finally {
    rmSync(jobDir, { recursive: true, force: true });
    busy = false;
  }
}

console.log(`APK Forge worker "${WORKER_NAME}" started. Polling every ${POLL_MS}ms.`);
await heartbeat();
setInterval(heartbeat, 30_000);
setInterval(async () => {
  if (busy) return;
  const { data } = await supabase.from("builds")
    .select("*").eq("status", "queued").order("created_at", { ascending: true }).limit(1);
  if (data && data.length > 0) await processBuild(data[0]);
}, POLL_MS);
