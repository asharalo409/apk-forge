export type Page = "home" | "builder" | "console" | "downloads" | "gallery" | "dashboard" | "docs" | "tools" | "admin" | "auth" | "settings" | "help" | "preview" | "privacy" | "terms";

export type ProjectType = "static" | "react" | "vite" | "native-android" | "hybrid" | "unknown";

export type BuildStatus =
  | "queued" | "uploading" | "inspecting" | "detecting" | "preparing"
  | "installing" | "compiling" | "generating" | "validating" | "storing"
  | "completed" | "failed" | "cancelled" | "unsupported";

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  project_name: string;
  original_file_path: string | null;
  detected_type: ProjectType | null;
  detected_framework: string | null;
  status: string;
  created_at: string;
}

export interface Build {
  id: string;
  user_id: string;
  project_id: string | null;
  status: BuildStatus;
  progress: number;
  app_name: string | null;
  package_name: string | null;
  version_name: string;
  version_code: number;
  build_type: "debug" | "release";
  output_format: "apk" | "aab" | "both";
  apk_file_path: string | null;
  aab_file_path: string | null;
  preview_file_path: string | null;
  preview_size: number | null;
  icon_path: string | null;
  is_public: boolean;
  apk_size: number | null;
  aab_size: number | null;
  checksum: string | null;
  aab_checksum: string | null;
  error_message: string | null;
  worker_name: string | null;
  created_at: string;
  completed_at: string | null;
}

/** A public build as shown in the gallery, with its builder's display name. */
export interface PublicBuild extends Build {
  builder_name: string;
}

/** A report about a public build in the gallery (moderation). */
export interface BuildReport {
  id: string;
  build_id: string;
  reporter_id: string;
  reason: "malware" | "inappropriate" | "copied" | "other";
  status: "open" | "resolved";
  created_at: string;
}

/** A help message sent to the admin from the Help page, with an optional
 *  screenshot stored in the private support-images bucket. */
export interface SupportMessage {
  id: string;
  user_id: string | null;
  name: string;
  message: string;
  image_path: string | null;
  status: "open" | "resolved";
  admin_last_read_at: string | null;
  user_last_read_at: string | null;
  created_at: string;
}

/** One message inside a support chat thread (sender <-> admin). */
export interface SupportReply {
  id: string;
  message_id: string;
  sender_id: string | null;
  is_admin: boolean;
  body: string;
  image_path: string | null;
  created_at: string;
}

/** One logged download (APK or AAB) — powers the admin per-user counts. */
export interface DownloadEvent {
  id: number;
  user_id: string;
  build_id: string | null;
  kind: string;
  created_at: string;
}

/** One user's review of a public build (star rating + comment). */
export interface BuildReview {
  id: string;
  build_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name: string;
}

export interface BuildLog {
  id: number;
  build_id: string;
  log_level: "info" | "warn" | "error" | "success";
  message: string;
  created_at: string;
}

export interface UsageLimits {
  id: string;
  user_id: string;
  daily_build_limit: number;
  daily_upload_limit: number;
  builds_used_today: number;
  usage_date: string;
  builds_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface BuildWorker {
  id: string;
  worker_name: string;
  status: "online" | "busy" | "offline";
  active_jobs: number;
  last_heartbeat: string | null;
}

export interface DetectionResult {
  type: ProjectType;
  framework: string;
  rootDir: string;
  confidence: number;
  reasons: string[];
}

import { dateLocale, L } from "./lang";

/** Stage list with labels in the current language (call during render). */
export function buildStages(): { key: BuildStatus; label: string }[] {
  return [
    { key: "uploading", label: L("ZIP আপলোড হচ্ছে", "Uploading ZIP") },
    { key: "inspecting", label: L("প্রজেক্ট যাচাই হচ্ছে", "Inspecting project") },
    { key: "detecting", label: L("প্রজেক্টের ধরন শনাক্ত হচ্ছে", "Detecting project type") },
    { key: "preparing", label: L("বিল্ডের পরিবেশ তৈরি হচ্ছে", "Preparing build environment") },
    { key: "installing", label: L("ডিপেন্ডেন্সি ইনস্টল হচ্ছে", "Installing dependencies") },
    { key: "compiling", label: L("অ্যাপ কম্পাইল হচ্ছে", "Compiling application") },
    { key: "generating", label: L("Android APK তৈরি হচ্ছে", "Generating Android APK") },
    { key: "validating", label: L("APK যাচাই হচ্ছে", "Validating APK") },
    { key: "storing", label: L("APK আপলোড হচ্ছে", "Uploading APK") },
    { key: "completed", label: L("সম্পন্ন", "Completed") },
  ];
}

export function isTerminal(status: BuildStatus): boolean {
  return ["completed", "failed", "cancelled", "unsupported"].includes(status);
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(dateLocale(), {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
