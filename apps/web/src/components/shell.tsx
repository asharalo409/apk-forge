import { useEffect, useState } from "react";
import { Check, Download, Globe, Hammer, Home as HomeIcon, Wrench } from "lucide-react";
import { L } from "../lib/lang";
import type { Page } from "../lib/types";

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

/* Theme controls: accent template swatches + premium background chips.
   Rendered in the drawer footer and the app sidebar footer. */
export function ThemeControls({
  accent, onAccent, bg, onBg,
}: {
  accent: AccentKey; onAccent: (a: AccentKey) => void;
  bg: BgKey; onBg: (b: BgKey) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <p className="px-1 text-xs text-slate-400">{L("ডিজাইন থিম", "Design theme")}</p>
        <div className="mt-1.5 flex items-center gap-2 px-1">
          {ACCENTS.map((a) => (
            <button
              key={a.key}
              type="button"
              title={L(a.bn, a.en)}
              aria-label={L(a.bn, a.en)}
              onClick={() => onAccent(a.key)}
              className={`flex h-7 w-7 items-center justify-center rounded-full text-white transition duration-200 hover:scale-110 ${accent === a.key ? "ring-2 ring-slate-400 ring-offset-2 ring-offset-white dark:ring-slate-200 dark:ring-offset-navy-925" : ""}`}
              style={{ background: a.colour }}
            >
              {accent === a.key && <Check size={13} />}
            </button>
          ))}
          <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-300">{L(ACCENTS.find((a) => a.key === accent)?.bn ?? "", ACCENTS.find((a) => a.key === accent)?.en ?? "")}</span>
        </div>
      </div>
      <div>
        <p className="px-1 text-xs text-slate-400">{L("ব্যাকগ্রাউন্ড", "Background")}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
          {BACKGROUNDS.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => onBg(b.key)}
              className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[11px] font-medium transition duration-200 hover:scale-[1.04] ${
                bg === b.key
                  ? "border-accent-500/60 bg-accent-500/10 text-accent-600 dark:text-accent-300"
                  : "border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[.05]"}`}
            >
              <span className="h-4 w-4 rounded-full ring-1 ring-inset ring-black/10" style={{ background: b.swatch }} />
              {L(b.bn, b.en)}
            </button>
          ))}
        </div>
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
