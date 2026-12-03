#!/usr/bin/env node
// APK Forge — build status reporter.
// Sends progress / logs / final result to the `report-build` Supabase Edge
// Function using the per-build token. The runner never needs the service-role
// key. Usage:
//
//   node scripts/report.mjs --status compiling --progress 55 --log "Building..."
//
// Required env: REPORT_URL (edge function URL), BUILD_ID, BUILD_TOKEN.
// Optional env: WORKER_NAME.
import process from "node:process";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const status = arg("status");
const progress = arg("progress");
const log = arg("log");
const level = arg("level") || "info";
const errorMessage = arg("error");
const apkPath = arg("apk-path");
const apkSize = arg("apk-size");
const checksum = arg("checksum");
const aabPath = arg("aab-path");
const aabSize = arg("aab-size");
const aabChecksum = arg("aab-checksum");
const previewPath = arg("preview-path");
const previewSize = arg("preview-size");

const { REPORT_URL, BUILD_ID, BUILD_TOKEN, WORKER_NAME } = process.env;
if (!REPORT_URL || !BUILD_ID || !BUILD_TOKEN) {
  console.error("report.mjs: REPORT_URL, BUILD_ID and BUILD_TOKEN env vars are required.");
  process.exit(2);
}

const body = { build_id: BUILD_ID, worker_name: WORKER_NAME || "github-actions" };
if (status) body.status = status;
if (progress !== undefined) body.progress = Number(progress);
if (errorMessage) body.error_message = errorMessage;
if (apkPath) body.apk_file_path = apkPath;
if (apkSize !== undefined) body.apk_size = Number(apkSize);
if (checksum) body.checksum = checksum;
if (aabPath) body.aab_file_path = aabPath;
if (aabSize !== undefined) body.aab_size = Number(aabSize);
if (aabChecksum) body.aab_checksum = aabChecksum;
if (previewPath) body.preview_file_path = previewPath;
if (previewSize !== undefined) body.preview_size = Number(previewSize);
if (log) body.logs = [{ level, message: log }];

const res = await fetch(REPORT_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-build-token": BUILD_TOKEN },
  body: JSON.stringify(body),
});

if (!res.ok) {
  console.error(`report.mjs: reporting failed (${res.status}): ${await res.text()}`);
  process.exit(1);
}
console.log("report.mjs: reported", status || "log");
