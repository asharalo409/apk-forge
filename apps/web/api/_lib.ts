// APK Forge — shared helpers for the Vercel-style API handlers in this folder.
// These run server-side only. The service-role key is read from the server
// environment and is NEVER sent to the browser or to build runners.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query: Record<string, string | string[]>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (data?: string) => void;
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isBackendConfigured(): boolean {
  return Boolean(SUPABASE_URL && ANON_KEY);
}

/** Client bound to the caller's JWT — Row Level Security fully applies. */
export function userClient(req: ApiRequest): SupabaseClient {
  const auth = req.headers.authorization;
  const authHeader = Array.isArray(auth) ? auth[0] : auth;
  return createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: authHeader ? { Authorization: authHeader } : {} },
  });
}

/** Service-role client. Server-side only; bypasses RLS — use carefully. */
export function adminClient(): SupabaseClient {
  if (!SERVICE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured on the server.");
  return createClient(SUPABASE_URL, SERVICE_KEY);
}

export async function requireUser(req: ApiRequest, res: ApiResponse) {
  const client = userClient(req);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    res.status(401).json({ error: "Sign-in required." });
    return null;
  }
  return { client, user: data.user };
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function methodGuard(req: ApiRequest, res: ApiResponse, method: string): boolean {
  if (req.method !== method) {
    res.status(405).json({ error: `Method not allowed. Use ${method}.` });
    return false;
  }
  return true;
}

export function bodyOf<T>(req: ApiRequest): T {
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body) as T; } catch { return {} as T; }
  }
  return (req.body ?? {}) as T;
}

/** File-list based project detection (same rules as scripts/detect.mjs). */
export function detectFromFileList(rawFiles: string[]) {
  const files = rawFiles.filter((f) => !f.endsWith("/")).map((f) => f.replace(/^\.\//, ""));
  const set = new Set(files.map((f) => f.toLowerCase()));
  const dirs = new Set<string>(["."]);
  for (const f of files) {
    const parts = f.split("/");
    if (parts.length > 1) dirs.add(parts.slice(0, -1).join("/"));
  }
  const inDir = (dir: string, name: string) => (dir === "." ? set.has(name) : set.has(`${dir}/${name}`));
  let best: { type: string; framework: string; rootDir: string; confidence: number; reasons: string[] } | null = null;
  for (const dir of dirs) {
    const reasons: string[] = [];
    let nativeScore = 0;
    if (inDir(dir, "settings.gradle") || inDir(dir, "settings.gradle.kts")) { nativeScore += 30; reasons.push("settings.gradle পাওয়া গেছে"); }
    if (inDir(dir, "build.gradle") || inDir(dir, "build.gradle.kts")) { nativeScore += 25; reasons.push("build.gradle পাওয়া গেছে"); }
    if (set.has(dir === "." ? "app/src/main/androidmanifest.xml" : `${dir}/app/src/main/androidmanifest.xml`)) { nativeScore += 30; reasons.push("AndroidManifest.xml পাওয়া গেছে"); }
    if (inDir(dir, "gradlew")) { nativeScore += 15; reasons.push("Gradle wrapper পাওয়া গেছে"); }
    let webScore = 0;
    if (inDir(dir, "index.html")) { webScore += 30; reasons.push("index.html পাওয়া গেছে"); }
    if (inDir(dir, "package.json")) { webScore += 20; reasons.push("package.json পাওয়া গেছে"); }
    if (["vite.config.js", "vite.config.ts", "vite.config.mjs"].some((n) => inDir(dir, n))) { webScore += 20; reasons.push("Vite config পাওয়া গেছে"); }
    if (inDir(dir, "capacitor.config.ts") || inDir(dir, "capacitor.config.json")) { webScore += 15; reasons.push("Capacitor config পাওয়া গেছে"); }
    let candidate = null as null | { type: string; framework: string; rootDir: string; confidence: number; reasons: string[] };
    if (nativeScore >= 55 && nativeScore >= webScore) {
      candidate = { type: "native-android", framework: "Android (Gradle)", rootDir: dir, confidence: nativeScore, reasons };
    } else if (webScore >= 30) {
      const hasVite = ["vite.config.js", "vite.config.ts", "vite.config.mjs"].some((n) => inDir(dir, n));
      const hasCap = inDir(dir, "capacitor.config.ts") || inDir(dir, "capacitor.config.json");
      candidate = {
        type: hasCap ? "hybrid" : hasVite ? "vite" : inDir(dir, "package.json") ? "react" : "static",
        framework: hasCap ? "Capacitor হাইব্রিড অ্যাপ" : hasVite ? "Vite web app" : inDir(dir, "package.json") ? "JavaScript web app (package.json)" : "স্ট্যাটিক ওয়েবসাইট (HTML/CSS/JS)",
        rootDir: dir, confidence: webScore, reasons,
      };
    }
    if (candidate && (!best || candidate.confidence > best.confidence)) best = candidate;
  }
  return best ?? { type: "unknown", framework: "অজানা", rootDir: ".", confidence: 0, reasons: ["No index.html, package.json or Android Gradle project found."] };
}
