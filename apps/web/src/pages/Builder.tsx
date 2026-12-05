import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  AlertTriangle, Ban, CheckCircle2, ChevronDown, CloudUpload, FileArchive,
  Hammer, ImagePlus, KeyRound, Loader2, Plus, ScanSearch, X, XCircle,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase, isSupabaseConfigured, dispatchBuildUrl, supabaseAnonKey } from "../lib/supabase";
import { detectFromFileList, isValidPackageName, suggestPackageName } from "../lib/detect";
import { fetchMyUsageLimits, fetchSystemSettings, randomToken, sha256Hex } from "../lib/data";
import type { DetectionResult, Page } from "../lib/types";
import { PageHeader, SetupBanner } from "../components/ui";
import { L } from "../lib/lang";

const MAX_ZIP_MB = 100;

/* ---- Pre-build needs scan ------------------------------------------------
   Before a build starts, the ZIP is scanned for the keys/config the app
   will need at runtime (Supabase, Firebase, Gemini, or any other env var
   the code references or lists in .env.example). The builder is asked for
   the ones that are missing; anything left empty is simply skipped, and
   secret keys (service_role / private) are never accepted into an APK. */

type NeedGroup = { id: "supabase" | "firebase" | "gemini" | "other"; keys: string[] };
type Needs = { groups: NeedGroup[]; present: string[]; blocked: string[] };

const SECRET_KEY = /(SERVICE_ROLE|SECRET|PRIVATE)/i;
const IGNORE_ENV = new Set(["NODE_ENV", "MODE", "DEV", "PROD", "SSR", "BASE_URL", "PORT", "CI", "VERCEL", "VERCEL_ENV", "VERCEL_URL"]);

function parseEnvKeys(text: string, into: Set<string>) {
  for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=/gm)) into.add(m[1]);
}

function classifyEnvKey(key: string): NeedGroup["id"] {
  if (/SUPABASE/.test(key)) return "supabase";
  if (/FIREBASE/.test(key)) return "firebase";
  if (/GEMINI|GOOGLE_GENERATIVE|GOOGLE_AI/.test(key)) return "gemini";
  return "other";
}

async function scanNeeds(zip: JSZip, rootDir: string): Promise<Needs> {
  const prefix = rootDir === "." ? "" : `${rootDir}/`;
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);

  async function read(name: string | undefined, cap = 200_000): Promise<string> {
    if (!name) return "";
    const f = zip.file(name);
    if (!f) return "";
    try { return (await f.async("string")).slice(0, cap); } catch { return ""; }
  }

  // Keys the project already ships values for — never ask for those.
  const present = new Set<string>();
  parseEnvKeys(await read(names.find((n) => n === `${prefix}.env`)), present);

  // Keys the project itself lists as required (.env.example and friends).
  const wanted = new Set<string>();
  const exampleName = names.find((n) => /(^|\/)\.env\.(example|sample|template)$/.test(n) && n.startsWith(prefix))
    ?? names.find((n) => /(^|\/)\.env\.(example|sample|template)$/.test(n));
  parseEnvKeys(await read(exampleName), wanted);

  // Keys referenced from source code + service fingerprints.
  const SRC = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|html|json)$/i;
  const sources = names.filter((n) => n.startsWith(prefix) && SRC.test(n) && !/(^|\/)(node_modules|dist|build|\.git)\//.test(n)).slice(0, 250);
  let allText = "";
  for (const n of sources) {
    if (allText.length > 2_500_000) break;
    allText += "\n" + (await read(n));
  }
  for (const m of allText.matchAll(/(?:import\.meta\.env|process\.env)(?:\.|\[\s*["'])([A-Za-z_][A-Za-z0-9_]*)/g)) {
    if (!IGNORE_ENV.has(m[1])) wanted.add(m[1]);
  }

  const byService: Record<NeedGroup["id"], Set<string>> = { supabase: new Set(), firebase: new Set(), gemini: new Set(), other: new Set() };
  for (const key of wanted) byService[classifyEnvKey(key)].add(key);

  if (/@supabase\/supabase-js|createClient\s*\(/.test(allText) && byService.supabase.size === 0) {
    byService.supabase.add("VITE_SUPABASE_URL");
    byService.supabase.add("VITE_SUPABASE_ANON_KEY");
  }
  if (/["']firebase["']|firebaseConfig|initializeApp\s*\(/.test(allText) && byService.firebase.size === 0) {
    byService.firebase.add("VITE_FIREBASE_API_KEY");
    byService.firebase.add("VITE_FIREBASE_AUTH_DOMAIN");
    byService.firebase.add("VITE_FIREBASE_PROJECT_ID");
    byService.firebase.add("VITE_FIREBASE_APP_ID");
  }
  if (/@google\/generative-ai|generativelanguage\.googleapis\.com|GoogleGenerativeAI/.test(allText) && byService.gemini.size === 0) {
    byService.gemini.add("VITE_GEMINI_API_KEY");
  }

  const blocked: string[] = [];
  const groups: NeedGroup[] = [];
  for (const id of ["supabase", "firebase", "gemini", "other"] as const) {
    const keys: string[] = [];
    for (const key of byService[id]) {
      if (SECRET_KEY.test(key)) { blocked.push(key); continue; }
      if (present.has(key)) continue;
      keys.push(key);
    }
    if (keys.length) groups.push({ id, keys: keys.sort() });
  }
  return { groups, present: [...present].filter((k) => !IGNORE_ENV.has(k)).slice(0, 12), blocked };
}

export function buildsStoppedGlobal(): string {
  return L("অ্যাডমিন সাময়িকভাবে APK তৈরি বন্ধ রেখেছেন। অনুগ্রহ করে পরে আবার চেষ্টা করুন।", "Builds are temporarily stopped by the admin. Please try again later.");
}
export function buildsStoppedUser(): string {
  return L("আপনার APK তৈরির সুবিধা বন্ধ আছে — অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।", "Your APK building access is stopped — please contact the admin.");
}

export default function Builder({ onNavigate }: { onNavigate: (p: Page, buildId?: string) => void }) {
  const { user, isGuest } = useAuth();
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [appName, setAppName] = useState("");
  const [packageName, setPackageName] = useState("");
  const [versionName, setVersionName] = useState("1.0.0");
  const [versionCode, setVersionCode] = useState(1);
  const [buildType, setBuildType] = useState<"debug" | "release">("debug");
  const [outputFormat, setOutputFormat] = useState<"apk" | "aab" | "both">("apk");
  const [envVars, setEnvVars] = useState<{ key: string; value: string }[]>([]);
  const [needs, setNeeds] = useState<Needs | null>(null);
  const seededKeys = useRef<Set<string>>(new Set());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [buildBlock, setBuildBlock] = useState<string | null>(null);
  const zipInput = useRef<HTMLInputElement>(null);
  const iconInput = useRef<HTMLInputElement>(null);

  // Admin build switches: a global stop (system_settings) and a per-user
  // stop (usage_limits.builds_enabled). Checked before any upload happens;
  // the API enforces the same rules server-side. Guests are unaffected.
  useEffect(() => {
    if (!user) { setBuildBlock(null); return; }
    let alive = true;
    Promise.all([fetchSystemSettings(), fetchMyUsageLimits(user.id)])
      .then(([settings, limits]) => {
        if (!alive) return;
        if (settings["builds_enabled_globally"] === "false") setBuildBlock(buildsStoppedGlobal());
        else if (limits && limits.builds_enabled === false) setBuildBlock(buildsStoppedUser());
        else setBuildBlock(null);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [user]);

  async function handleZip(file: File) {
    setError("");
    setDetection(null);
    setNeeds(null);
    if (!file.name.toLowerCase().endsWith(".zip")) { setError(L("অনুগ্রহ করে একটি .zip ফাইল বাছাই করুন।", "Please choose a .zip file.")); return; }
    if (file.size > MAX_ZIP_MB * 1024 * 1024) { setError(L(`ZIP-টি ${MAX_ZIP_MB} MB সীমার চেয়ে বড়।`, `The ZIP is larger than the ${MAX_ZIP_MB} MB limit.`)); return; }
    setZipFile(file);
    setBusy(L("ZIP-এর ভেতরটা পড়া হচ্ছে...", "Reading ZIP contents..."));
    try {
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files);
      const result = detectFromFileList(names);
      setDetection(result);
      if (result.type !== "unknown") {
        // Ask-before-you-build: scan for the keys this project needs and
        // seed empty rows for the missing ones (values are filled below).
        const found = await scanNeeds(zip, result.rootDir);
        setNeeds(found);
        const neededKeys = found.groups.flatMap((g) => g.keys);
        setEnvVars((prev) => {
          const kept = prev.filter((r) => neededKeys.includes(r.key) || r.value.trim() || !seededKeys.current.has(r.key));
          const have = new Set(kept.map((r) => r.key));
          seededKeys.current = new Set(neededKeys);
          return [...kept, ...neededKeys.filter((k) => !have.has(k)).map((k) => ({ key: k, value: "" }))];
        });
      }
      if (!appName) {
        const guessed = file.name.replace(/\.zip$/i, "").replace(/[-_]+/g, " ").trim();
        if (guessed) setAppName(guessed.replace(/\b\w/g, (c) => c.toUpperCase()));
      }
    } catch {
      setError(L("ফাইলটি ZIP হিসেবে পড়া যায়নি। ফাইলটি যাচাই করে আবার চেষ্টা করুন।", "This file could not be read as a ZIP archive. Please check the file and try again."));
    } finally { setBusy(""); }
  }

  function setEnvValue(key: string, value: string) {
    setEnvVars((prev) => prev.some((r) => r.key === key)
      ? prev.map((r) => (r.key === key ? { ...r, value } : r))
      : [...prev, { key, value }]);
  }

  const effectivePackage = packageName || (appName ? suggestPackageName(appName) : "com.apkforge.app");
  const packageValid = isValidPackageName(effectivePackage);

  async function startBuild() {
    setError("");
    if (buildBlock) { setError(buildBlock); return; }
    if (!zipFile || !detection) return;
    if (detection.type === "unknown") {
      setError(L("এই ZIP-এ বিল্ডযোগ্য কোনো অ্যাপ পাওয়া যায়নি। একটি index.html, একটি package.json, অথবা পূর্ণাঙ্গ Android প্রজেক্ট যোগ করে আবার চেষ্টা করুন।", "We could not find a buildable app in this ZIP. Add an index.html, a package.json, or a complete Android project, then try again."));
      return;
    }
    if (!packageValid) { setError(L("প্যাকেজের নামটি সঠিক নয়। উদাহরণ: com.yourname.app", "The package name is not valid. Example: com.yourname.app")); return; }
    if (!supabase || !user) return; // guarded by the UI below

    // Needs check: if the scan found keys the project needs and some are
    // still empty, ask once — the user may fill them or skip and build.
    const missingKeys = (needs?.groups.flatMap((g) => g.keys) ?? [])
      .filter((k) => !envVars.some((r) => r.key === k && r.value.trim()));
    if (missingKeys.length) {
      const ok = window.confirm(L(
        `এই প্রজেক্টে এই চাবিগুলো লাগতে পারে, কিন্তু এখনো খালি আছে:\n\n${missingKeys.join("\n")}\n\nখালি থাকলে সংশ্লিষ্ট ফিচার (লগইন, ডেটা বা AI) অ্যাপে কাজ নাও করতে পারে। তবু বিল্ড শুরু করবেন?`,
        `This project seems to need these keys, but they are still empty:\n\n${missingKeys.join("\n")}\n\nLeft empty, the related features (login, data or AI) may not work in the app. Start the build anyway?`,
      ));
      if (!ok) return;
    }

    try {
      // Optional environment keys (e.g. Supabase URL + anon key) are written
      // into a .env file at the project root inside the ZIP before upload,
      // so the built app can reach its backend exactly like it does on the
      // web. No keys are stored anywhere else.
      let uploadBody: Blob = zipFile;
      // Secret keys never enter an APK, even if typed by hand.
      const envEntries = envVars.filter((r) => r.key.trim() && r.value.trim() && !SECRET_KEY.test(r.key));
      if (envEntries.length) {
        const badKey = envEntries.find((r) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(r.key.trim()));
        if (badKey) throw new Error(L(`চাবির নামটি সঠিক নয়: ${badKey.key}`, `Invalid key name: ${badKey.key}`));
        setBusy(L("চাবিসহ ZIP তৈরি হচ্ছে...", "Preparing your ZIP with the keys..."));
        const zip = await JSZip.loadAsync(zipFile);
        const prefix = detection.rootDir === "." ? "" : `${detection.rootDir}/`;
        const envPath = `${prefix}.env`;
        let existing = "";
        const existingFile = zip.file(envPath);
        if (existingFile) existing = await existingFile.async("string");
        const defined = new Set(existing.split(/\r?\n/).map((l) => l.split("=")[0]?.trim()).filter(Boolean));
        const additions = envEntries
          .filter((r) => !defined.has(r.key.trim()))
          .map((r) => `${r.key.trim()}=${r.value.trim()}`);
        if (additions.length) {
          zip.file(envPath, (existing && !existing.endsWith("\n") ? existing + "\n" : existing) + additions.join("\n") + "\n");
          uploadBody = await zip.generateAsync({ type: "blob", mimeType: "application/zip" });
        }
      }

      setBusy(L("আপনার ZIP নিরাপদে আপলোড হচ্ছে...", "Uploading your ZIP securely..."));
      const projectId = crypto.randomUUID();
      const zipPath = `${user.id}/${projectId}.zip`;
      const { error: upErr } = await supabase.storage.from("uploads").upload(zipPath, uploadBody, { contentType: "application/zip" });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);

      let iconPath: string | null = null;
      if (iconFile) {
        iconPath = `${user.id}/${projectId}-icon.png`;
        const { error: iconErr } = await supabase.storage.from("uploads").upload(iconPath, iconFile, { contentType: iconFile.type || "image/png", upsert: true });
        if (iconErr) iconPath = null; // icon is optional — never block the build for it
      }
      // No custom icon chosen: try to lift the project's own icon out of
      // the ZIP (Capacitor assets, a web favicon, or a native project's
      // launcher icon) so the Gallery/Downloads can show the real app
      // icon instead of a generic glyph (his ask, 2026-12-04).
      if (!iconPath) {
        try {
          const zip = await JSZip.loadAsync(zipFile);
          const prefix = detection.rootDir === "." ? "" : `${detection.rootDir}/`;
          const candidates = [
            "assets/icon.png", "assets/icon-only.png", "icon.png", "public/icon.png",
            "src/assets/icon.png", "favicon.png", "public/favicon.png",
            "app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
            "app/src/main/res/mipmap-xxhdpi/ic_launcher.png",
            "app/src/main/res/mipmap-xhdpi/ic_launcher.png",
            "app/src/main/res/mipmap-hdpi/ic_launcher.png",
            "app/src/main/res/mipmap-mdpi/ic_launcher.png",
          ];
          let hit: string | null = null;
          for (const c of candidates) {
            if (zip.file(prefix + c)) { hit = prefix + c; break; }
            if (zip.file(c)) { hit = c; break; }
          }
          if (!hit) {
            const names = Object.keys(zip.files);
            hit = names.find((n) => /mipmap-(xxxhdpi|xxhdpi|xhdpi)\/ic_launcher\.png$/i.test(n))
              ?? names.find((n) => /\/ic_launcher\.png$/i.test(n)) ?? null;
          }
          if (hit) {
            const blob = await zip.file(hit)!.async("blob");
            if (blob && blob.size > 0 && blob.size < 2_000_000) {
              const p = `${user.id}/${projectId}-icon.png`;
              const { error } = await supabase.storage.from("uploads").upload(p, blob, { contentType: "image/png", upsert: true });
              if (!error) iconPath = p;
            }
          }
        } catch { /* icon is optional — never block the build for it */ }
      }

      const { error: projErr } = await supabase.from("projects").insert({
        id: projectId, user_id: user.id,
        project_name: appName || zipFile.name.replace(/\.zip$/i, ""),
        original_file_path: zipPath,
        detected_type: detection.type, detected_framework: detection.framework,
        status: "queued",
      });
      if (projErr) throw new Error(projErr.message);

      setBusy(L("আপনার বিল্ড তৈরি হচ্ছে...", "Creating your build..."));
      const token = randomToken();
      const tokenHash = await sha256Hex(token);
      const buildRow: Record<string, unknown> = {
        user_id: user.id, project_id: projectId, status: "queued", progress: 5,
        app_name: appName || "My App", package_name: effectivePackage,
        version_name: versionName, version_code: versionCode, build_type: buildType,
        output_format: outputFormat,
        report_token_hash: tokenHash,
      };
      if (iconPath) buildRow.icon_path = iconPath;
      let { data: build, error: buildErr } = await supabase.from("builds").insert(buildRow).select("*").single();
      // Migrations 0004/0014 add output_format/icon_path; if the live
      // database does not have a column yet, retry without it so builds
      // keep working meanwhile.
      if (buildErr && /(output_format|icon_path)/.test(buildErr.message)) {
        delete buildRow.output_format;
        delete buildRow.icon_path;
        ({ data: build, error: buildErr } = await supabase.from("builds").insert(buildRow).select("*").single());
      }
      if (buildErr || !build) throw new Error(buildErr?.message ?? L("বিল্ড তৈরি করা যায়নি।", "Could not create the build."));

      // Ask the API to dispatch the GitHub Actions runner. If dispatch fails,
      // the server's reason is shown on this page and the build is NOT
      // silently left "queued" — the user must see why it did not start.
      setBusy(L("বিল্ড রানার চালু হচ্ছে...", "Starting the build runner..."));
      // Surface the server's real reason on this page — never swallow it.
      // A build that could not be dispatched must say why, not sit queued.
      let startError = "";
      try {
        const session = await supabase.auth.getSession();
        const resp = await fetch(dispatchBuildUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${session.data.session?.access_token ?? ""}`,
          },
          body: JSON.stringify({ build_id: build.id, token, icon_path: iconPath }),
        });
        if (!resp.ok) {
          const j = (await resp.json().catch(() => ({}))) as { error?: string; message?: string };
          startError = j.error || j.message || `The build server refused the request (HTTP ${resp.status}).`;
        }
      } catch (e) {
        startError = `The build server could not be reached. ${e instanceof Error ? e.message : ""}`.trim();
      }
      if (startError) throw new Error(startError);

      onNavigate("console", build.id as string);
    } catch (e) {
      setError(e instanceof Error ? e.message : L("বিল্ড শুরু করতে গিয়ে কিছু একটা সমস্যা হয়েছে।", "Something went wrong while starting the build."));
    } finally { setBusy(""); }
  }

  const canBuildReal = isSupabaseConfigured && user;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title={L("আপনার APK বানান", "Build your APK")} sub={L("একটি আপলোডই যথেষ্ট। আমরা প্রজেক্ট শনাক্ত করি, ঠিকঠাক বিল্ড প্রস্তুত করি আর আপনার APK তৈরি করি।", "One upload is all it takes. We detect the project, prepare the right build, and generate your APK.")} />
      <div className="mt-6"><SetupBanner /></div>

      {buildBlock && user && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          <Ban className="mt-0.5 shrink-0" size={18} />
          <p>{buildBlock}</p>
        </div>
      )}

      {isGuest && (
        <div className="mb-6 rounded-2xl border border-indigo-300 bg-indigo-50 p-4 text-sm text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
          <strong>{L("অতিথি মোড (শুধু লোকাল প্রিভিউ)।", "Guest mode (local preview only).")}</strong> {L("আপনি ZIP যাচাই করে শনাক্তকরণের ফলাফল এই ডিভাইসেই দেখতে পারেন। আসল বিল্ডের জন্য ফ্রি অ্যাকাউন্ট লাগে — এভাবেই আপনার ফাইল গোপন থাকে আর আপনার APK শুধু আপনারই থাকে।", "You can inspect a ZIP and see the detection result right here on your device. Real builds need a free account — that is how your files stay private and your APKs belong only to you.")}
        </div>
      )}
      {!user && !isGuest && isSupabaseConfigured && (
        <div className="mb-6 rounded-2xl border border-indigo-300 bg-indigo-50 p-4 text-sm text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
          {L("আপলোড আর বিল্ড করতে", "Please")} <button className="font-semibold underline" onClick={() => onNavigate("auth")}>{L("সাইন ইন", "sign in")}</button> {L("করুন। নিচের শনাক্তকরণ প্রিভিউ অ্যাকাউন্ট ছাড়াই কাজ করে।", "to upload and build. Detection preview below works without an account.")}
        </div>
      )}

      {/* Upload area */}
      <div
        className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed px-6 py-14 text-center transition-all duration-300 ${
          dragOver
            ? "border-accent-500 bg-accent-500/[.07]"
            : "border-slate-300 bg-white/70 hover:border-accent-400 hover:bg-accent-500/[.03] dark:border-white/15 dark:bg-white/[.02] dark:hover:border-accent-400/60"
        }`}
        onClick={() => zipInput.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) void handleZip(f); }}
      >
        <div className="pointer-events-none absolute -top-20 left-1/2 h-40 w-96 -translate-x-1/2 rounded-full bg-accent-500/15 blur-3xl" />
        <input ref={zipInput} type="file" accept=".zip" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleZip(f); }} />
        <div className={`relative flex h-[72px] w-[72px] items-center justify-center rounded-2xl text-white transition-colors duration-300 ${zipFile ? "bg-emerald-500" : "bg-accent-500"} ${dragOver ? "animate-pulse-ring" : ""}`}>
          {zipFile ? <FileArchive size={32} /> : <CloudUpload size={32} />}
        </div>
        <p className="mt-4 font-display text-lg font-semibold">
          {zipFile ? zipFile.name : L("প্রজেক্টের ZIP এখানে ছাড়ুন, অথবা ক্লিক করে বাছাই করুন", "Drop your project ZIP here, or click to choose")}
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {zipFile ? `${(zipFile.size / (1024 * 1024)).toFixed(2)} MB` : L(`${MAX_ZIP_MB} MB পর্যন্ত ZIP — ওয়েবসাইট, React/Vite অ্যাপ, Android প্রজেক্ট`, `ZIP files up to ${MAX_ZIP_MB} MB — websites, React/Vite apps, Android projects`)}
        </p>
        {busy && <p className="mt-3 inline-flex items-center gap-2 text-sm text-accent-500"><Loader2 size={16} className="animate-spin" /> {busy}</p>}
      </div>

      {/* Detection result */}
      {detection && (
        <div className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 text-sm ${detection.type === "unknown"
          ? "border-red-300 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
          : "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"}`}>
          {detection.type === "unknown" ? <XCircle className="mt-0.5 shrink-0" size={18} /> : <ScanSearch className="mt-0.5 shrink-0" size={18} />}
          <div>
            <p className="font-display font-semibold">
              {detection.type === "unknown" ? L("বিল্ডযোগ্য প্রজেক্ট শনাক্ত করা যায়নি", "We could not detect a buildable project") : L("প্রজেক্ট সফলভাবে শনাক্ত হয়েছে। আপনার Android অ্যাপ প্রস্তুত করা হচ্ছে...", "Project detected successfully. Preparing your Android application...")}
            </p>
            <p className="mt-1">
              {L("ধরন", "Type")}: <strong>{detection.framework}</strong>
              {detection.rootDir !== "." && <> · {L("প্রজেক্ট ফোল্ডার", "Project folder")}: <strong>{detection.rootDir}</strong></>}
              {" "}· {L("নির্ভরযোগ্যতা", "Confidence")}: {detection.confidence}%
            </p>
            <p className="mt-1 opacity-80">{detection.reasons.join(" · ")}</p>
            {detection.type === "unknown" && (
              <p className="mt-1">{L("আপনার ZIP-এ এর যেকোনো একটি লাগবে: একটি", "Your ZIP needs one of these: an")} <strong>index.html</strong> {L("(ওয়েবসাইট), একটি", "(website), a")} <strong>package.json</strong> {L("(React/Vite অ্যাপ), অথবা পূর্ণাঙ্গ Android Studio প্রজেক্ট", "(React/Vite app), or a complete Android Studio project")} (<strong>settings.gradle</strong> + app module)।</p>
            )}
          </div>
        </div>
      )}

      {/* Needs scan — what this project needs before it can run */}
      {needs && detection && detection.type !== "unknown" && (
        <div className="card mt-5 p-5 sm:p-6">
          <p className="flex items-center gap-2.5 font-display text-sm font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white"><KeyRound size={17} /></span>
            {L("বিল্ডের আগে — এই প্রজেক্টে যা যা লাগতে পারে", "Before building — what this project may need")}
          </p>
          {needs.groups.length === 0 && needs.blocked.length === 0 && (
            <p className="mt-3 flex items-start gap-2 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              {L("কোনো চাবি বা কনফিগ লাগবে বলে মনে হচ্ছে না — সরাসরি বিল্ড শুরু করতে পারেন।", "No keys or config seem to be needed — you can start the build right away.")}
            </p>
          )}
          {needs.present.length > 0 && (
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {L("এই চাবিগুলো ZIP-এর .env ফাইলেই আছে ✓", "Already inside the ZIP's .env file ✓")}: <span className="font-mono">{needs.present.join(", ")}</span>
            </p>
          )}
          {needs.groups.map((g) => (
            <div key={g.id} className="mt-4 border-t border-slate-100 pt-4 dark:border-white/[.06]">
              <p className="text-[13px] font-semibold">
                {g.id === "supabase" && "Supabase"}
                {g.id === "firebase" && "Firebase"}
                {g.id === "gemini" && "Gemini (AI)"}
                {g.id === "other" && L("অন্যান্য সেটিংস", "Other settings")}
                <span className="ml-2 text-[11px] font-normal text-slate-400">
                  {g.id === "supabase" && L("লগইন আর ডেটার জন্য লাগে", "Needed for login and data")}
                  {g.id === "firebase" && L("লগইন, ডেটাবেস বা নোটিফিকেশনের জন্য লাগে", "Needed for login, database or notifications")}
                  {g.id === "gemini" && L("AI ফিচারের জন্য লাগে", "Needed for AI features")}
                  {g.id === "other" && L("প্রজেক্টের কোডে এগুলো চাওয়া হয়েছে", "The project code asks for these")}
                </span>
              </p>
              {g.keys.map((key) => {
                const row = envVars.find((r) => r.key === key);
                return (
                  <div key={key} className="mt-2 flex items-center gap-2">
                    <span className="w-2/5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400" title={key}>{key}</span>
                    <input className="input flex-1 font-mono text-xs" value={row?.value ?? ""}
                      placeholder={L("মানটি বসান — না লাগলে খালি রাখুন", "Paste the value — leave empty if not needed")}
                      onChange={(e) => setEnvValue(key, e.target.value)} />
                    {row?.value.trim() && <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />}
                  </div>
                );
              })}
              {g.id === "gemini" && (
                <p className="mt-2 text-[11px] leading-relaxed text-amber-600 dark:text-amber-300">
                  {L("মনে রাখবেন: চাবিটি APK-র ভিতরে ঢুকবে — যে কেউ তা বের করে ফেলতে পারে। নিজের প্রজেক্ট আর নিজের চাবি হলেই বসান।", "Remember: the key will be embedded in the APK — anyone can extract it. Only add it for your own project with your own key.")}
                </p>
              )}
            </div>
          ))}
          {needs.blocked.length > 0 && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-[11px] leading-relaxed text-red-600 dark:text-red-300">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              {L(`এই গোপন চাবি APK-তে দেওয়া যাবে না (${needs.blocked.join(", ")}) — এগুলো শুধু নিজের সার্ভারেই রাখুন।`, `These secret keys must never go into an APK (${needs.blocked.join(", ")}) — keep them on your own server only.`)}
            </p>
          )}
          {needs.groups.length > 0 && (
            <p className="mt-3 text-[11px] text-slate-400">{L("যেটা লাগবে না খালি রেখে দিন — বিল্ড তবু শুরু হবে, শুধু ওই ফিচারটা কাজ নাও করতে পারে। হোস্টিংয়ের (যেমন Hostinger) জন্য আলাদা কিছু লাগে না — অ্যাপ কোনো API ঠিকানা ব্যবহার করলে সেটা উপরে অন্যান্য সেটিংসে ধরা পড়বে।", "Leave anything you don't need empty — the build still starts, that feature just may not work. Hosting (such as Hostinger) needs nothing extra — if the app uses an API address it shows up under Other settings above.")}</p>
          )}
        </div>
      )}

      {/* Basic settings */}
      <div className="card mt-6 p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">{L("অ্যাপের নাম (ঐচ্ছিক)", "Application name (optional)")}</label>
            <input className="input" value={appName} onChange={(e) => setAppName(e.target.value)} placeholder={L("আমার দারুণ অ্যাপ", "My Awesome App")} />
          </div>
          <div>
            <label className="label">{L("অ্যাপ আইকন (ঐচ্ছিক)", "App icon (optional)")}</label>
            <button type="button" className="btn-ghost w-full" onClick={() => iconInput.current?.click()}>
              <ImagePlus size={17} /> {iconFile ? iconFile.name : L("একটি PNG আইকন বাছাই করুন", "Choose a PNG icon")}
            </button>
            <input ref={iconInput} type="file" accept="image/png,image/jpeg" className="hidden"
              onChange={(e) => setIconFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>

        <div className="mt-5">
          <label className="label">{L("আউটপুট ফরম্যাট", "Output format")}</label>
          <div className="flex flex-wrap gap-2">
            {([
              { key: "apk", label: "APK" },
              { key: "aab", label: "AAB" },
              { key: "both", label: L("APK + AAB দুটোই", "APK + AAB both") },
            ] as const).map((o) => (
              <button key={o.key} type="button" onClick={() => setOutputFormat(o.key)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${outputFormat === o.key ? "bg-accent-500 text-white" : "border border-slate-300 dark:border-white/15"}`}>
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {outputFormat === "apk" && L("APK সরাসরি ফোনে ইনস্টল করা যায় — বন্ধুদের পাঠানো বা নিজে পরীক্ষার জন্য।", "An APK installs directly on a phone — for testing or sharing with friends.")}
            {outputFormat === "aab" && L("AAB হলো Google Play Store-এ আপলোডের ফরম্যাট। এটি সরাসরি ফোনে ইনস্টল করা যায় না।", "An AAB is the format Google Play Store accepts for uploads. It cannot be installed on a phone directly.")}
            {outputFormat === "both" && L("দুটোই তৈরি হবে — APK নিজে ইনস্টলের জন্য, AAB Play Store-এ আপলোডের জন্য। বিল্ডে একটু বেশি সময় লাগতে পারে।", "Both will be built — the APK for installing yourself, the AAB for uploading to the Play Store. The build may take a little longer.")}
          </p>
        </div>

        <button type="button" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-accent-500"
          onClick={() => setShowAdvanced((v) => !v)}>
          {L("উন্নত সেটিংস", "Advanced settings")} <ChevronDown size={16} className={showAdvanced ? "rotate-180 transition" : "transition"} />
        </button>
        {showAdvanced && (
          <div className="mt-4 grid gap-5 border-t border-slate-200 pt-5 dark:border-white/10 sm:grid-cols-2">
            <div>
              <label className="label">{L("প্যাকেজের নাম", "Package name")}</label>
              <input className="input" value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder={effectivePackage} />
              {!packageValid && <p className="mt-1 text-xs text-red-500">{L("ভুল ফরম্যাট — ছোট হাতের অক্ষরে লিখুন, যেমন com.yourname.app", "Invalid format — use lowercase, e.g. com.yourname.app")}</p>}
              <p className="mt-1 text-xs text-slate-400">{L("খালি রাখলে নিজে থেকে তৈরি হবে", "Leave empty to auto-generate")}: {effectivePackage}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{L("সংস্করণের নাম", "Version name")}</label>
                <input className="input" value={versionName} onChange={(e) => setVersionName(e.target.value)} />
              </div>
              <div>
                <label className="label">{L("সংস্করণ কোড", "Version code")}</label>
                <input className="input" type="number" min={1} value={versionCode} onChange={(e) => setVersionCode(Number(e.target.value) || 1)} />
              </div>
            </div>
            <div>
              <label className="label">{L("বিল্ডের ধরন", "Build type")}</label>
              <div className="flex gap-2">
                {(["debug", "release"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setBuildType(t)}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold capitalize transition ${buildType === t ? "bg-accent-500 text-white" : "border border-slate-300 dark:border-white/15"}`}>
                    {t}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-400">{L("Debug যেকোনো জায়গায় ইনস্টল হয়। Release সাইনবিহীন থাকে, যদি না পরে নিজের signing key সেট করেন।", "Debug installs anywhere. Release is unsigned unless you configure your own signing key later.")}</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label"><KeyRound size={13} className="mr-1 inline" />{L("এনভায়রনমেন্ট চাবি (ঐচ্ছিক)", "Environment keys (optional)")}</label>
              <p className="mb-2 text-xs leading-relaxed text-slate-400">
                {L("আপনার অ্যাপে লগইন বা ডেটার জন্য Supabase-এর মতো সার্ভিস লাগলে তার চাবি এখানে বসান। চাবিগুলো বিল্ডের আগে আপনার ZIP-এর ভেতরে .env ফাইল হিসেবে ঢুকিয়ে দেওয়া হয়, তাই APK-তেও লগইন চলবে। শুধু পাবলিক চাবি (anon key) বসাবেন — service_role গোপন চাবি কখনোই নয়, কারণ APK থেকে যে কেউ তা বের করে ফেলতে পারে।", "If your app needs a backend such as Supabase for login or data, put its keys here. They are written into a .env file inside your ZIP before the build, so login works in the APK too. Only use public keys (the anon key) — never the service_role secret, because anyone can extract keys from an APK.")}
              </p>
              <div className="mb-2 flex flex-wrap gap-2">
                <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEnvVars((rows) => [...rows, { key: "VITE_SUPABASE_URL", value: "" }])}>
                  <Plus size={13} /> Supabase URL
                </button>
                <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEnvVars((rows) => [...rows, { key: "VITE_SUPABASE_ANON_KEY", value: "" }])}>
                  <Plus size={13} /> Supabase Anon Key
                </button>
              </div>
              {envVars.map((row, i) => (
                <div key={i} className="mb-2 flex gap-2">
                  <input className="input !w-2/5 font-mono text-xs" value={row.key} placeholder="VITE_SUPABASE_URL"
                    onChange={(e) => setEnvVars((rows) => rows.map((r, j) => (j === i ? { ...r, key: e.target.value } : r)))} />
                  <input className="input flex-1 font-mono text-xs" value={row.value} placeholder={L("মানটি বসান", "Paste the value")}
                    onChange={(e) => setEnvVars((rows) => rows.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))} />
                  <button type="button" className="btn-ghost !px-2.5" aria-label={L("মুছুন", "Remove")}
                    onClick={() => setEnvVars((rows) => rows.filter((_, j) => j !== i))}>
                    <X size={15} />
                  </button>
                </div>
              ))}
              <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-accent-500"
                onClick={() => setEnvVars((rows) => [...rows, { key: "", value: "" }])}>
                <Plus size={13} /> {L("আরেকটি চাবি যোগ করুন", "Add another key")}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          <AlertTriangle className="mt-0.5 shrink-0" size={18} /> <p>{error}</p>
        </div>
      )}

      <button className="btn-primary mt-6 w-full py-4 text-base" disabled={!zipFile || !detection || detection.type === "unknown" || Boolean(busy) || !canBuildReal || Boolean(buildBlock)}
        onClick={() => void startBuild()}>
        {busy ? <Loader2 size={19} className="animate-spin" /> : buildBlock ? <Ban size={19} /> : <Hammer size={19} />}
        {buildBlock ? L("এখন বিল্ড বন্ধ আছে", "Builds are stopped right now") : canBuildReal ? L("বিল্ড করুন", "Build") : isSupabaseConfigured ? L("বিল্ড করতে সাইন ইন করুন", "Sign in to build") : L("বিল্ড করুন (ব্যাকএন্ড সেটআপ লাগবে)", "Build (backend setup required)")}
      </button>
      {busy && (
        <p className="mt-5 flex items-center justify-center gap-2 text-sm text-accent-500">
          <Loader2 size={16} className="animate-spin" /> {busy}
        </p>
      )}
      {detection && detection.type !== "unknown" && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={14} /> {L("আপনার প্রজেক্ট প্রস্তুত। বিল্ড চলে ফ্রি GitHub Actions রানারে আর সাধারণত কয়েক মিনিট লাগে।", "Your project is ready. The build runs on a free GitHub Actions runner and usually takes a few minutes.")}
        </p>
      )}
    </div>
  );
}
