import { supabase, dispatchBuildUrl, supabaseAnonKey } from "./supabase";
import { L } from "./lang";
import type { Build, BuildLog, BuildReport, BuildReview, BuildWorker, DownloadEvent, Profile, Project, PublicBuild, SupportMessage, SupportReply, UsageLimits } from "./types";

/**
 * Data access layer. Every function talks to the real Supabase backend and
 * relies on Row Level Security. When Supabase is not configured these return
 * empty results and the UI shows the setup state — nothing is faked.
 */

export async function fetchMyBuilds(): Promise<Build[]> {
  if (!supabase) return [];
  // Filter to the signed-in user's own builds explicitly: RLS also returns
  // other users' PUBLIC builds, and those belong in the gallery, not here.
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return [];
  const { data, error } = await supabase.from("builds").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(100);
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

/**
 * Re-run a build: creates a NEW build row for the same project with the same
 * app settings, then asks the API to dispatch the runner — exactly like a
 * fresh build from the Builder. The original ZIP is still in storage, so
 * nothing needs to be uploaded again. Throws with the server's real message
 * when dispatch fails, so the UI can show why.
 */
export async function rerunBuild(old: Build): Promise<string> {
  if (!supabase) throw new Error("Supabase is not configured.");
  if (!old.project_id) throw new Error(L("এই বিল্ডের প্রজেক্ট খুঁজে পাওয়া যায়নি, তাই আবার চালানো যাচ্ছে না।", "This build's project could not be found, so it cannot be run again."));
  // The new build belongs to whoever presses re-run: the builds table only
  // allows inserting rows whose user_id is the signed-in user (RLS), which
  // also matters when an admin re-runs someone else's build.
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) throw new Error(L("আবার বিল্ড করতে সাইন ইন করা থাকতে হবে।", "You must be signed in to build again."));
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  // Carry the app icon over to the re-run. The first build of a project
  // holds the icon_path (picked by the user or lifted from the ZIP); a
  // re-run created from any later build of the same project reuses it, so
  // the Downloads/Gallery card keeps showing the real app icon instead of
  // falling back to the generic glyph (his Noor build, 2026-12-05).
  let iconPath: string | null = old.icon_path ?? null;
  if (!iconPath) {
    const { data: sib } = await supabase.from("builds").select("icon_path").eq("project_id", old.project_id).not("icon_path", "is", null).order("created_at", { ascending: true }).limit(1);
    iconPath = (sib?.[0]?.icon_path as string | undefined) ?? null;
  }
  const row: Record<string, unknown> = {
    user_id: uid, project_id: old.project_id, status: "queued", progress: 5,
    app_name: old.app_name, package_name: old.package_name,
    version_name: old.version_name, version_code: old.version_code, build_type: old.build_type,
    output_format: old.output_format ?? "apk",
    icon_path: iconPath,
    report_token_hash: tokenHash,
  };
  let { data, error } = await supabase.from("builds").insert(row).select("*").single();
  // Migrations 0004/0014 add output_format/icon_path; if the live database
  // does not have a column yet, retry without it so re-runs keep working
  // in the meantime.
  if (error && /(output_format|icon_path)/.test(error.message)) {
    delete row.output_format;
    delete row.icon_path;
    ({ data, error } = await supabase.from("builds").insert(row).select("*").single());
  }
  if (error || !data) throw new Error(error?.message ?? L("নতুন বিল্ড তৈরি করা যায়নি।", "Could not create the new build."));
  const build = data as Build;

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
    throw new Error(j.error || j.message || L(`বিল্ড সার্ভার অনুরোধটি ফিরিয়ে দিয়েছে (HTTP ${resp.status})।`, `The build server refused the request (HTTP ${resp.status}).`));
  }
  return build.id;
}

/**
 * Delete a build permanently: removes the APK file from storage (best
 * effort) and deletes the build row — its logs are removed automatically
 * by the database cascade. RLS ensures users can only delete their own.
 */
export async function deleteBuild(build: Build): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const files = [build.apk_file_path, build.aab_file_path].filter((p): p is string => Boolean(p));
  if (files.length) {
    try { await supabase.storage.from("apks").remove(files); } catch { /* file cleanup is best effort */ }
  }
  if (build.preview_file_path) {
    try { await supabase.storage.from("previews").remove([build.preview_file_path]); } catch { /* best effort */ }
  }
  const { error } = await supabase.from("builds").delete().eq("id", build.id);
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

/**
 * Public gallery: completed builds their owners chose to share. RLS only
 * returns public rows to other users (admins and owners also see their own),
 * so this filters to is_public rows with a real APK and attaches the
 * builder's display name from their profile.
 */
export async function fetchPublicBuilds(): Promise<PublicBuild[]> {
  if (!supabase) return [];
  // The public_builds view (migration 0005) is readable by everyone —
  // including logged-out visitors — and already filters to public,
  // completed builds with an APK, adding the builder's display name.
  const { data, error } = await supabase
    .from("public_builds")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []).map((row) => {
    const r = row as Build & { builder_name?: string | null };
    return { ...r, builder_name: r.builder_name || L("একজন ব্যবহারকারী", "A user") } as PublicBuild;
  });
}

/** All reviews for the given builds, newest first (public_reviews view —
 *  readable by everyone, guests included). */
export async function fetchReviews(buildIds: string[]): Promise<BuildReview[]> {
  if (!supabase || buildIds.length === 0) return [];
  const { data, error } = await supabase
    .from("public_reviews")
    .select("*")
    .in("build_id", buildIds)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return [];
  return (data ?? []).map((row) => {
    const r = row as BuildReview & { reviewer_name?: string | null };
    return { ...r, reviewer_name: r.reviewer_name || L("একজন ব্যবহারকারী", "A user") } as BuildReview;
  });
}

/** Create or update the signed-in user's own review of a build. */
export async function upsertReview(buildId: string, userId: string, rating: number, comment: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase
    .from("build_reviews")
    .upsert({ build_id: buildId, user_id: userId, rating, comment }, { onConflict: "build_id,user_id" });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Delete the signed-in user's own review of a build. */
export async function deleteMyReview(buildId: string, userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from("build_reviews").delete().eq("build_id", buildId).eq("user_id", userId);
  return !error;
}

/** Send a help message to the admin from the Help page. The screenshot (if
 *  any) goes to the private support-images bucket first. After the row is
 *  saved, the support-notify edge function is pinged (fire-and-forget) so
 *  the admin also gets an email — it no-ops until its secrets are set. */
export async function sendSupportMessage(input: {
  userId: string | null;
  name: string;
  message: string;
  image: File | null;
}): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  let imagePath: string | null = null;
  if (input.image) {
    const safe = input.image.name.replace(/[^\w.\-]+/g, "_").slice(-60);
    imagePath = `${input.userId ?? "guest"}/${Date.now()}-${safe}`;
    const { error: upErr } = await supabase.storage.from("support-images").upload(imagePath, input.image, {
      contentType: input.image.type || "image/png",
      upsert: false,
    });
    if (upErr) throw upErr;
  }
  const { error } = await supabase.from("support_messages").insert({
    user_id: input.userId,
    name: input.name.trim().slice(0, 80),
    message: input.message.trim().slice(0, 2000),
    image_path: imagePath,
  });
  if (error) throw error;
  void supabase.functions.invoke("support-notify", {
    body: { name: input.name, message: input.message.slice(0, 500), hasImage: Boolean(imagePath) },
  }).catch(() => undefined);
}

/** One public build by id, read through the public_builds view — used by
 *  the Preview page when the build belongs to someone else (the builds
 *  table itself stays closed to non-owners). */
export async function fetchPublicBuildById(id: string): Promise<PublicBuild | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("public_builds").select("*").eq("id", id).single();
  if (error) return null;
  return data as PublicBuild;
}

/** Admin: all support messages, newest first (RLS: admins only). */
export async function fetchSupportMessages(): Promise<SupportMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("support_messages").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return [];
  return (data as SupportMessage[]) ?? [];
}

/** Report a public build (signed-in users). Returns false when the table is not set up yet. */
export async function submitBuildReport(buildId: string, reason: string): Promise<boolean> {
  if (!supabase) return false;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { error } = await supabase.from("build_reports").insert({ build_id: buildId, reporter_id: user.id, reason });
  return !error;
}

/** Admin: list all build reports, newest first. */
export async function fetchBuildReports(): Promise<BuildReport[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("build_reports").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return [];
  return (data as BuildReport[]) ?? [];
}

/** Admin: mark a report resolved. */
export async function setReportStatus(id: string, status: "open" | "resolved"): Promise<void> {
  if (!supabase) return;
  await supabase.from("build_reports").update({ status }).eq("id", id);
}

/** Admin: mark a support message open/resolved. */
export async function setSupportStatus(id: string, status: "open" | "resolved"): Promise<void> {
  if (!supabase) return;
  await supabase.from("support_messages").update({ status }).eq("id", id);
}

/** Admin: delete a support message AND its screenshot file, so the
 *  storage space is actually freed (needs migration 0012's delete policy). */
export async function deleteSupportMessage(id: string, imagePath?: string | null): Promise<void> {
  if (!supabase) return;
  await supabase.from("support_messages").delete().eq("id", id);
  if (imagePath) {
    await supabase.storage.from("support-images").remove([imagePath]).catch(() => undefined);
  }
}

/** Chat threads of the given support messages, grouped by message id. */
export async function fetchSupportReplies(messageIds: string[]): Promise<Record<string, SupportReply[]>> {
  if (!supabase || messageIds.length === 0) return {};
  const { data, error } = await supabase.from("support_replies").select("*")
    .in("message_id", messageIds).order("created_at", { ascending: true }).limit(1000);
  if (error) return {};
  const out: Record<string, SupportReply[]> = {};
  for (const r of (data as SupportReply[]) ?? []) {
    (out[r.message_id] ??= []).push(r);
  }
  return out;
}

/** Post one chat message into a support thread (sender or admin), with an
 *  optional image — uploaded to support-images under chat/<messageId>/. */
export async function addSupportReply(input: {
  messageId: string;
  senderId: string;
  isAdmin: boolean;
  body: string;
  image?: File | null;
}): Promise<SupportReply | null> {
  if (!supabase) return null;
  let imagePath: string | null = null;
  if (input.image) {
    const safe = input.image.name.replace(/[^\w.\-]+/g, "_").slice(-60);
    imagePath = `chat/${input.messageId}/${Date.now()}-${safe}`;
    const { error: upErr } = await supabase.storage.from("support-images").upload(imagePath, input.image, {
      contentType: input.image.type || "image/png",
      upsert: false,
    });
    if (upErr) return null;
  }
  const { data, error } = await supabase.from("support_replies").insert({
    message_id: input.messageId,
    sender_id: input.senderId,
    is_admin: input.isAdmin,
    body: input.body.trim().slice(0, 2000),
    image_path: imagePath,
  }).select("*").single();
  if (error) return null;
  return data as SupportReply;
}

/** Delete one chat message from a support thread (admin, or its sender). */
export async function deleteSupportReply(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from("support_replies").delete().eq("id", id);
  return !error;
}

/** Stamp "this side has now read the thread" (WhatsApp-style blue ticks
 *  for the other side). Fire-and-forget. */
export async function markSupportRead(messageIds: string[], side: "admin" | "user"): Promise<void> {
  if (!supabase || messageIds.length === 0) return;
  const patch = side === "admin"
    ? { admin_last_read_at: new Date().toISOString() }
    : { user_last_read_at: new Date().toISOString() };
  await supabase.from("support_messages").update(patch).in("id", messageIds).then(() => undefined, () => undefined);
}

/** The signed-in user's own support messages (with admin replies), newest first. */
export async function fetchMySupportMessages(userId: string): Promise<SupportMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("support_messages").select("*")
    .eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
  if (error) return [];
  return (data as SupportMessage[]) ?? [];
}

/** Admin: short-lived signed URL for a support screenshot. */
export async function getSupportImageUrl(path: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from("support-images").createSignedUrl(path, 600);
  if (error) return null;
  return data.signedUrl;
}

/** Admin: all download events, newest first (RLS: admins only). */
export async function fetchDownloadEvents(): Promise<DownloadEvent[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("download_events").select("*").order("created_at", { ascending: false }).limit(2000);
  if (error) return [];
  return (data as DownloadEvent[]) ?? [];
}

/** Owner (or admin) flips a build between private and public. */
export async function setBuildPublic(id: string, value: boolean): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("builds").update({ is_public: value }).eq("id", id);
  if (error) throw error;
}

/** Creates a short-lived signed download URL for a finished APK (owner, admin, or anyone for a public build — via RLS). */
export async function getApkDownloadUrl(apkPath: string, track = true): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from("apks").createSignedUrl(apkPath, 600);
  if (error) return null;
  if (track) void logDownload(apkPath);
  return data.signedUrl;
}

/** Signed download URL for a build's preview ZIP (owner or admin, via the
 *  previews bucket policy). */
export async function getPreviewDownloadUrl(previewPath: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from("previews").createSignedUrl(previewPath, 600);
  if (error) return null;
  return data.signedUrl;
}

/** Fire-and-forget download logging for the admin per-user counts
 *  (migration 0007). Never throws and never blocks the download. */
async function logDownload(path: string): Promise<void> {
  try {
    if (!supabase) return;
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) return;
    let buildId: string | null = null;
    const { data: rows } = await supabase
      .from("builds")
      .select("id")
      .or(`apk_file_path.eq.${path},aab_file_path.eq.${path}`)
      .limit(1);
    if (rows && rows.length > 0) buildId = (rows[0] as { id: string }).id;
    await supabase.from("download_events").insert({
      user_id: uid,
      build_id: buildId,
      kind: path.toLowerCase().endsWith(".aab") ? "aab" : "apk",
    });
  } catch { /* logging must never break a download */ }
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
