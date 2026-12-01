#!/usr/bin/env node
// APK Forge — project detection engine (authoritative, runs in the build job).
// Uses ONLY the Node.js standard library. Walks an extracted project folder
// and applies multi-indicator rules from the spec. Prints one JSON object:
//
//   { "type": "static|react|vite|native-android|hybrid|unknown",
//     "framework": "React + Vite" | ...,
//     "rootDir": "relative/path/or .",
//     "confidence": 0..100,
//     "reasons": ["..."],
//     "hasBuildScript": true/false }
//
// Usage: node scripts/detect.mjs <extracted-dir>
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const MAX_DEPTH = 4;
const SKIP = new Set(["node_modules", ".git", ".next", "dist", "build", ".gradle", "Pods"]);

function walk(dir, base, depth, out) {
  if (depth > MAX_DEPTH) return;
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, base, depth + 1, out);
    else out.push(relative(base, full).split("\\").join("/"));
  }
}

function readJson(path) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; }
}

export function detectProject(root) {
  const files = [];
  walk(root, root, 0, files);
  const set = new Set(files.map((f) => f.toLowerCase()));
  const has = (name) => set.has(name) || files.some((f) => f.toLowerCase().endsWith("/" + name));

  // Find candidate project roots: directories containing index.html or a
  // gradle settings file or package.json. Prefer the shallowest strong match.
  const dirs = new Set(["."]);
  for (const f of files) {
    const parts = f.split("/");
    if (parts.length > 1) dirs.add(parts.slice(0, -1).join("/"));
  }
  const inDir = (dir, name) => dir === "." ? set.has(name) : set.has(`${dir}/${name}`.toLowerCase());

  let best = null;
  for (const dir of dirs) {
    const reasons = [];
    let score = 0;
    let type = "unknown";
    let framework = "অজানা";

    const pkg = inDir(dir, "package.json")
      ? readJson(join(root, dir === "." ? "package.json" : `${dir}/package.json`))
      : null;
    const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
    const hasVite = inDir(dir, "vite.config.js") || inDir(dir, "vite.config.ts") ||
                    inDir(dir, "vite.config.mjs") || "vite" in deps;
    const hasReact = "react" in deps;
    const hasIndex = inDir(dir, "index.html");
    const hasCapacitor = inDir(dir, "capacitor.config.ts") || inDir(dir, "capacitor.config.json") || "@capacitor/core" in deps;

    const hasSettings = inDir(dir, "settings.gradle") || inDir(dir, "settings.gradle.kts");
    const hasBuildGradle = inDir(dir, "build.gradle") || inDir(dir, "build.gradle.kts");
    const hasManifest = files.some((f) => f.toLowerCase() === (dir === "." ? "app/src/main/androidmanifest.xml" : `${dir}/app/src/main/androidmanifest.xml`));
    const hasGradlew = inDir(dir, "gradlew");

    // --- Native Android indicators ---
    let nativeScore = 0;
    if (hasSettings) { nativeScore += 30; reasons.push("settings.gradle পাওয়া গেছে"); }
    if (hasBuildGradle) { nativeScore += 25; reasons.push("build.gradle পাওয়া গেছে"); }
    if (hasManifest) { nativeScore += 30; reasons.push("app module-এ AndroidManifest.xml পাওয়া গেছে"); }
    if (hasGradlew) { nativeScore += 15; reasons.push("Gradle wrapper পাওয়া গেছে"); }

    // --- Web indicators ---
    let webScore = 0;
    if (hasIndex) { webScore += 30; reasons.push("index.html পাওয়া গেছে"); }
    if (pkg) { webScore += 20; reasons.push("package.json পাওয়া গেছে"); }
    if (hasVite) { webScore += 20; reasons.push("Vite config/dependency পাওয়া গেছে"); }
    if (hasReact) { webScore += 15; reasons.push("React dependency পাওয়া গেছে"); }
    if (hasCapacitor) { webScore += 15; reasons.push("Capacitor config পাওয়া গেছে"); }

    if (nativeScore >= 55 && nativeScore >= webScore) {
      type = "native-android"; framework = "Android (Gradle)"; score = nativeScore;
    } else if (webScore >= 30) {
      score = webScore;
      if (hasCapacitor && pkg) { type = "hybrid"; framework = "Capacitor হাইব্রিড অ্যাপ"; }
      else if (hasReact && hasVite) { type = "vite"; framework = "React + Vite"; }
      else if (hasReact) { type = "react"; framework = "React"; }
      else if (hasVite) { type = "vite"; framework = "Vite"; }
      else { type = "static"; framework = "স্ট্যাটিক ওয়েবসাইট (HTML/CSS/JS)"; }
    }

    if (score > 0) {
      const depthPenalty = dir === "." ? 0 : dir.split("/").length * 5;
      const finalScore = Math.min(100, score - depthPenalty);
      if (!best || finalScore > best.confidence) {
        best = {
          type, framework, rootDir: dir,
          confidence: Math.max(10, finalScore),
          reasons,
          hasBuildScript: Boolean(pkg?.scripts?.build),
          hasPackageJson: Boolean(pkg),
        };
      }
    }
  }

  if (!best) {
    return {
      type: "unknown", framework: "অজানা", rootDir: ".", confidence: 0,
      reasons: ["No index.html, package.json or Android Gradle project was found in the ZIP."],
      hasBuildScript: false, hasPackageJson: false,
    };
  }
  return best;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir || !existsSync(dir)) {
    console.error("Usage: node scripts/detect.mjs <extracted-dir>");
    process.exit(2);
  }
  console.log(JSON.stringify(detectProject(dir), null, 2));
}
