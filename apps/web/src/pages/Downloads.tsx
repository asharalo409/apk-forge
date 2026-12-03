import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Download, FileDown, Globe, Loader2, Lock, MonitorSmartphone, RotateCcw, Smartphone, Timer, Trash2 } from "lucide-react";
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
  const [deletingAll, setDeletingAll] = useState(false);

  async function deleteAll() {
    if (builds.length === 0) return;
    if (!window.confirm(L(`সব ${builds.length}টি বিল্ড ও ফাইল স্থায়ীভাবে মুছে যাবে। নিশ্চিত?`, `All ${builds.length} builds and files will be permanently deleted. Are you sure?`))) return;
    setDeletingAll(true);
    try {
      for (const b of builds) { await deleteBuild(b); }
      setBuilds([]);
    } catch (e) {
      setActionMsg(e instanceof Error ? e.message : L("সব বিল্ড মোছা যায়নি।", "Could not delete all builds."));
    } finally { setDeletingAll(false); }
  }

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
    const url = await getApkDownloadUrl(build.apk_file_path, false);
    setBusyId("");
    if (url) setQrFor({ build, url });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader title={L("ডাউনলোড সেন্টার", "Download Center")} sub={L("আপনার তৈরি APK ফাইল আর বিল্ডের ইতিহাস। ডাউনলোড বোতাম শুধু তখনই আসে, যখন আসল, যাচাই করা APK থাকে।", "Your generated APK files and build history. A download button appears only when a real, validated APK exists.")}>
        {builds.length > 0 && (
          <button type="button" className="btn-danger" disabled={deletingAll} onClick={() => void deleteAll()}>
            <Trash2 size={15} /> {deletingAll ? L("মুছছে…", "Deleting…") : L("সব মুছুন", "Delete all")}
          </button>
        )}
      </PageHeader>
      <div className="mt-6"><SetupBanner /></div>
      {actionMsg && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{actionMsg}</p>}

      {loading ? (
        <BuildListSkeleton rows={3} />
      ) : builds.length === 0 ? (
        <EmptyState title={L("এখনো কোনো বিল্ড নেই", "No builds yet")} hint={L("প্রথম প্রজেক্টের ZIP আপলোড করুন, আপনার APK এখানে আসবে।", "Upload your first project ZIP and your APKs will appear here.")} />
      ) : (
        <div className="space-y-2.5 reveal-list">
          {builds.map((b) => (
            <div key={b.id} className="card card-hover p-3.5 sm:p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-white ${b.apk_file_path || b.aab_file_path ? "bg-emerald-500" : "bg-accent-500"}`}><Smartphone size={18} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-semibold leading-tight">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {[
                      b.apk_file_path ? `APK · ${formatBytes(b.apk_size)}` : null,
                      b.aab_file_path ? `AAB · ${formatBytes(b.aab_size)}` : null,
                    ].filter(Boolean).join("  +  ") || L("কোনো ফাইল নেই", "No file")} · {b.package_name}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1.5">
                  {!isTerminal(b.status) && <ElapsedChip createdAt={b.created_at} />}
                  <StatusBadge status={b.status} />
                </span>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{formatDate(b.created_at)}</span>
                <span aria-hidden>·</span>
                <span>v{b.version_name} ({b.version_code}) · {b.build_type} · {L("সাইন ছাড়া", "Unsigned")}</span>
                {b.completed_at && (
                  <>
                    <span aria-hidden>·</span>
                    <span>{L("সময়", "Took")} <strong className="font-mono text-slate-600 dark:text-slate-300">{formatClock((new Date(b.completed_at).getTime() - new Date(b.created_at).getTime()) / 1000)}</strong></span>
                  </>
                )}
                <span className="hidden truncate sm:inline"><span aria-hidden>· </span>SHA {b.checksum ? b.checksum.slice(0, 10) : "—"}</span>
              </p>
              {b.error_message && (b.status === "failed" || b.status === "unsupported") && (
                <p className="mt-2 rounded-lg bg-red-500/10 p-2 text-[11px] leading-relaxed text-red-600 dark:text-red-300">{b.error_message}</p>
              )}
              {b.status === "completed" && (b.apk_file_path || b.aab_file_path) && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-slate-500/5 px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {b.is_public ? <Globe size={13} className="text-emerald-500" /> : <Lock size={13} className="text-slate-400" />}
                    {b.is_public ? L("পাবলিক — গ্যালারিতে দেখা যাবে", "Public — shown in the gallery") : L("প্রাইভেট — শুধু আপনি", "Private — only you")}
                  </span>
                  <Toggle checked={b.is_public} disabled={busyId === b.id} label={L("পাবলিক", "Public")} onChange={(next) => void togglePublic(b, next)} />
                </div>
              )}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button className="btn-primary !px-3 !py-1.5 text-[11px]" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void download(b)}>
                  {busyId === b.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} {L("APK ডাউনলোড", "Download APK")}
                </button>
                {b.aab_file_path && (
                  <button className="btn-ghost !px-3 !py-1.5 text-[11px]" disabled={busyId === b.id} onClick={() => void downloadAab(b)}>
                    <Download size={13} /> {L("AAB ডাউনলোড", "Download AAB")}
                  </button>
                )}
                {b.preview_file_path && (
                  <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("preview", b.id)}>
                    <MonitorSmartphone size={13} /> {L("প্রিভিউ", "Preview")}
                  </button>
                )}
                <button className="btn-ghost !px-2.5 !py-1.5 text-[11px]" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void showQr(b)} aria-label={L("QR কোড", "QR code")}>
                  <FileDown size={13} /> QR
                </button>
                <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("console", b.id)}>{L("বিল্ড দেখুন", "View build")}</button>
                {isTerminal(b.status) && (
                  <button className="btn-ghost !px-2.5 !py-1.5 text-[11px]" disabled={busyId === b.id} onClick={() => void rerun(b)} aria-label={L("আবার বিল্ড", "Build again")}>
                    <RotateCcw size={13} />
                  </button>
                )}
                <button className="btn-danger !px-2.5 !py-1.5 text-[11px]" disabled={busyId === b.id} onClick={() => void remove(b)} aria-label={L("মুছুন", "Delete")}>
                  <Trash2 size={13} />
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
