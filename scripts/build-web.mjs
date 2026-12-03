#!/usr/bin/env node
// APK Forge — web project → APK builder (runs inside the build job only).
// Steps: (optionally) install + build the web app, locate its output folder,
// wrap it with Capacitor, generate the Android project and run Gradle.
//
// Usage:
//   node scripts/build-web.mjs --root <projectRoot> --app-name "My App" \
//     --app-id com.example.myapp --build-type debug --icon <icon.png|null> \
//     --format apk|aab|both
//
// Prints one line per produced artifact: APK_PATH=<path> and/or AAB_PATH=<path>
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}
function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
}
function findArtifact(dir, ext) {
  if (!existsSync(dir)) return null;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) { const r = findArtifact(full, ext); if (r) return r; }
    else if (e.name.endsWith(ext)) return full;
  }
  return null;
}

const rootArg = arg("root");
const appName = arg("app-name", "My App");
const appId = arg("app-id", "com.apkforge.app");
const buildType = arg("build-type", "debug");
const format = arg("format", "apk");
const icon = arg("icon");
if (!["apk", "aab", "both"].includes(format)) {
  console.error(`build-web.mjs: unknown --format "${format}" (expected apk, aab or both)`);
  process.exit(2);
}
const wantApk = format === "apk" || format === "both";
const wantAab = format === "aab" || format === "both";
if (!rootArg || !existsSync(rootArg)) { console.error("build-web.mjs: --root is required"); process.exit(2); }
// Always work with an absolute project root: later steps run commands from
// the wrapper folder, and a relative path would resolve against that folder
// instead of the extracted project (ENOENT on the copy step).
const root = resolve(rootArg);

// 1) Build the web app if it has a build script; otherwise treat it as static.
let webDir = root;
const pkgPath = join(root, "package.json");
if (existsSync(pkgPath)) {
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  if (pkg.scripts?.build) {
    run("npm", ["install", "--no-audit", "--no-fund"], root);
    run("npm", ["run", "build"], root);
    for (const candidate of ["dist", "build", "out", "www"]) {
      const p = join(root, candidate);
      if (existsSync(join(p, "index.html"))) { webDir = p; break; }
    }
  }
}
if (!existsSync(join(webDir, "index.html"))) {
  console.error("build-web.mjs: could not find index.html in the web output. " +
    "The project may need a build step that produces a static site.");
  process.exit(3);
}

// 2) Capacitor setup in a clean wrapper folder (original files stay untouched).
const work = join(process.cwd(), "apk-forge-work");
mkdirSync(work, { recursive: true });
run("npm", ["init", "-y"], work);
// Capacitor is pinned to v6 on purpose: v7+ projects declare Java 21 as the
// source level, but the build runner uses JDK 17, so Gradle dies with
// "invalid source release: 21". Capacitor 6 targets JDK 17.
run("npm", ["install", "@capacitor/core@6", "@capacitor/cli@6", "@capacitor/android@6"], work);
writeFileSync(join(work, "capacitor.config.json"), JSON.stringify({
  appId, appName, webDir: "www", backgroundColor: "#0a1128",
}, null, 2));
// Copy the built web output into www/ — in-process, with absolute paths,
// so the working directory can never change what gets copied.
console.log(`$ copy ${webDir} -> ${join(work, "www")}`);
cpSync(webDir, join(work, "www"), { recursive: true });

// Package the same web output as a preview ZIP, so the owner can run the
// app inside APK Forge (live preview) without installing the APK. Capped
// at 30 MB; a failure here never fails the build.
try {
  const previewZip = join(work, "preview.zip");
  execFileSync("python3", [
    "-c",
    "import zipfile,os,sys; root=sys.argv[1]; out=sys.argv[2]; z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED); [z.write(os.path.join(d,f), os.path.relpath(os.path.join(d,f), root)) for d,_,fs in os.walk(root) for f in fs]; z.close()",
    join(work, "www"),
    previewZip,
  ], { stdio: "inherit" });
  const size = statSync(previewZip).size;
  if (size > 0 && size <= 30 * 1024 * 1024) console.log(`PREVIEW_PATH=${previewZip}`);
  else console.log(`$ preview skipped (${size} bytes)`);
} catch (e) {
  console.log(`$ preview skipped (${e instanceof Error ? e.message : e})`);
}
run("npx", ["cap", "add", "android"], work);
run("npx", ["cap", "sync", "android"], work);

if (icon && icon !== "null" && existsSync(icon)) {
  // Apply the custom icon at every density. Capacitor's template also ships
  // adaptive-icon XMLs (mipmap-anydpi-v26) that override ic_launcher.png on
  // Android 8+ — with those in place the phone keeps showing the default
  // Capacitor logo no matter what PNG is copied in, so they are removed and
  // the system falls back to these PNGs on every Android version.
  const resBase = join(work, "android/app/src/main/res");
  for (const density of ["mipmap-mdpi", "mipmap-hdpi", "mipmap-xhdpi", "mipmap-xxhdpi", "mipmap-xxxhdpi"]) {
    const dir = join(resBase, density);
    mkdirSync(dir, { recursive: true });
    copyFileSync(icon, join(dir, "ic_launcher.png"));
    copyFileSync(icon, join(dir, "ic_launcher_round.png"));
  }
  for (const f of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
    const p = join(resBase, "mipmap-anydpi-v26", f);
    if (existsSync(p)) rmSync(p);
  }
  console.log("Custom icon applied (all densities, adaptive override removed).");
}

// 3) Gradle build — assemble (APK) and/or bundle (AAB) in one invocation.
const gradlew = join(work, "android", process.platform === "win32" ? "gradlew.bat" : "gradlew");
const variant = buildType === "release" ? "Release" : "Debug";
const tasks = [];
if (wantApk) tasks.push(`assemble${variant}`);
if (wantAab) tasks.push(`bundle${variant}`);
run(gradlew, tasks, join(work, "android"));

if (wantApk) {
  const apk = findArtifact(join(work, "android/app/build/outputs/apk"), ".apk");
  if (!apk || statSync(apk).size < 50_000) {
    console.error("build-web.mjs: Gradle finished but no valid APK was produced.");
    process.exit(4);
  }
  console.log(`APK_PATH=${apk}`);
}
if (wantAab) {
  const aab = findArtifact(join(work, "android/app/build/outputs/bundle"), ".aab");
  if (!aab || statSync(aab).size < 50_000) {
    console.error("build-web.mjs: Gradle finished but no valid AAB was produced.");
    process.exit(4);
  }
  console.log(`AAB_PATH=${aab}`);
}
