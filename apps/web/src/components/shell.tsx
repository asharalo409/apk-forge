import { useEffect, useState } from "react";
import { Check, Download, Globe, Hammer, Home as HomeIcon, Palette, Wrench } from "lucide-react";
import { L, type Lang } from "../lib/lang";
import type { Page } from "../lib/types";
import { ThemeToggle } from "./ui";

export type AccentKey = "violet" | "ocean" | "sunset" | "emerald";
export type BgKey = "aurora" | "midnight" | "royal" | "ocean" | "sunset" | "carbon";

export const ACCENTS: { key: AccentKey; bn: string; en: string; colour: string }[] = [
  { key: "violet", bn: "ভায়োলেট", en: "Violet", colour: "#6366F1" },
  { key: "ocean", bn: "ওশান", en: "Ocean", colour: "#0EA5E9" },
  { key: "sunset", bn: "সানসেট", en: "Sunset", colour: "#F97316" },
  { key: "emerald", bn: "এমারল্ড", en: "Emerald", colour: "#10B981" },
];

export const BACKGROUNDS: { key: BgKey; bn: string; en: string; swatch: string }[] = [
  { key: "aurora", bn: "অরোরা", en: "Aurora", swatch: "linear-gradient(135deg,#6366F1,#A855F7)" },
  { key: "midnight", bn: "মিডনাইট", en: "Midnight", swatch: "linear-gradient(135deg,#05070F,#1E293B)" },
  { key: "royal", bn: "রয়েল", en: "Royal", swatch: "linear-gradient(135deg,#3B0764,#9333EA)" },
  { key: "ocean", bn: "ওশান ডেপথ", en: "Ocean Depth", swatch: "linear-gradient(135deg,#083344,#0E7490)" },
  { key: "sunset", bn: "সানসেট গ্লো", en: "Sunset Glow", swatch: "linear-gradient(135deg,#7C2D12,#DB2777)" },
  { key: "carbon", bn: "কার্বন", en: "Carbon", swatch: "linear-gradient(135deg,#09090B,#3F3F46)" },
];

/* ---------------------------------------------------------------------------
   AppearancePanel — ALL appearance controls in ONE tidy panel (this file):
   light/dark toggle, language, design-theme swatches with names, and the
   premium background chips in a neat two-column grid. Nothing clips,
   nothing overlaps, and the whole panel scrolls with the drawer.
--------------------------------------------------------------------------- */
export function AppearancePanel({
  dark, onToggleDark, lang, onLang, accent, onAccent, bg, onBg,
}: {
  dark: boolean; onToggleDark: () => void;
  lang: Lang; onLang: (l: Lang) => void;
  accent: AccentKey; onAccent: (a: AccentKey) => void;
  bg: BgKey; onBg: (b: BgKey) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[.07] dark:bg-white/[.03]">
      <p className="flex items-center gap-1.5 font-display text-[13px] font-semibold">
        <Palette size={14} className="text-accent-500" /> {L("চেহারা ও থিম", "Appearance")}
      </p>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">{L("থিম", "Theme")}</span>
        <ThemeToggle dark={dark} onToggle={onToggleDark} />
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">{L("ভাষা", "Language")}</span>
        <div className="flex overflow-hidden rounded-xl border border-slate-300 text-xs font-bold dark:border-white/15" role="group" aria-label={L("ভাষা", "Language")}>
          <button type="button" onClick={() => onLang("bn")}
            className={`px-2.5 py-1.5 transition ${lang === "bn" ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
            বাংলা
          </button>
          <button type="button" onClick={() => onLang("en")}
            className={`px-2.5 py-1.5 transition ${lang === "en" ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
            EN
          </button>
        </div>
      </div>

      <div className="my-3.5 border-t border-slate-200/80 dark:border-white/[.06]" />

      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{L("ডিজাইন থিম", "Design theme")}</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {ACCENTS.map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => onAccent(a.key)}
            className={`flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 transition duration-200 hover:bg-slate-200/50 dark:hover:bg-white/[.05] ${accent === a.key ? "bg-accent-500/10 ring-1 ring-inset ring-accent-500/40" : ""}`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm" style={{ background: a.colour }}>
              {accent === a.key && <Check size={14} />}
            </span>
            <span className={`text-[10px] font-semibold leading-none ${accent === a.key ? "text-accent-600 dark:text-accent-300" : "text-slate-500 dark:text-slate-400"}`}>
              {L(a.bn, a.en)}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-3.5 text-xs font-medium text-slate-500 dark:text-slate-400">{L("ব্যাকগ্রাউন্ড", "Background")}</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {BACKGROUNDS.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => onBg(b.key)}
            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition duration-200 hover:scale-[1.02] ${
              bg === b.key
                ? "border-accent-500/50 bg-accent-500/10 text-accent-600 dark:text-accent-300"
                : "border-slate-200 bg-white/60 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[.02] dark:text-slate-300 dark:hover:bg-white/[.05]"}`}
          >
            <span className="h-5 w-5 shrink-0 rounded-full ring-1 ring-inset ring-black/10" style={{ background: b.swatch }} />
            <span className="min-w-0 flex-1 truncate">{L(b.bn, b.en)}</span>
            {bg === b.key && <Check size={12} className="shrink-0" />}
          </button>
        ))}
      </div>
    </div>
  );
}

/* Thin gradient progress line at the very top, filled by page scroll. */
export function ScrollProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let raf = 0;
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent">
      <div className="h-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500 transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* App-style bottom navigation for phones (the drawer stays for the rest). */
const BOTTOM_NAV: { key: Page; bn: string; en: string; icon: typeof HomeIcon }[] = [
  { key: "home", bn: "হোম", en: "Home", icon: HomeIcon },
  { key: "builder", bn: "বিল্ডার", en: "Builder", icon: Hammer },
  { key: "downloads", bn: "ডাউনলোড", en: "Downloads", icon: Download },
  { key: "gallery", bn: "গ্যালারি", en: "Gallery", icon: Globe },
  { key: "tools", bn: "টুলস", en: "Tools", icon: Wrench },
];

export function MobileBottomNav({ page, onNavigate }: { page: Page; onNavigate: (p: Page) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/[.07] dark:bg-navy-950/85 lg:hidden"
      aria-label={L("নিচের নেভিগেশন", "Bottom navigation")}
    >
      <div className="grid grid-cols-5">
        {BOTTOM_NAV.map((item) => {
          const active = page === item.key || (item.key === "downloads" && page === "console");
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition ${active ? "text-accent-600 dark:text-accent-300" : "text-slate-400 dark:text-slate-500"}`}
            >
              {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500" />}
              <item.icon size={20} className={active ? "scale-110 transition" : ""} />
              {L(item.bn, item.en)}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
