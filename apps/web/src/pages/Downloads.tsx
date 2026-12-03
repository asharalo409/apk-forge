import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Download, FileDown, Globe, Loader2, Lock, RotateCcw, Smartphone, Timer, Trash2 } from "lucide-react";
import { deleteBuild, fetchMyBuilds, getApkDownloadUrl, rerunBuild, setBuildPublic } from "../lib/data";
import { formatClock } from "../lib/progress";
import { formatBytes, formatDate, isTerminal, type Build, type Page } from "../lib/types";
import { EmptyState, PageHeader, SetupBanner, StatusBadge, Toggle } from "../components/ui";
import { BuildListSkeleton } from "../components/skeletons";
import { L } from "../lib/lang";

/* Live counting clock on a running build's card — ticks every second so the
   elapsed time is visible right where the build is listed. */
function ElapsedChip({ createdAt }: { createdAt: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const secs = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000));
  return (
    <span className="badge bg-accent-500/10 font-mono text-accent-600 dark:text-accent-300">
      <Timer size={12} /> {formatClock(secs)}
    </span>
  );
}

export default function Downloads({ onNavigate }: { onNavigate: (p: Page, buildId?: string) => void }) {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrFor, setQrFor] = useState<{ build: Build; url: string } | null>(null);
  const [busyId, setBusyId] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  useEffect(() => {
    fetchMyBuilds().then(setBuilds).catch(() => setBuilds([])).finally(() => setLoading(false));
  }, []);

  async function download(build: Build) {
    if (!build.apk_file_path) return; // never offer a download without a real APK
    setBusyId(build.id);
    const url = await getApkDownloadUrl(build.apk_file_path);
    setBusyId("");
    if (url) window.open(url, "_blank");
  }

  async function downloadAab(build: Build) {
    if (!build.aab_file_path) return; // never offer a download without a real AAB
    setBusyId(build.id);
    const url = await getApkDownloadUrl(build.aab_file_path);
    setBusyId("");
    if (url) window.open(url, "_blank");
  }

  async function rerun(b: Build) {
    setBusyId(b.id); setActionMsg("");
    try { const newId = await rerunBuild(b); onNavigate("console", newId); }
    catch (e) { setActionMsg(e instanceof Error ? e.message : L("আবার বিল্ড শুরু করা যায়নি।", "Could not start the build again.")); setBusyId(""); }
  }

  async function remove(b: Build) {
    if (!window.confirm(L("এই বিল্ডটি স্থায়ীভাবে মুছে ফেলবেন? এর APK ফাইল আর লগও মুছে যাবে।", "Delete this build permanently? Its APK file and logs will also be deleted."))) return;
    setBusyId(b.id); setActionMsg("");
    try { await deleteBuild(b); setBuilds((prev) => prev.filter((x) => x.id !== b.id)); }
    catch (e) { setActionMsg(e instanceof Error ? e.message : L("বিল্ড মোছা যায়নি।", "Could not delete the build.")); }
    finally { setBusyId(""); }
  }

  async function togglePublic(b: Build, next: boolean) {
    setBusyId(b.id); setActionMsg("");
    // Optimistic flip; rolled back if the database refuses.
    setBuilds((prev) => prev.map((x) => (x.id === b.id ? { ...x, is_public: next } : x)));
    try { await setBuildPublic(b.id, next); }
    catch (e) {
      setBuilds((prev) => prev.map((x) => (x.id === b.id ? { ...x, is_public: !next } : x)));
      setActionMsg(e instanceof Error ? e.message : L("পাবলিক সেটিং বদলানো যায়নি।", "Could not change the public setting."));
    } finally { setBusyId(""); }
  }

  async function showQr(build: Build) {
    if (!build.apk_file_path) return;
    setBusyId(build.id);
    const url = await getApkDownloadUrl(build.apk_file_path);
    setBusyId("");
    if (url) setQrFor({ build, url });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader title={L("ডাউনলোড সেন্টার", "Download Center")} sub={L("আপনার তৈরি APK ফাইল আর বিল্ডের ইতিহাস। ডাউনলোড বোতাম শুধু তখনই আসে, যখন আসল, যাচাই করা APK থাকে।", "Your generated APK files and build history. A download button appears only when a real, validated APK exists.")} />
      <div className="mt-6"><SetupBanner /></div>
      {actionMsg && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{actionMsg}</p>}

      {loading ? (
        <BuildListSkeleton rows={3} />
      ) : builds.length === 0 ? (
        <EmptyState title={L("এখনো কোনো বিল্ড নেই", "No builds yet")} hint={L("প্রথম প্রজেক্টের ZIP আপলোড করুন, আপনার APK এখানে আসবে।", "Upload your first project ZIP and your APKs will appear here.")} />
      ) : (
        <div className="space-y-4 reveal-list">
          {builds.map((b) => (
            <div key={b.id} className="card card-hover p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-glow ${b.apk_file_path || b.aab_file_path ? "bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600"}`}><Smartphone size={21} /></div>
                  <div>
                    <p className="font-display font-semibold">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {[
                        b.apk_file_path ? `${b.app_name || "app"}-${b.version_name}.apk · ${formatBytes(b.apk_size)}` : null,
                        b.aab_file_path ? `${b.app_name || "app"}-${b.version_name}.aab · ${formatBytes(b.aab_size)}` : null,
                      ].filter(Boolean).join("  +  ") || L("কোনো ফাইল নেই", "No file")} · {b.package_name}
                    </p>
                  </div>
                </div>
                <span className="flex shrink-0 items-center gap-2">
                  {!isTerminal(b.status) && <ElapsedChip createdAt={b.created_at} />}
                  <StatusBadge status={b.status} />
                </span>
              </div>
              <div className="mt-4 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-3">
                <span>{L("বিল্ডের তারিখ", "Build date")}: <strong className="text-slate-700 dark:text-slate-200">{formatDate(b.created_at)}</strong></span>
                {b.completed_at && (
                  <span>{L("সময় লেগেছে", "Time taken")}: <strong className="font-mono text-slate-700 dark:text-slate-200">{formatClock((new Date(b.completed_at).getTime() - new Date(b.created_at).getTime()) / 1000)}</strong></span>
                )}
                <span>{L("সংস্করণ", "Version")}: <strong className="text-slate-700 dark:text-slate-200">{b.version_name} ({b.version_code}) · {b.build_type}</strong></span>
                <span className="truncate">SHA-256: <strong className="text-slate-700 dark:text-slate-200">{b.checksum ? `${b.checksum.slice(0, 16)}…` : "—"}</strong></span>
              </div>
              {b.error_message && (b.status === "failed" || b.status === "unsupported") && (
                <p className="mt-3 rounded-lg bg-red-500/10 p-2.5 text-xs text-red-600 dark:text-red-300">{b.error_message}</p>
              )}
              {b.status === "completed" && (b.apk_file_path || b.aab_file_path) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-500/5 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    {b.is_public ? <Globe size={14} className="text-emerald-500" /> : <Lock size={14} className="text-slate-400" />}
                    {b.is_public
                      ? L("পাবলিক — সবাই গ্যালারিতে দেখতে ও ডাউনলোড করতে পারবে", "Public — everyone can see and download it in the gallery")
                      : L("প্রাইভেট — শুধু আপনিই দেখতে পারবেন", "Private — only you can see it")}
                  </span>
                  <Toggle checked={b.is_public} disabled={busyId === b.id} label={L("পাবলিক", "Public")} onChange={(next) => void togglePublic(b, next)} />
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary !px-4 !py-2 text-xs" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void download(b)}>
                  {busyId === b.id ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {L("APK ডাউনলোড", "Download APK")}
                </button>
                {b.aab_file_path && (
                  <button className="btn-ghost !px-4 !py-2 text-xs" disabled={busyId === b.id} onClick={() => void downloadAab(b)}>
                    <Download size={15} /> {L("AAB ডাউনলোড (Play Store)", "Download AAB (Play Store)")}
                  </button>
                )}
                <button className="btn-ghost !px-4 !py-2 text-xs" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void showQr(b)}>
                  <FileDown size={15} /> {L("QR কোড", "QR code")}
                </button>
                <button className="btn-ghost !px-4 !py-2 text-xs" onClick={() => onNavigate("console", b.id)}>{L("বিল্ড দেখুন", "View build")}</button>
                {isTerminal(b.status) && (
                  <button className="btn-ghost !px-4 !py-2 text-xs" disabled={busyId === b.id} onClick={() => void rerun(b)}>
                    <RotateCcw size={15} /> {L("আবার বিল্ড", "Build again")}
                  </button>
                )}
                <button className="btn-danger" disabled={busyId === b.id} onClick={() => void remove(b)}>
                  <Trash2 size={15} /> {L("মুছুন", "Delete")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {qrFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4" onClick={() => setQrFor(null)}>
          <div className="card w-full max-w-sm p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="flex items-center justify-center gap-2 font-display font-semibold"><CheckCircle2 className="text-emerald-500" size={19} /> {L("ডাউনলোড করতে স্ক্যান করুন", "Scan to download")}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{qrFor.build.app_name} — {L("ফোনের ক্যামেরা কোডটির দিকে ধরুন। লিংকটির মেয়াদ ১০ মিনিট।", "point your phone camera at the code. The link expires in 10 minutes.")}</p>
            <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-4">
              <QRCodeSVG value={qrFor.url} size={200} />
            </div>
            <button className="btn-ghost mt-5 w-full" onClick={() => setQrFor(null)}>{L("বন্ধ করুন", "Close")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
