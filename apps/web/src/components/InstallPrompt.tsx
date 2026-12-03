import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { L } from "../lib/lang";

/* PWA install banner (audit 5.6). Chrome fires `beforeinstallprompt` when
   the site is installable; we keep the event and show our own quiet banner
   above the bottom nav. Dismissal is remembered. When the browser never
   offers the prompt (iOS, or icons still missing), nothing renders. */

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [hidden, setHidden] = useState<boolean>(() => {
    try { return localStorage.getItem("apkforge_install_dismissed") === "1"; } catch { return false; }
  });

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!deferred || hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try { localStorage.setItem("apkforge_install_dismissed", "1"); } catch { /* private mode */ }
  };

  return (
    <div className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-navy-900 lg:bottom-6">
      <img src="/icon.svg" alt="" className="h-10 w-10 shrink-0 rounded-xl" />
      <p className="min-w-0 flex-1 text-sm font-semibold leading-snug">
        {L("APK Forge অ্যাপ হিসেবে ইনস্টল করুন", "Install APK Forge as an app")}
        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{L("হোম স্ক্রিন থেকে এক ট্যাপে খুলবে, অফলাইনেও চলবে।", "Opens in one tap from your home screen — works offline too.")}</span>
      </p>
      <button type="button" className="btn-primary shrink-0 !px-3.5 !py-2 text-sm"
        onClick={() => { void deferred.prompt(); void deferred.userChoice.finally(() => setDeferred(null)); }}>
        <Download size={15} /> {L("ইনস্টল", "Install")}
      </button>
      <button type="button" aria-label={L("বন্ধ করুন", "Dismiss")} onClick={dismiss}
        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/[.06]">
        <X size={16} />
      </button>
    </div>
  );
}
