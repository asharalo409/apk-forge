import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Clock3, Loader2, Moon, Sun, X, XCircle } from "lucide-react";
import { getLang, L } from "../lib/lang";
import type { BuildStatus } from "../lib/types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

const STATUS_LABELS_BN: Record<string, string> = {
  queued: "অপেক্ষমাণ", uploading: "ZIP আপলোড হচ্ছে", inspecting: "যাচাই হচ্ছে",
  detecting: "শনাক্ত হচ্ছে", preparing: "প্রস্তুত হচ্ছে", installing: "ইনস্টল হচ্ছে",
  compiling: "কম্পাইল হচ্ছে", generating: "APK তৈরি হচ্ছে", validating: "APK যাচাই হচ্ছে",
  storing: "APK আপলোড হচ্ছে", completed: "সম্পন্ন", failed: "ব্যর্থ",
  cancelled: "বাতিল করা হয়েছে", unsupported: "সমর্থিত নয়",
};
const STATUS_LABELS_EN: Record<string, string> = {
  queued: "Queued", uploading: "Uploading ZIP", inspecting: "Inspecting",
  detecting: "Detecting", preparing: "Preparing", installing: "Installing",
  compiling: "Compiling", generating: "Generating APK", validating: "Validating APK",
  storing: "Uploading APK", completed: "Completed", failed: "Failed",
  cancelled: "Cancelled", unsupported: "Unsupported",
};

export function StatusBadge({ status }: { status: BuildStatus }) {
  const styles: Record<string, string> = {
    completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    failed: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    cancelled: "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300",
    unsupported: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    queued: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  };
  const cls = styles[status] ?? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300";
  const Icon = status === "completed" ? CheckCircle2
    : status === "failed" || status === "unsupported" ? XCircle
    : status === "queued" ? Clock3 : Loader2;
  const spinning = !["completed", "failed", "queued", "cancelled", "unsupported"].includes(status);
  return (
    <span className={`badge ${cls}`}>
      <Icon size={13} className={spinning ? "animate-spin" : ""} />
      {(getLang() === "en" ? STATUS_LABELS_EN : STATUS_LABELS_BN)[status] ?? status}
    </span>
  );
}

export function SetupBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-sm text-amber-800 shadow-card dark:border-amber-500/25 dark:bg-amber-500/[.07] dark:text-amber-200">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/20"><AlertTriangle size={17} /></span>
      <div>
        <p className="font-display font-semibold">{L("Supabase এখনো কনফিগার করা হয়নি", "Supabase is not configured yet")}</p>
        <p className="mt-1 leading-relaxed">
          {L(
            "সার্ভিসটি এই মুহূর্তে ব্যাকএন্ডের সঙ্গে যুক্ত নয়, তাই সাইন ইন, আপলোড আর আসল বিল্ড বন্ধ আছে। একটু পরে আবার চেষ্টা করুন। এখানে কিছুই ভুয়া নয়: আসল বিল্ড বা ডাউনলোড তৈরি না হলে কিছুই দেখানো হয় না।",
            "The service is not connected to its backend right now, so sign-in, uploads and real builds are disabled. Please try again shortly. Nothing here is fake: no builds or downloads are shown until they really exist.",
          )}
        </p>
      </div>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="font-display text-base font-semibold">{title}</p>
      {hint && <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon }: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: typeof CheckCircle2;
}) {
  return (
    <div className="card card-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[.08em] text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 font-display text-[32px] font-bold leading-none tracking-tight">{value}</p>
          {sub && <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
        {Icon && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-500/10 text-accent-500">
            <Icon size={20} />
          </span>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, sub, children }: { title: ReactNode; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="page-title"><span>{title}</span></h1>
        {sub && <p className="page-sub">{sub}</p>}
        <div className="mt-3 h-1 w-24 rounded-full bg-accent-500" />
      </div>
      {children}
    </div>
  );
}

/** Back button shown at the top of inner pages (build console, sign-in). */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/60 px-3.5 py-2 text-sm font-semibold text-slate-600 transition duration-300 hover:border-slate-400 hover:bg-slate-100 hover:text-slate-900 active:scale-[.98] dark:border-white/15 dark:bg-white/[.03] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/[.07] dark:hover:text-white"
    >
      <ArrowLeft size={16} /> {L("ফিরে যান", "Back")}
    </button>
  );
}

/** Accessible on/off switch used for admin + global build controls.
 *  3D-motion design: a glossy gradient track with an inner shadow, and a
 *  springy knob that carries a ✓ / ✕ and glows when ON. */
export function Toggle({ checked, onChange, disabled, label }: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-[52px] shrink-0 rounded-full transition-all duration-300 [box-shadow:inset_0_2px_5px_rgba(2,6,23,.25)] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "bg-emerald-500"
          : "bg-slate-300 dark:bg-white/15"
      }`}
    >
      <span
        className={`absolute top-[3px] flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white shadow-md ring-1 ring-black/5 transition-all duration-300 [transition-timing-function:cubic-bezier(.34,1.8,.4,1)] ${
          checked ? "left-[27px] text-emerald-600" : "left-[3px] text-slate-400"
        }`}
      >
        {checked ? <Check size={13} strokeWidth={3.5} /> : <X size={13} strokeWidth={3.5} />}
      </span>
    </button>
  );
}

/** Day/night theme switch: a clean circular icon button — sun by day,
 *  moon by night, with a smooth full-turn icon animation. */
export function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={L("থিম বদলান", "Toggle theme")}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/70 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-white/10 dark:bg-white/[.05] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
    >
      <span className="flex transition-transform duration-500" style={{ transform: dark ? "rotate(360deg)" : "rotate(0deg)" }}>
        {dark ? <Moon size={17} /> : <Sun size={17} />}
      </span>
    </button>
  );
}

/** Scroll-reveal wrapper: children rise in with a slight 3D tilt when they
 *  first scroll into view (see .reveal in index.css). */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) { setVisible(true); io.disconnect(); } },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${visible ? "reveal-visible" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** Animated number that counts up when scrolled into view. */
export function CountUp({ end, prefix = "", suffix = "", duration = 1400 }: { end: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setValue(Math.round(end * (1 - Math.pow(1 - t, 3))));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [end, duration]);
  return <span ref={ref}>{prefix}{value}{suffix}</span>;
}

/* A build's own app icon (migration 0014). The icon file lives in the
   private `uploads` bucket; a short-lived signed URL is created per
   path and cached. Any failure — no icon chosen, file missing, policy
   not yet in place — falls back to the caller's generic tile. */
const iconUrlCache = new Map<string, string>();

export function AppIcon({ path, size = 40, rounded = 10 }: { path?: string | null; size?: number; rounded?: number }) {
  const [url, setUrl] = useState<string | null>(path ? iconUrlCache.get(path) ?? null : null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!path || !supabase) return;
    if (iconUrlCache.has(path)) { setUrl(iconUrlCache.get(path)!); return; }
    let alive = true;
    supabase.storage.from("uploads").createSignedUrl(path, 3600)
      .then(({ data }) => {
        if (!alive || !data?.signedUrl) return;
        iconUrlCache.set(path, data.signedUrl);
        setUrl(data.signedUrl);
      })
      .catch(() => { /* fallback tile */ });
    return () => { alive = false; };
  }, [path]);
  if (!path || !url || failed) {
    return (
      <span className="flex shrink-0 items-center justify-center bg-emerald-500 text-white" style={{ width: size, height: size, borderRadius: rounded }}>
        <SmartphoneGlyph size={Math.round(size * 0.45)} />
      </span>
    );
  }
  return (
    <img src={url} alt="" width={size} height={size} onError={() => setFailed(true)}
      className="shrink-0 bg-white object-cover ring-1 ring-slate-900/10"
      style={{ width: size, height: size, borderRadius: rounded }} />
  );
}

function SmartphoneGlyph({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" />
    </svg>
  );
}
