import { useEffect, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { preparePreview } from "../lib/preview";
import { L } from "../lib/lang";

/**
 * Preview runner on the SEPARATE preview origin (apk-forge-preview).
 * The main site embeds this page in an iframe for OTHER people's apps:
 * this origin holds no user session, so the previewed app may run with
 * full same-origin rights here without ever touching the viewer's
 * APK Forge account. Parameters arrive in the URL hash (never sent to
 * any server): #embed=<buildId>&z=<signed zip URL>&s=<size>.
 * It fills the preview cache via the service worker, then replaces
 * itself with the app.
 */
export default function EmbedPreview() {
  const [stage, setStage] = useState("download");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const params = new URLSearchParams(window.location.hash.slice(1));
        const buildId = params.get("embed") ?? "";
        const zipUrl = params.get("z") ?? "";
        const size = Number(params.get("s") ?? 0) || null;
        if (!buildId || !zipUrl) throw new Error("params");
        const src = await preparePreview(buildId, size, zipUrl, (s) => setStage(s));
        window.location.replace(src);
      } catch {
        setError(L("প্রিভিউ তৈরি করা যায়নি।", "The preview could not be prepared."));
      }
    })();
  }, []);

  const stageText: Record<string, string> = {
    download: L("অ্যাপের ফাইল নামছে…", "Downloading the app files…"),
    unzip: L("ফাইল খোলা হচ্ছে…", "Unpacking…"),
    store: L("প্রিভিউ সাজানো হচ্ছে…", "Setting up the preview…"),
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white text-slate-400">
      {error ? (
        <>
          <TriangleAlert size={26} className="text-amber-500" />
          <p className="px-6 text-center text-sm">{error}</p>
        </>
      ) : (
        <>
          <Loader2 size={28} className="animate-spin text-violet-500" />
          <p className="text-sm">{stageText[stage] ?? stageText.download}</p>
        </>
      )}
    </div>
  );
}
