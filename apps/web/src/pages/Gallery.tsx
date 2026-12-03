import { useEffect, useMemo, useState } from "react";
import { Crown, Download, Globe, Loader2, Lock, Smartphone } from "lucide-react";
import { fetchPublicBuilds, getApkDownloadUrl } from "../lib/data";
import { formatBytes, formatDate, type Page, type PublicBuild } from "../lib/types";
import { EmptyState, PageHeader, SetupBanner } from "../components/ui";
import { BuildListSkeleton } from "../components/skeletons";
import { L } from "../lib/lang";

/**
 * Public gallery: builds whose owners chose to share them. Anyone — even
 * logged-out visitors — can browse who built what and how many public
 * builds each builder has shared. Downloading needs a signed-in account:
 * guests get a sign-in prompt instead, and storage itself stays closed
 * to anonymous users. Private builds never appear here.
 */
export default function Gallery({ signedIn, onNavigate }: { signedIn: boolean; onNavigate: (p: Page) => void }) {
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
        sub={L("লগইন ছাড়াই সবাই দেখতে পারবে — কে কী বানিয়েছে, কে কয়টা শেয়ার করেছে। ডাউনলোড করতে হলে সাইন ইন করতে হবে। প্রাইভেট বিল্ড এখানে কখনো দেখায় না।", "Everyone can browse without signing in — who built what, and how many builds each person shared. Downloading needs a signed-in account. Private builds never appear here.")}
      />
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <BuildListSkeleton rows={3} />
      ) : builds.length === 0 ? (
        <EmptyState
          title={L("এখনো কোনো পাবলিক বিল্ড নেই", "No public builds yet")}
          hint={L("কেউ তার বিল্ড পাবলিক করলে এখানে দেখা যাবে। নিজের বিল্ড শেয়ার করতে ডাউনলোড পেজে গিয়ে পাবলিক সুইচটা চালু করুন।", "When someone makes a build public it will appear here. To share yours, open the Downloads page and turn on its public switch.")}
        />
      ) : (
        <>
          {topBuilders.length > 0 && (
            <div className="card mt-6 p-3.5 sm:p-4">
              <p className="flex items-center gap-2 font-display text-[13px] font-semibold">
                <Crown size={15} className="text-amber-500" /> {L("কে কয়টা পাবলিক বিল্ড শেয়ার করেছেন", "Who shared how many public builds")}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topBuilders.map(([name, count]) => (
                  <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-accent-500/10 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {name} · <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 space-y-2.5 reveal-list">
            {builds.map((b) => (
              <div key={b.id} className="card card-hover p-3.5 sm:p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-emerald-500 to-teal-600 text-white"><Smartphone size={18} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold leading-tight">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {L("বানিয়েছেন", "Built by")} <strong className="text-slate-600 dark:text-slate-300">{b.builder_name}</strong> · {formatDate(b.created_at)}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                    <Globe size={11} /> {L("পাবলিক", "Public")}
                  </span>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>APK · {formatBytes(b.apk_size)}</span>
                  {b.aab_file_path && (<><span aria-hidden>·</span><span>AAB · {formatBytes(b.aab_size)}</span></>)}
                  <span aria-hidden>·</span>
                  <span>v{b.version_name} ({b.version_code}) · {b.build_type}</span>
                </p>
                <div className="mt-2.5">
                  {signedIn ? (
                    <button className="btn-primary !px-3 !py-1.5 text-[11px]" disabled={busyId === b.id} onClick={() => void download(b)}>
                      {busyId === b.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} {L("APK ডাউনলোড", "Download APK")}
                    </button>
                  ) : (
                    <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("auth")}>
                      <Lock size={13} /> {L("ডাউনলোড করতে সাইন ইন করুন", "Sign in to download")}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
