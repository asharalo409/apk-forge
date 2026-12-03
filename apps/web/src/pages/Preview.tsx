import { useEffect, useState } from "react";
import { Download, Loader2, MonitorSmartphone, RotateCw, TriangleAlert } from "lucide-react";
import { fetchBuild, fetchPublicBuildById, getApkDownloadUrl, getPreviewDownloadUrl } from "../lib/data";
import { useAuth } from "../lib/auth";
import { PREVIEW_ORIGIN, preparePreview } from "../lib/preview";
import type { Build, Page } from "../lib/types";
import { BackButton } from "../components/ui";
import { L } from "../lib/lang";

type Stage = "loading" | "download" | "unzip" | "store" | "ready" | "error";

/**
 * Live preview: runs the built app (its compiled web output) inside a phone
 * frame, right in the browser — no install needed. Web builds only; the
 * preview ZIP is produced by the build pipeline (migration 0008).
 */
export default function Preview({ buildId, onNavigate }: { buildId: string; onNavigate: (p: Page, id?: string) => void }) {
  const { user, profile } = useAuth();
  const [own, setOwn] = useState(true);
  const [build, setBuild] = useState<Build | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [src, setSrc] = useState("");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let stop = false;
    (async () => {
      setStage("loading");
      let b = buildId ? await fetchBuild(buildId) : null;
      let isOwn = Boolean(b) && (b!.user_id === user?.id || profile?.role === "admin");
      if (!b && buildId) {
        // Someone else's public build (from the Gallery): the builds table
        // is closed to non-owners, so read it through the public view.
        b = await fetchPublicBuildById(buildId);
        isOwn = Boolean(b) && b!.user_id === user?.id;
      }
      if (stop) return;
      setOwn(isOwn);
      setBuild(b);
      if (!b) { setError(L("বিল্ডটি পাওয়া যায়নি।", "The build was not found.")); setStage("error"); return; }
      if (!b.preview_file_path) {
        setError(L("এই বিল্ডে প্রিভিউ নেই। প্রিভিউ শুধু ওয়েব-ভিত্তিক অ্যাপের নতুন বিল্ডে আসে — আবার বিল্ড করলে প্রিভিউ পাবেন। নেটিভ অ্যান্ড্রয়েড প্রজেক্টে প্রিভিউ হয় না।", "This build has no preview. Previews come with new builds of web-based apps — build again to get one. Native Android projects have no preview."));
        setStage("error");
        return;
      }
      try {
        const url = await getPreviewDownloadUrl(b.preview_file_path);
        if (!url) throw new Error("url");
        if (!isOwn) {
          // Someone else's app runs on the separate preview origin: an
          // opaque-sandbox iframe here would escape the service worker
          // (Vercel 404), and a same-origin one could reach the viewer's
          // session. The other origin has no session — safe and working.
          setSrc(`${PREVIEW_ORIGIN}/#embed=${b.id}&z=${encodeURIComponent(url)}&s=${b.preview_size ?? 0}`);
          setStage("ready");
          return;
        }
        const frameSrc = await preparePreview(b.id, b.preview_size, url, (s) => { if (!stop) setStage(s); });
        if (stop) return;
        setSrc(frameSrc);
        setStage("ready");
      } catch {
        if (stop) return;
        setError(L("প্রিভিউ তৈরি করা যায়নি। আবার চেষ্টা করুন, অথবা APK ডাউনলোড করে ইনস্টল করে দেখুন।", "The preview could not be prepared. Try again, or download and install the APK instead."));
        setStage("error");
      }
    })();
    return () => { stop = true; };
  }, [buildId, reloadKey, user?.id, profile?.role]);

  const stageText: Record<string, string> = {
    loading: L("তৈরি হচ্ছে…", "Preparing…"),
    download: L("অ্যাপের ফাইল নামছে…", "Downloading the app files…"),
    unzip: L("ফাইল খোলা হচ্ছে…", "Unpacking…"),
    store: L("প্রিভিউ সাজানো হচ্ছে…", "Setting up the preview…"),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <BackButton onClick={() => onNavigate("downloads")} />
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 truncate font-display text-xl font-bold">
            <MonitorSmartphone size={20} className="shrink-0 text-accent-500" />
            {L("লাইভ প্রিভিউ", "Live preview")}{build?.app_name ? ` — ${build.app_name}` : ""}
          </h1>
          <p className="text-xs text-slate-400">{L("ইনস্টল না করেই অ্যাপটা এখানে চালিয়ে পরীক্ষা করুন।", "Run and test the app right here, without installing it.")}</p>
        </div>
        {stage === "ready" && (
          <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCw size={14} /> {L("আবার লোড", "Reload")}
          </button>
        )}
        {build?.apk_file_path && (
          <button className="btn-primary !px-3.5 !py-2 text-xs" onClick={async () => {
            const url = await getApkDownloadUrl(build.apk_file_path!);
            if (url) window.open(url, "_blank");
          }}>
            <Download size={14} /> {L("APK ডাউনলোড", "Download APK")}
          </button>
        )}
      </div>

      {stage !== "ready" && stage !== "error" && (
        <div className="flex flex-col items-center gap-3 py-24 text-slate-400">
          <Loader2 size={28} className="animate-spin text-accent-500" />
          <p className="text-sm">{stageText[stage] ?? stageText.loading}</p>
        </div>
      )}

      {stage === "error" && (
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <TriangleAlert size={26} className="mx-auto" />
          <p className="mt-2 leading-relaxed">{error}</p>
          <button className="btn-ghost mt-4 !px-4 !py-2 text-xs" onClick={() => onNavigate("downloads")}>{L("ডাউনলোডে ফিরুন", "Back to downloads")}</button>
        </div>
      )}

      {stage === "ready" && (
        <>
          <div className="mx-auto mt-6 w-full max-w-[400px]">
            <div className="overflow-hidden rounded-[2rem] border-[6px] border-slate-800 bg-white shadow-glow dark:border-slate-600">
              <iframe
                key={reloadKey}
                title={L("অ্যাপ প্রিভিউ", "App preview")}
                src={src}
                className="h-[min(720px,78vh)] w-full bg-white"
                sandbox={own
                  ? "allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-pointer-lock"
                  : "allow-scripts allow-same-origin allow-forms allow-popups allow-modals"}
              />
            </div>
          </div>
          <p className="mx-auto mt-4 max-w-md text-center text-[11px] leading-relaxed text-slate-400">
            {L("এটা অ্যাপের ওয়েব সংস্করণের প্রিভিউ — ক্যামেরা/সেন্সরের মতো ফোনের নেটিভ ফিচার এখানে কাজ নাও করতে পারে। আসল অভিজ্ঞতার জন্য APK ইনস্টল করে দেখুন।", "This previews the app's web version — native phone features like the camera or sensors may not work here. For the real experience, install the APK.")}
            {!own && <> {L("অন্যের অ্যাপ আলাদা নিরাপদ ঠিকানায় চলছে — আপনার অ্যাকাউন্টের কোনো তথ্য ওই অ্যাপ পায় না।", "Someone else's app runs on a separate safe address — it gets none of your account data.")}</>}
          </p>
        </>
      )}
    </div>
  );
}
