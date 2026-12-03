import { useEffect, useState } from "react";
import { Check, Download, Globe, Hammer, Home as HomeIcon, Palette, Wrench } from "lucide-react";
import { L, type Lang } from "../lib/lang";
import type { Page } from "../lib/types";
import { ThemeToggle } from "./ui";
import { BG_IMAGES } from "../assets/bgImages";
import type { AnimMode } from "./LivingBackground";

export type AccentKey = "violet" | "ocean" | "sunset" | "emerald";
export type BgKey = "aurora" | "midnight" | "royal" | "ocean" | "sunset" | "carbon"
  | "plexus" | "circuit" | "garden" | "meadow" | "cosmos";

export const ACCENTS: { key: AccentKey; bn: string; en: string; colour: string; grad: [string, string] }[] = [
  { key: "violet", bn: "ভায়োলেট", en: "Violet", colour: "#6366F1", grad: ["#A78BFA", "#5B3DF0"] },
  { key: "ocean", bn: "ওশান", en: "Ocean", colour: "#0EA5E9", grad: ["#38BDF8", "#0369A1"] },
  { key: "sunset", bn: "সানসেট", en: "Sunset", colour: "#F97316", grad: ["#FBBF24", "#EA580C"] },
  { key: "emerald", bn: "এমারল্ড", en: "Emerald", colour: "#10B981", grad: ["#34D399", "#047857"] },
];

export const BACKGROUNDS: { key: BgKey; bn: string; en: string; swatch: string; img?: string }[] = [
  { key: "aurora", bn: "অরোরা", en: "Aurora", swatch: "linear-gradient(120deg,#A78BFA 0%,#818CF8 35%,#38BDF8 65%,#34D399 100%)" },
  { key: "midnight", bn: "মিডনাইট", en: "Midnight", swatch: "radial-gradient(circle at 28% 32%,#E0E7FF 1.6px,transparent 2.4px),radial-gradient(circle at 68% 22%,#C7D2FE 1.3px,transparent 2px),radial-gradient(circle at 80% 68%,#E0E7FF 1.5px,transparent 2.2px),radial-gradient(circle at 45% 78%,#A5B4FC 1.2px,transparent 1.9px),linear-gradient(135deg,#252254,#0B1120)" },
  { key: "royal", bn: "রয়েল", en: "Royal", swatch: "linear-gradient(135deg,#8B5CF6 0%,#5B21B6 55%,#2E1065 100%)" },
  { key: "ocean", bn: "ওশান ডেপথ", en: "Ocean Depth", swatch: "linear-gradient(150deg,#22D3EE 0%,#0369A1 55%,#042F3E 100%)" },
  { key: "sunset", bn: "সানসেট গ্লো", en: "Sunset Glow", swatch: "linear-gradient(120deg,#FDE68A 0%,#FB923C 38%,#F43F5E 72%,#A21CAF 100%)" },
  { key: "carbon", bn: "কার্বন", en: "Carbon", swatch: "repeating-linear-gradient(45deg,#2B2B33 0 5px,#141419 5px 10px)" },
  { key: "plexus", bn: "নীল নেটওয়ার্ক", en: "Blue Network", swatch: "linear-gradient(150deg,#38BDF8,#1D4ED8 55%,#0B1120)", img: BG_IMAGES.plexus },
  { key: "circuit", bn: "সায়ান সার্কিট", en: "Cyan Circuit", swatch: "linear-gradient(150deg,#22D3EE,#0E7490 55%,#082F3A)", img: BG_IMAGES.circuit },
  { key: "garden", bn: "ফুলের বাগান", en: "Flower Garden", swatch: "linear-gradient(150deg,#F9A8D4,#93C5FD 60%,#DBEAFE)", img: BG_IMAGES.garden },
  { key: "meadow", bn: "গোলাপি মাঠ", en: "Pink Meadow", swatch: "linear-gradient(150deg,#FBCFE8,#F9A8D4 55%,#C084FC)", img: BG_IMAGES.meadow },
  { key: "cosmos", bn: "সাদা কসমস", en: "White Cosmos", swatch: "linear-gradient(150deg,#FFFFFF,#BAE6FD 60%,#7DD3FC)", img: BG_IMAGES.cosmos },
];

export type ThemePreset = { key: string; bn: string; en: string; dark: boolean; accent: AccentKey; bg: BgKey };
export const PRESETS: ThemePreset[] = [
  { key: "aurora-violet", bn: "অরোরা ভায়োলেট", en: "Aurora Violet", dark: false, accent: "violet", bg: "aurora" },
  { key: "ocean-breeze", bn: "ওশান ব্রিজ", en: "Ocean Breeze", dark: false, accent: "ocean", bg: "ocean" },
  { key: "sunset-glow", bn: "সানসেট গ্লো", en: "Sunset Glow", dark: false, accent: "sunset", bg: "sunset" },
  { key: "emerald-grove", bn: "এমারল্ড গ্রোভ", en: "Emerald Grove", dark: false, accent: "emerald", bg: "aurora" },
  { key: "royal-blossom", bn: "রয়্যাল ব্লসম", en: "Royal Blossom", dark: false, accent: "violet", bg: "royal" },
  { key: "midnight", bn: "মিডনাইট", en: "Midnight", dark: true, accent: "violet", bg: "midnight" },
  { key: "royal-night", bn: "রয়্যাল নাইট", en: "Royal Night", dark: true, accent: "violet", bg: "royal" },
  { key: "ocean-depth", bn: "ওশান ডেপথ", en: "Ocean Depth", dark: true, accent: "ocean", bg: "ocean" },
  { key: "sunset-ember", bn: "সানসেট এম্বার", en: "Sunset Ember", dark: true, accent: "sunset", bg: "sunset" },
  { key: "carbon-pro", bn: "কার্বন প্রো", en: "Carbon Pro", dark: true, accent: "emerald", bg: "carbon" },
];

/* ---------------------------------------------------------------------------
   AppearancePanel — ALL appearance controls in ONE tidy panel (this file):
   light/dark toggle, language, and theme PRESET preview cards — each card
   is a little mock window in that preset's own colours; one tap sets
   dark/light + design theme + background together. An All / Light / Dark
   filter sits on top, like a proper settings appearance page.
--------------------------------------------------------------------------- */
export function AppearancePanel({
  dark, onSetDark, lang, onLang, accent, onAccent, bg, onBg, anim, onAnim,
}: {
  dark: boolean; onSetDark: (dark: boolean) => void;
  lang: Lang; onLang: (l: Lang) => void;
  accent: AccentKey; onAccent: (a: AccentKey) => void;
  bg: BgKey; onBg: (b: BgKey) => void;
  anim: AnimMode; onAnim: (m: AnimMode) => void;
}) {
  const [filter, setFilter] = useState<"all" | "light" | "dark">("all");
  const [showAllPresets, setShowAllPresets] = useState(false);
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[.07] dark:bg-white/[.03]">
      <p className="flex items-center gap-1.5 font-display text-[13px] font-semibold">
        <Palette size={14} className="text-accent-500" /> {L("চেহারা ও থিম", "Appearance")}
      </p>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">{L("থিম", "Theme")}</span>
        <ThemeToggle dark={dark} onToggle={() => onSetDark(!dark)} />
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">{L("ভাষা", "Language")}</span>
        <div className="flex overflow-hidden rounded-xl border border-slate-300 text-xs font-bold dark:border-white/15" role="group" aria-label={L("ভাষা", "Language")}>
          <button type="button" onClick={() => onLang("bn")}
            className={`px-2.5 py-1.5 transition ${lang === "bn" ? "bg-accent-500 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
            বাংলা
          </button>
          <button type="button" onClick={() => onLang("en")}
            className={`px-2.5 py-1.5 transition ${lang === "en" ? "bg-accent-500 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
            EN
          </button>
        </div>
      </div>

      <div className="mt-3">
        <span className="text-xs text-slate-500 dark:text-slate-400">{L("ব্যাকগ্রাউন্ড অ্যানিমেশন", "Background animation")}</span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {([["all", "সব একসাথে", "All together"], ["atoms", "পরমাণু", "Atoms"], ["bubbles", "বাবল", "Bubbles"], ["lightning", "বিদ্যুৎ", "Lightning"], ["off", "বন্ধ", "Off"]] as [AnimMode, string, string][]).map(([k, bn, en]) => (
            <button key={k} type="button" onClick={() => onAnim(k)} aria-pressed={anim === k}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${anim === k ? "bg-accent-500 text-white" : "border border-slate-300 text-slate-500 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
              {L(bn, en)}
            </button>
          ))}
        </div>
      </div>

      <div className="my-3.5 border-t border-slate-200/80 dark:border-white/[.06]" />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{L("থিম প্রিসেট", "Theme presets")}</p>
        <div className="flex overflow-hidden rounded-lg border border-slate-200 text-[10px] font-bold dark:border-white/10" role="group" aria-label={L("প্রিসেট ছাঁকনি", "Preset filter")}>
          {([["all", "সব", "All"], ["light", "লাইট", "Light"], ["dark", "ডার্ক", "Dark"]] as const).map(([k, bn, en]) => (
            <button key={k} type="button" onClick={() => setFilter(k)}
              className={`px-2 py-1 transition ${filter === k ? "bg-accent-500 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]"}`}>
              {L(bn, en)}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {PRESETS.filter((p) => filter === "all" || (filter === "dark") === p.dark).slice(0, showAllPresets ? undefined : 3).map((p) => {
          const selected = dark === p.dark && accent === p.accent && bg === p.bg;
          const bgSwatch = BACKGROUNDS.find((b) => b.key === p.bg)?.swatch ?? "#888888";
          const acc = ACCENTS.find((a) => a.key === p.accent);
          const accGrad = acc ? `linear-gradient(135deg, ${acc.grad[0]}, ${acc.grad[1]})` : "#6366F1";
          return (
            <button key={p.key} type="button" aria-pressed={selected}
              onClick={() => { onSetDark(p.dark); onAccent(p.accent); onBg(p.bg); }}
              className="text-left transition-colors duration-200">
              <span
                className={`relative block h-[74px] overflow-hidden rounded-xl shadow-sm transition ${selected ? "ring-2 ring-accent-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900" : "ring-1 ring-black/10"}`}
                style={{ background: bgSwatch }}
              >
                <span className={`absolute inset-x-2.5 bottom-0 top-2.5 block rounded-t-lg px-2 pt-1.5 shadow ${p.dark ? "bg-[#101019]/95" : "bg-white/95"}`}>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: accGrad }} />
                    <span className={`h-1.5 w-1.5 rounded-full ${p.dark ? "bg-white/25" : "bg-slate-300"}`} />
                    <span className={`h-1.5 w-1.5 rounded-full ${p.dark ? "bg-white/25" : "bg-slate-300"}`} />
                    <span className="ml-auto h-2 w-7 rounded-full" style={{ background: accGrad }} />
                  </span>
                  <span className={`mt-2 block h-1.5 w-4/5 rounded-full ${p.dark ? "bg-white/30" : "bg-slate-300/90"}`} />
                  <span className={`mt-1.5 block h-1.5 w-3/5 rounded-full ${p.dark ? "bg-white/20" : "bg-slate-200"}`} />
                  <span className={`mt-1.5 block h-1.5 w-2/3 rounded-full ${p.dark ? "bg-white/20" : "bg-slate-200"}`} />
                </span>
                {selected && (
                  <span className="absolute right-1.5 top-1.5 grid h-[18px] w-[18px] place-items-center rounded-full bg-accent-500 text-white shadow">
                    <Check size={11} strokeWidth={3.4} />
                  </span>
                )}
              </span>
              <span className={`mt-1.5 block truncate text-center text-[11px] font-semibold ${selected ? "text-accent-600 dark:text-accent-300" : "text-slate-500 dark:text-slate-400"}`}>
                {L(p.bn, p.en)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="my-3.5 border-t border-slate-200/80 dark:border-white/[.06]" />
      {PRESETS.filter((p) => filter === "all" || (filter === "dark") === p.dark).length > 3 && (
        <button type="button" className="mt-2.5 text-xs font-semibold text-accent-600 dark:text-accent-300"
          onClick={() => setShowAllPresets(!showAllPresets)}>
          {showAllPresets ? L("কম দেখুন", "Show less") : L(`আরও দেখুন (${PRESETS.filter((p) => filter === "all" || (filter === "dark") === p.dark).length - 3}টি)`, `Show more (${PRESETS.filter((p) => filter === "all" || (filter === "dark") === p.dark).length - 3} more)`)}
        </button>
      )}
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{L("ছবির থিম", "Photo themes")}</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {BACKGROUNDS.filter((b) => b.img).map((b) => {
          const selected = bg === b.key;
          return (
            <button key={b.key} type="button" aria-pressed={selected}
              onClick={() => onBg(b.key)}
              className="text-left transition-colors duration-200">
              <span
                className={`relative block h-[74px] overflow-hidden rounded-xl shadow-sm transition ${selected ? "ring-2 ring-accent-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900" : "ring-1 ring-black/10"}`}
                style={{ backgroundImage: `url(${b.img})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <span className={`absolute inset-x-2.5 bottom-0 top-2.5 block rounded-t-lg px-2 pt-1.5 shadow ${dark ? "bg-[#101019]/85" : "bg-white/85"}`}>
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                    <span className={`h-1.5 w-1.5 rounded-full ${dark ? "bg-white/25" : "bg-slate-300"}`} />
                    <span className={`h-1.5 w-1.5 rounded-full ${dark ? "bg-white/25" : "bg-slate-300"}`} />
                  </span>
                  <span className={`mt-2 block h-1.5 w-4/5 rounded-full ${dark ? "bg-white/30" : "bg-slate-300/90"}`} />
                  <span className={`mt-1.5 block h-1.5 w-3/5 rounded-full ${dark ? "bg-white/20" : "bg-slate-200"}`} />
                </span>
                {selected && (
                  <span className="absolute right-1.5 top-1.5 grid h-[18px] w-[18px] place-items-center rounded-full bg-accent-500 text-white shadow">
                    <Check size={11} strokeWidth={3.4} />
                  </span>
                )}
              </span>
              <span className={`mt-1.5 block truncate text-center text-[11px] font-semibold ${selected ? "text-accent-600 dark:text-accent-300" : "text-slate-500 dark:text-slate-400"}`}>
                {L(b.bn, b.en)}
              </span>
            </button>
          );
        })}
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
      <div className="h-full bg-accent-500 transition-[width] duration-150" style={{ width: `${pct}%` }} />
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
              {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-accent-500" />}
              <item.icon size={20} className={active ? "scale-110 transition" : ""} />
              {L(item.bn, item.en)}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
