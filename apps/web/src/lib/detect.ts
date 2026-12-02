import type { DetectionResult } from "./types";
import { L } from "./lang";

/**
 * Light client-side detection used only for the instant "Project detected"
 * preview in the Builder. It looks at the ZIP's file list (via JSZip) and
 * applies the same multi-indicator rules as scripts/detect.mjs. The
 * authoritative detection runs again inside the build job.
 */
export function detectFromFileList(rawFiles: string[]): DetectionResult {
  const files = rawFiles.filter((f) => !f.endsWith("/")).map((f) => f.replace(/^\.\//, ""));
  const lower = files.map((f) => f.toLowerCase());
  const set = new Set(lower);

  const dirs = new Set<string>(["."]);
  for (const f of files) {
    const parts = f.split("/");
    if (parts.length > 1) dirs.add(parts.slice(0, -1).join("/"));
  }
  const inDir = (dir: string, name: string) =>
    set.has((dir === "." ? name : `${dir}/${name}`).toLowerCase());

  let best: DetectionResult | null = null;

  for (const dir of dirs) {
    const reasons: string[] = [];
    const hasSettings = inDir(dir, "settings.gradle") || inDir(dir, "settings.gradle.kts");
    const hasBuildGradle = inDir(dir, "build.gradle") || inDir(dir, "build.gradle.kts");
    const manifestPath = dir === "." ? "app/src/main/androidmanifest.xml" : `${dir}/app/src/main/androidmanifest.xml`;
    const hasManifest = set.has(manifestPath.toLowerCase());
    const hasGradlew = inDir(dir, "gradlew");
    const hasIndex = inDir(dir, "index.html");
    const hasPkg = inDir(dir, "package.json");
    const hasVite = ["vite.config.js", "vite.config.ts", "vite.config.mjs"].some((n) => inDir(dir, n));
    const hasCapacitor = inDir(dir, "capacitor.config.ts") || inDir(dir, "capacitor.config.json");

    let nativeScore = 0;
    if (hasSettings) { nativeScore += 30; reasons.push(L("settings.gradle পাওয়া গেছে", "settings.gradle found")); }
    if (hasBuildGradle) { nativeScore += 25; reasons.push(L("build.gradle পাওয়া গেছে", "build.gradle found")); }
    if (hasManifest) { nativeScore += 30; reasons.push(L("AndroidManifest.xml পাওয়া গেছে", "AndroidManifest.xml found")); }
    if (hasGradlew) { nativeScore += 15; reasons.push(L("Gradle wrapper পাওয়া গেছে", "Gradle wrapper found")); }

    let webScore = 0;
    if (hasIndex) { webScore += 30; reasons.push(L("index.html পাওয়া গেছে", "index.html found")); }
    if (hasPkg) { webScore += 20; reasons.push(L("package.json পাওয়া গেছে", "package.json found")); }
    if (hasVite) { webScore += 20; reasons.push(L("Vite config পাওয়া গেছে", "Vite config found")); }
    if (hasCapacitor) { webScore += 15; reasons.push(L("Capacitor config পাওয়া গেছে", "Capacitor config found")); }

    let candidate: DetectionResult | null = null;
    if (nativeScore >= 55 && nativeScore >= webScore) {
      candidate = { type: "native-android", framework: "Android (Gradle)", rootDir: dir, confidence: nativeScore, reasons };
    } else if (webScore >= 30) {
      // Note: without reading package.json contents we cannot confirm React;
      // the preview stays honest and the build job makes the final call.
      const type = hasCapacitor ? "hybrid" : hasVite ? "vite" : hasPkg ? "react" : "static";
      const framework = hasCapacitor ? L("Capacitor হাইব্রিড অ্যাপ", "Capacitor hybrid app") : hasVite ? L("Vite ওয়েব অ্যাপ", "Vite web app") : hasPkg ? L("JavaScript ওয়েব অ্যাপ (package.json)", "JavaScript web app (package.json)") : L("স্ট্যাটিক ওয়েবসাইট (HTML/CSS/JS)", "Static HTML/CSS/JS");
      candidate = { type, framework, rootDir: dir, confidence: webScore, reasons };
    }
    if (candidate && (!best || candidate.confidence > best.confidence)) best = candidate;
  }

  return best ?? {
    type: "unknown",
    framework: L("অজানা", "Unknown"),
    rootDir: ".",
    confidence: 0,
    reasons: [L("এই ZIP-এ index.html, package.json বা Android Gradle প্রজেক্ট পাওয়া যায়নি।", "No index.html, package.json or Android Gradle project found in this ZIP.")],
  };
}

const PACKAGE_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
export function isValidPackageName(name: string): boolean {
  return PACKAGE_RE.test(name) && name.length <= 255;
}

export function suggestPackageName(appName: string): string {
  const slug = appName.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30) || "myapp";
  return `com.apkforge.${slug}`;
}
