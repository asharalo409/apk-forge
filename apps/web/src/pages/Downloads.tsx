import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Download, FileDown, Loader2, Smartphone } from "lucide-react";
import { fetchMyBuilds, getApkDownloadUrl } from "../lib/data";
import { formatBytes, formatDate, type Build, type Page } from "../lib/types";
import { EmptyState, PageHeader, SetupBanner, StatusBadge } from "../components/ui";

export default function Downloads({ onNavigate }: { onNavigate: (p: Page, buildId?: string) => void }) {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrFor, setQrFor] = useState<{ build: Build; url: string } | null>(null);
  const [busyId, setBusyId] = useState("");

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

  async function showQr(build: Build) {
    if (!build.apk_file_path) return;
    setBusyId(build.id);
    const url = await getApkDownloadUrl(build.apk_file_path);
    setBusyId("");
    if (url) setQrFor({ build, url });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader title="Download Center" sub="Your generated APK files and build history. A download button appears only when a real, validated APK exists." />
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> Loading your builds...</div>
      ) : builds.length === 0 ? (
        <EmptyState title="No builds yet" hint="Upload your first project ZIP and your APKs will appear here." />
      ) : (
        <div className="space-y-4">
          {builds.map((b) => (
            <div key={b.id} className="card card-hover p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-glow ${b.apk_file_path ? "bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600"}`}><Smartphone size={21} /></div>
                  <div>
                    <p className="font-display font-semibold">{b.app_name || "Android App"}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {b.apk_file_path ? `${b.app_name || "app"}-${b.version_name}.apk` : "No APK file"} · {formatBytes(b.apk_size)} · {b.package_name}
                    </p>
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-4 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-3">
                <span>Build date: <strong className="text-slate-700 dark:text-slate-200">{formatDate(b.created_at)}</strong></span>
                <span>Version: <strong className="text-slate-700 dark:text-slate-200">{b.version_name} ({b.version_code}) · {b.build_type}</strong></span>
                <span className="truncate">SHA-256: <strong className="text-slate-700 dark:text-slate-200">{b.checksum ? `${b.checksum.slice(0, 16)}…` : "—"}</strong></span>
              </div>
              {b.error_message && (b.status === "failed" || b.status === "unsupported") && (
                <p className="mt-3 rounded-lg bg-red-500/10 p-2.5 text-xs text-red-600 dark:text-red-300">{b.error_message}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary !px-4 !py-2 text-xs" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void download(b)}>
                  {busyId === b.id ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Download APK
                </button>
                <button className="btn-ghost !px-4 !py-2 text-xs" disabled={!b.apk_file_path || busyId === b.id} onClick={() => void showQr(b)}>
                  <FileDown size={15} /> QR code
                </button>
                <button className="btn-ghost !px-4 !py-2 text-xs" onClick={() => onNavigate("console", b.id)}>View build</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {qrFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4" onClick={() => setQrFor(null)}>
          <div className="card w-full max-w-sm p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="flex items-center justify-center gap-2 font-display font-semibold"><CheckCircle2 className="text-emerald-500" size={19} /> Scan to download</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{qrFor.build.app_name} — point your phone camera at the code. The link expires in 10 minutes.</p>
            <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-4">
              <QRCodeSVG value={qrFor.url} size={200} />
            </div>
            <button className="btn-ghost mt-5 w-full" onClick={() => setQrFor(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
