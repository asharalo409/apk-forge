import { useEffect, useState } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { ToastKind } from "./celebrate";

type ToastItem = { id: number; title: string; body?: string; kind: ToastKind };

let nextId = 1;

export default function Toasts() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(e: Event) {
      const detail = (e as CustomEvent).detail as { title: string; body?: string; kind: ToastKind };
      const id = nextId++;
      setItems((prev) => [...prev.slice(-2), { id, ...detail }]);
      window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 12000);
    }
    window.addEventListener("apkforge-toast", onToast);
    return () => window.removeEventListener("apkforge-toast", onToast);
  }, []);

  if (items.length === 0) return null;

  return (
    <div aria-live="polite" className="fixed bottom-[92px] right-4 z-[90] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 lg:bottom-6">
      {items.map((t) => (
        <div key={t.id} role="status" className="scene-in flex items-start gap-3 rounded-2xl border border-white/25 bg-navy-950/90 p-4 text-white shadow-xl backdrop-blur-xl">
          {t.kind === "success" ? <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-400" />
            : t.kind === "error" ? <XCircle size={19} className="mt-0.5 shrink-0 text-red-400" />
            : <Info size={19} className="mt-0.5 shrink-0 text-accent-300" />}
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold leading-snug">{t.title}</p>
            {t.body && <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{t.body}</p>}
          </div>
          <button className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white" onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
