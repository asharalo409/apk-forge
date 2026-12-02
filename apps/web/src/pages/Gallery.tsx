import { useEffect, useMemo, useState } from "react";
import { Crown, Download, Globe, Loader2, Smartphone } from "lucide-react";
import { fetchPublicBuilds, getApkDownloadUrl } from "../lib/data";
import { formatBytes, formatDate, type PublicBuild } from "../lib/types";
import { EmptyState, PageHeader, SetupBanner } from "../components/ui";
import { L } from "../lib/lang";

/**
 * Public gallery: builds whose owners chose to share them. Anyone signed in
 * can browse who built what, see how many public builds each builder has
 * shared, and download the APKs. Private builds never appear here.
 */
export default function Gallery() {
  const [builds, setBuilds] = useState<PublicBuild[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    fetchPublicBuilds().then(setBuilds).catch(() => setBuilds([])).finally(() => setLoading(false));
  }, []);

  const topBuilders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of builds) counts.set(b.builder_name, (counts.get(b.builder_name) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [builds]);

  async function download(b: PublicBuild) {
    if (!b.apk_file_path) return;
    setBusyId(b.id);
    const url = await getApkDownloadUrl(b.apk_file_path);
    setBusyId("");
    if (url) window.open(url, "_blank");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        title={L("পাবলিক গ্যালারি", "Public Gallery")}
        sub={L("যেসব বিল্ড তাদের মালিক সবার জন্য শেয়ার করেছেন। প্রাইভেট বিল্ড এখানে কখনো দেখায় না — শুধু মালিক নিজে পাবলিক করলেই আসে।", "Builds their owners chose to share with everyone. Private builds never appear here — a build shows up only when its owner makes it public.")}
      />
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> {L("পাবলিক বিল্ড লোড হচ্ছে...", "Loading public builds...")}</div>
      ) : builds.length === 0 ? (
        <EmptyState
          title={L("এখনো কোনো পাবলিক বিল্ড নেই", "No public builds yet")}
          hint={L("কেউ তার বিল্ড পাবলিক করলে এখানে দেখা যাবে। নিজের বিল্ড শেয়ার করতে ডাউনলোড পেজে গিয়ে পাবলিক সুইচটা চালু করুন।", "When someone makes a build public it will appear here. To share yours, open the Downloads page and turn on its public switch.")}
        />
      ) : (
        <>
          {topBuilders.length > 0 && (
            <div className="card mt-6 p-5">
              <p className="flex items-center gap-2 font-display text-sm font-semibold">
                <Crown size={16} className="text-amber-500" /> {L("কে কয়টা পাবলিক বিল্ড শেয়ার করেছেন", "Who shared how many public builds")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {topBuilders.map(([name, count]) => (
                  <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-accent-500/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                    {name} · <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 space-y-4 reveal-list">
            {builds.map((b) => (
              <div key={b.id} className="card card-hover p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow"><Smartphone size={21} /></div>
                    <div>
                      <p className="font-display font-semibold">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {L("বানিয়েছেন", "Built by")} <strong className="text-slate-700 dark:text-slate-200">{b.builder_name}</strong> · {formatDate(b.created_at)}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                    <Globe size={12} /> {L("পাবলিক", "Public")}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-3">
                  <span>{L("ফাইলের নাম", "File")}: <strong className="text-slate-700 dark:text-slate-200">{b.app_name || "app"}-{b.version_name}.apk</strong></span>
                  <span>{L("আকার", "Size")}: <strong className="text-slate-700 dark:text-slate-200">{formatBytes(b.apk_size)}</strong></span>
                  <span>{L("সংস্করণ", "Version")}: <strong className="text-slate-700 dark:text-slate-200">{b.version_name} ({b.version_code}) · {b.build_type}</strong></span>
                </div>
                <div className="mt-4">
                  <button className="btn-primary !px-4 !py-2 text-xs" disabled={busyId === b.id} onClick={() => void download(b)}>
                    {busyId === b.id ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {L("APK ডাউনলোড", "Download APK")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
