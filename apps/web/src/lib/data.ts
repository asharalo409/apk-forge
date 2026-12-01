import { supabase } from "./supabase";
import type { Build, BuildLog, BuildWorker, Profile, Project, UsageLimits } from "./types";

/**
 * Data access layer. Every function talks to the real Supabase backend and
 * relies on Row Level Security. When Supabase is not configured these return
 * empty results and the UI shows the setup state — nothing is faked.
 */

export async function fetchMyBuilds(): Promise<Build[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("builds").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data as Build[]) ?? [];
}

export async function fetchMyProjects(): Promise<Project[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("projects").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data as Project[]) ?? [];
}

export async function fetchBuild(id: string): Promise<Build | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("builds").select("*").eq("id", id).single();
  if (error) return null;
  return data as Build;
}

export async function fetchBuildLogs(buildId: string): Promise<BuildLog[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("build_logs").select("*").eq("build_id", buildId).order("created_at", { ascending: true }).limit(500);
  if (error) throw error;
  return (data as BuildLog[]) ?? [];
}

export async function cancelBuild(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("builds")
    .update({ status: "cancelled", completed_at: new Date().toISOString() })
    .eq("id", id).not("status", "in", '("completed","failed","cancelled","unsupported")');
  if (error) throw error;
}

export async function fetchWorkers(): Promise<BuildWorker[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("build_workers").select("*").order("worker_name");
  if (error) return [];
  return (data as BuildWorker[]) ?? [];
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return []; // RLS: non-admins only receive their own row.
  return (data as Profile[]) ?? [];
}

export async function fetchSystemSettings(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data, error } = await supabase.from("system_settings").select("setting_key, setting_value");
  if (error) return {};
  const out: Record<string, string> = {};
  for (const row of data ?? []) out[row.setting_key as string] = row.setting_value as string;
  return out;
}

/** All builds visible to the caller — for admins RLS returns everyone's (limit 500). */
export async function fetchAllBuilds(): Promise<Build[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("builds").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return [];
  return (data as Build[]) ?? [];
}

/** The signed-in user's own usage limits row (RLS: own row only). */
export async function fetchMyUsageLimits(userId: string): Promise<UsageLimits | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("usage_limits").select("*").eq("user_id", userId).single();
  if (error) return null;
  return data as UsageLimits;
}

/** Every user's usage limits — only admins receive all rows (RLS). */
export async function fetchAllUsageLimits(): Promise<UsageLimits[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("usage_limits").select("*").limit(500);
  if (error) return [];
  return (data as UsageLimits[]) ?? [];
}

/** Admin: change a user's build switch and/or daily build limit. */
export async function updateUsageLimits(userId: string, patch: Partial<Pick<UsageLimits, "builds_enabled" | "daily_build_limit" | "daily_upload_limit">>): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("usage_limits").update(patch).eq("user_id", userId);
  if (error) throw error;
}

/** Update a profile: own display name (any user) or role (admins, via RLS policy). */
export async function updateProfile(userId: string, patch: Partial<Pick<Profile, "display_name" | "role">>): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
}

/** Admin: save one system setting (upsert on setting_key). */
export async function updateSystemSetting(key: string, value: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("system_settings")
    .upsert({ setting_key: key, setting_value: value }, { onConflict: "setting_key" });
  if (error) throw error;
}

/** Creates a short-lived signed download URL for a finished APK (owner only, via RLS). */
export async function getApkDownloadUrl(apkPath: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from("apks").createSignedUrl(apkPath, 600);
  if (error) return null;
  return data.signedUrl;
}

/** SHA-256 hex of a string — used to store only the hash of a build token. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
