import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Clock3, Loader2, Moon, Sun, X, XCircle } from "lucide-react";
import { getLang, L } from "../lib/lang";
import type { BuildStatus } from "../lib/types";
import { isSupabaseConfigured } from "../lib/supabase";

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
            "এই প্রিভিউ ব্যাকএন্ড ছাড়া চলছে, তাই সাইন ইন, আপলোড আর আসল বিল্ড বন্ধ আছে। একটি ফ্রি Supabase প্রজেক্ট তৈরি করুন, supabase/migrations/0001_init.sql চালান, তারপর 0002_admin_controls.sql চালান, এরপর VITE_SUPABASE_URL আর VITE_SUPABASE_ANON_KEY সেট করুন — README-র সেটআপ গাইড দেখুন। এখানে কিছুই ভুয়া নয়: আসল বিল্ড বা ডাউনলোড তৈরি না হলে কিছুই দেখানো হয় না।",
            "This preview is running without a backend, so sign-in, uploads and real builds are disabled. Create a free Supabase project, run supabase/migrations/0001_init.sql and then 0002_admin_controls.sql, then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY — see the README setup guide. Nothing here is fake: no builds or downloads are shown until they really exist.",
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

export function StatCard({ label, value, sub, icon: Icon, accent = "from-blue-600 to-violet-600" }: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: typeof CheckCircle2;
  accent?: string;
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
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-glow`}>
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
        <h1 className="page-title"><span className="gradient-text gradient-text-animated">{title}</span></h1>
        {sub && <p className="page-sub">{sub}</p>}
        <div className="mt-3 h-1 w-24 rounded-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500" />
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
          ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 bg-[length:180%_auto] shadow-glow"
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

/** Day/night theme switch: a little sky in a pill — sun and clouds by day,
 *  moon and twinkling stars by night, with a springy sliding knob. */
export function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={L("থিম বদলান", "Toggle theme")}
      className={`relative h-8 w-16 shrink-0 overflow-hidden rounded-full ring-1 transition-all duration-500 [box-shadow:inset_0_2px_6px_rgba(2,6,23,.3)] ${
        dark
          ? "bg-gradient-to-r from-navy-950 via-indigo-950 to-slate-900 ring-white/20"
          : "bg-gradient-to-r from-sky-400 via-sky-300 to-cyan-300 ring-black/10"
      }`}
    >
      {/* stars (night) */}
      <span className={`absolute left-2 top-1.5 h-1 w-1 rounded-full bg-white transition-opacity duration-500 ${dark ? "opacity-90" : "opacity-0"}`} />
      <span className={`absolute left-4 top-4 h-[3px] w-[3px] rounded-full bg-white transition-opacity duration-500 ${dark ? "opacity-70" : "opacity-0"}`} />
      <span className={`absolute left-[7px] top-[21px] h-[3px] w-[3px] rounded-full bg-white transition-opacity duration-500 ${dark ? "opacity-50" : "opacity-0"}`} />
      {/* clouds (day) */}
      <span className={`absolute right-2 top-[7px] h-2 w-5 rounded-full bg-white/85 transition-all duration-500 ${dark ? "translate-x-3 opacity-0" : "opacity-90"}`} />
      <span className={`absolute right-4 top-[15px] h-[6px] w-3.5 rounded-full bg-white/70 transition-all duration-500 ${dark ? "translate-x-3 opacity-0" : "opacity-80"}`} />
      {/* knob */}
      <span
        className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full shadow-md ring-1 ring-black/10 transition-all duration-500 [transition-timing-function:cubic-bezier(.34,1.6,.4,1)] ${
          dark ? "left-[36px] rotate-[350deg] bg-slate-100 text-indigo-600" : "left-1 rotate-0 bg-gradient-to-br from-amber-200 to-amber-400 text-amber-700"
        }`}
      >
        {dark ? <Moon size={13} /> : <Sun size={13} />}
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
