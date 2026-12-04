import { useEffect, useRef, useState } from "react";
import {
  BookOpen, Download, Globe, Hammer, Home as HomeIcon, LayoutDashboard, LifeBuoy, Loader2, LogOut,
  Menu, Settings, ShieldCheck, Smartphone, UserRound, Wrench, X,
} from "lucide-react";
import { useAuth } from "./lib/auth";
import { getLang, setLang, L, type Lang } from "./lib/lang";
import { fetchMyBuilds } from "./lib/data";
import { useDisplayProgress, formatClock } from "./lib/progress";
import { ThemeToggle } from "./components/ui";
import Toasts from "./components/Toasts";
import { fireConfetti, toast } from "./components/celebrate";
import { BACKGROUNDS, MobileBottomNav, ScrollProgress, type AccentKey, type BgKey } from "./components/shell";
import LivingBackground, { type AnimMode } from "./components/LivingBackground";
import { NotificationsBell, useBuildNotifications, useSupportNotifications, type AppNotification } from "./components/Notifications";
import InstallPrompt from "./components/InstallPrompt";
import { buildStages, isTerminal, type Build } from "./lib/types";
import type { Page } from "./lib/types";
import Home from "./pages/Home";
import EmbedPreview from "./pages/EmbedPreview";
import { lazy, Suspense } from "react";
const Builder = lazy(() => import("./pages/Builder"));
const ConsolePage = lazy(() => import("./pages/Console"));
const Downloads = lazy(() => import("./pages/Downloads"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const SettingsPage = lazy(() => import("./pages/Settings"));
const Docs = lazy(() => import("./pages/Docs"));
const Admin = lazy(() => import("./pages/Admin"));
const Tools = lazy(() => import("./pages/Tools"));
const Help = lazy(() => import("./pages/Help"));
const Preview = lazy(() => import("./pages/Preview"));
const Auth = lazy(() => import("./pages/Auth"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));

const MARKETING_NAV: { key: Page; bn: string; en: string }[] = [
  { key: "home", bn: "হোম", en: "Home" },
  { key: "builder", bn: "বিল্ডার", en: "Builder" },
  { key: "downloads", bn: "ডাউনলোড", en: "Downloads" },
  { key: "gallery", bn: "গ্যালারি", en: "Gallery" },
  { key: "dashboard", bn: "ড্যাশবোর্ড", en: "Dashboard" },
  { key: "docs", bn: "নির্দেশিকা", en: "Docs" },
  { key: "tools", bn: "টুলস", en: "Tools" },
];

const APP_NAV: { key: Page; bn: string; en: string; icon: typeof HomeIcon }[] = [
  { key: "dashboard", bn: "ড্যাশবোর্ড", en: "Dashboard", icon: LayoutDashboard },
  { key: "builder", bn: "বিল্ডার", en: "Builder", icon: Hammer },
  { key: "downloads", bn: "ডাউনলোড", en: "Downloads", icon: Download },
  { key: "gallery", bn: "গ্যালারি", en: "Gallery", icon: Globe },
  { key: "docs", bn: "নির্দেশিকা", en: "Docs", icon: BookOpen },
  { key: "tools", bn: "টুলস", en: "Tools", icon: Wrench },
  { key: "help", bn: "সাহায্য", en: "Help", icon: LifeBuoy },
  { key: "settings", bn: "সেটিংস", en: "Settings", icon: Settings },
];

/* Drawer (mobile) navigation for the marketing layout — same pages, with icons. */
const MARKETING_DRAWER_NAV: { key: Page; bn: string; en: string; icon: typeof HomeIcon }[] = [
  { key: "home", bn: "হোম", en: "Home", icon: HomeIcon },
  { key: "dashboard", bn: "ড্যাশবোর্ড", en: "Dashboard", icon: LayoutDashboard },
  { key: "builder", bn: "বিল্ডার", en: "Builder", icon: Hammer },
  { key: "downloads", bn: "ডাউনলোড", en: "Downloads", icon: Download },
  { key: "gallery", bn: "গ্যালারি", en: "Gallery", icon: Globe },
  { key: "docs", bn: "নির্দেশিকা", en: "Docs", icon: BookOpen },
  { key: "tools", bn: "টুলস", en: "Tools", icon: Wrench },
  { key: "help", bn: "সাহায্য", en: "Help", icon: LifeBuoy },
  { key: "settings", bn: "সেটিংস", en: "Settings", icon: Settings },
];

/* Real routes (audit 1.2/2.2/3.4): every page has a URL; /build/:id deep-links
   to a build's console. History API keeps SPA navigation; popstate restores it. */
const PAGE_PATHS: Record<Page, string> = {
  home: "/", builder: "/builder", console: "/console", downloads: "/downloads",
  gallery: "/gallery", dashboard: "/dashboard", settings: "/settings", docs: "/docs",
  tools: "/tools", help: "/help", preview: "/preview", admin: "/admin", auth: "/auth",
  privacy: "/privacy", terms: "/terms",
};
const PAGE_TITLES: Record<Page, [string, string]> = {
  home: ["APK Forge — ZIP থেকে APK বানান", "APK Forge — Turn your ZIP into an APK"],
  builder: ["বিল্ডার — APK Forge", "Builder — APK Forge"],
  console: ["বিল্ড কনসোল — APK Forge", "Build console — APK Forge"],
  downloads: ["ডাউনলোড — APK Forge", "Downloads — APK Forge"],
  gallery: ["গ্যালারি — APK Forge", "Gallery — APK Forge"],
  dashboard: ["ড্যাশবোর্ড — APK Forge", "Dashboard — APK Forge"],
  settings: ["সেটিংস — APK Forge", "Settings — APK Forge"],
  docs: ["নির্দেশিকা — APK Forge", "Docs — APK Forge"],
  tools: ["টুলস — APK Forge", "Tools — APK Forge"],
  help: ["সাহায্য — APK Forge", "Help — APK Forge"],
  preview: ["প্রিভিউ — APK Forge", "Preview — APK Forge"],
  admin: ["অ্যাডমিন — APK Forge", "Admin — APK Forge"],
  auth: ["সাইন ইন — APK Forge", "Sign in — APK Forge"],
  privacy: ["গোপনীয়তা নীতি — APK Forge", "Privacy Policy — APK Forge"],
  terms: ["ব্যবহারের শর্তাবলি — APK Forge", "Terms of Use — APK Forge"],
};
function pathToRoute(pathname: string): { page: Page; buildId: string | null } {
  const parts = pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  if (parts.length === 0) return { page: "home", buildId: null };
  if (parts[0] === "build" && parts[1]) return { page: "console", buildId: parts[1] };
  if (parts[0] === "preview" && parts[1]) return { page: "preview", buildId: parts[1] };
  if (parts.length === 1) {
    const entry = (Object.keys(PAGE_PATHS) as Page[]).find((k) => PAGE_PATHS[k] === `/${parts[0]}`);
    if (entry) return { page: entry, buildId: null };
  }
  return { page: "home", buildId: null };
}
function urlFor(p: Page, id?: string | null): string {
  if (p === "console" && id) return `/build/${id}`;
  if (p === "preview" && id) return `/preview/${id}`;
  return PAGE_PATHS[p];
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="flex shrink-0 items-center gap-2" onClick={onClick}>
      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-accent-500 text-white">
        <Smartphone size={17} />
      </span>
      <span className="whitespace-nowrap font-display text-[17px] font-bold tracking-tight">
        APK <span className="text-accent-500">Forge</span>
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------------------
   Mobile slide-in drawer: opens from the left over a dimmed overlay.
   Closes on link tap, overlay tap, the X button, a left swipe, or Escape.
   Always mounted so the slide animation runs both ways; pointer events are
   disabled while it is closed.
--------------------------------------------------------------------------- */
function MobileDrawer({
  open, onClose, items, activeKey, onNavigate, footer, onLogo,
}: {
  open: boolean;
  onClose: () => void;
  items: { key: Page; bn: string; en: string; icon: typeof HomeIcon }[];
  activeKey: Page;
  onNavigate: (p: Page) => void;
  footer: React.ReactNode;
  onLogo: () => void;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touch.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const t = e.changedTouches[0];
        if (t.clientX - start.x < -50 && Math.abs(t.clientY - start.y) < 60) onClose();
      }}
    >
      {/* Dimmed overlay */}
      <div
        className={`absolute inset-0 bg-navy-950/60 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      {/* Panel */}
      <aside
        className={`absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out dark:bg-navy-925 ${open ? "translate-x-0" : "-translate-x-full"}`}
        role="dialog"
        aria-modal="true"
        aria-label={L("মেনু", "Menu")}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-white/[.06]">
          <Logo onClick={() => { onLogo(); onClose(); }} />
          <button
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white"
            onClick={onClose}
            aria-label={L("মেনু বন্ধ করুন", "Close menu")}
          >
            <X size={19} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
        <nav className="space-y-1 px-3 py-5">
          {items.map((item) => {
            const active = activeKey === item.key || (item.key === "downloads" && activeKey === "console");
            return (
              <button
                key={item.key}
                onClick={() => { onNavigate(item.key); onClose(); }}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200 ${
                  active
                    ? "bg-accent-500/10 text-accent-600 dark:bg-accent-500/15 dark:text-white"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white"}`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-blue-500 to-violet-500" />
                )}
                <item.icon size={18} className={active ? "text-accent-500 dark:text-accent-300" : ""} />
                {L(item.bn, item.en)}
              </button>
            );
          })}
        </nav>
        </div>
        <div className="border-t border-slate-200/80 p-4 dark:border-white/[.06]">{footer}</div>
      </aside>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Live build status bar: while any of the user's builds is running, a small
   floating bar stays at the bottom of the screen showing the app name, the
   current stage and the progress — tap it to open that build's console.
--------------------------------------------------------------------------- */
function LiveBuildBar({ currentBuildId, onOpen }: { currentBuildId: string | null; onOpen: (id: string) => void }) {
  const { user, isGuest } = useAuth();
  const [active, setActive] = useState<Build | null>(null);
  const prevActive = useRef<Build | null>(null);
  const fired = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user || isGuest) { setActive(null); return; }
    let alive = true;
    async function check() {
      try {
        const builds = await fetchMyBuilds();
        if (!alive) return;
        /* A build we were watching just finished → celebrate + toast once. */
        const prev = prevActive.current;
        if (prev && !fired.current.has(prev.id)) {
          const now = builds.find((b) => b.id === prev.id);
          if (now && isTerminal(now.status)) {
            fired.current.add(prev.id);
            if (now.status === "completed") {
              fireConfetti();
              toast(L("বিল্ড সম্পন্ন হয়েছে!", "Build completed!"), now.app_name || undefined, "success");
            } else if (now.status === "failed" || now.status === "unsupported") {
              toast(L("বিল্ড ব্যর্থ হয়েছে", "Build failed"), now.error_message || now.app_name || undefined, "error");
            }
          }
        }
        const act = builds.find((b) => !isTerminal(b.status)) ?? null;
        prevActive.current = act;
        setActive(act);
      } catch { /* keep the last known state */ }
    }
    void check();
    const t = window.setInterval(check, 8000);
    return () => { alive = false; window.clearInterval(t); };
  }, [user, isGuest]);

  const disp = useDisplayProgress(active?.progress ?? 0, !!active, active?.created_at ?? "");
  if (!active || active.id === currentBuildId) return null;
  const stage = buildStages().find((s) => s.key === active.status)?.label
    ?? (active.status === "queued" ? L("অপেক্ষমাণ", "Queued") : active.status);

  return (
    <button
      type="button"
      onClick={() => onOpen(active.id)}
      className="fixed bottom-[86px] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl border border-white/25 bg-navy-950/90 text-left text-white shadow-xl backdrop-blur-xl transition duration-300 lg:bottom-4"
    >
      <span className="flex items-center gap-3 px-4 pb-3 pt-3.5">
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-500">
          <Hammer size={18} />
          <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 ring-2 ring-navy-950" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-semibold leading-tight">
            {active.app_name || L("Android অ্যাপ", "Android App")}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
            <Loader2 size={12} className="animate-spin" /> {stage} · <span className="font-mono font-semibold text-slate-100">{formatClock(disp.seconds)}</span>
          </span>
        </span>
        <span className="font-display text-lg font-bold text-accent-300">{disp.pct}%</span>
      </span>
      <span className="block h-1 w-full bg-white/10">
        <span className="block h-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500 transition-all duration-700" style={{ width: `${disp.pct}%` }} />
      </span>
    </button>
  );
}

export default function App() {
  /* PWA: register the (single) service worker — it serves live previews
     and caches the app shell/assets. Skipped on embed pages, which must
     stay worker-free. */
  useEffect(() => {
    if ("serviceWorker" in navigator && !window.location.hash.startsWith("#embed")) {
      navigator.serviceWorker.register("/preview-sw.js").catch(() => { /* app cache simply stays off */ });
    }
  }, []);
  // Preview-runner mode (used on the separate preview origin): no shell,
  // no auth — just prepare the preview and hand the frame to the app.
  if (typeof window !== "undefined" && window.location.hash.startsWith("#embed=")) {
    return <EmbedPreview />;
  }
  return <MainApp />;
}

function MainApp() {
  const { user, profile, isGuest, signOut } = useAuth();
  useBuildNotifications(user?.id);
  useSupportNotifications(user?.id, profile?.role === "admin");

  function openNotification(n: AppNotification) {
    if (n.kind === "support") navigate("admin");
    else navigate("console", n.buildId);
  }
  const [page, setPage] = useState<Page>(() => pathToRoute(window.location.pathname).page);
  const [buildId, setBuildId] = useState<string | null>(() => pathToRoute(window.location.pathname).buildId);
  /* Light is the default (his order 2026-12-04): dark only when the user
     explicitly chose it. The key is versioned (_v2) because the old buggy
     default auto-saved "dark" into the old key on every visit — that
     poisoned value must be ignored once, or existing visitors stay dark
     forever even though they never chose it. */
  const [dark, setDark] = useState(() => localStorage.getItem("apkforge_theme_v2") === "dark");
  const [accent, setAccent] = useState<AccentKey>(() => (localStorage.getItem("apkforge_accent") as AccentKey) || "violet");
  const [bgTheme, setBgTheme] = useState<BgKey>(() => {
    const saved = localStorage.getItem("apkforge_bg");
    /* Photo themes were removed (his correction 2026-12-04) — an old saved
       photo key falls back to the default gradient theme. */
    return BACKGROUNDS.some((b) => b.key === saved) ? (saved as BgKey) : "aurora";
  });
  const [animMode, setAnimMode] = useState<AnimMode>(() => {
    const saved = localStorage.getItem("apkforge_anim") as AnimMode | null;
    if (saved) return saved;
    /* New visitors: animation OFF by default (his rule 2026-12-04) — anyone
       who wants it turns it on from Settings. */
    return "off";
  });

  useEffect(() => { localStorage.setItem("apkforge_anim", animMode); }, [animMode]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lang, setLangState] = useState<Lang>(() => getLang());
  const edgeTouch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("apkforge_theme_v2", dark ? "dark" : "light");
    localStorage.removeItem("apkforge_theme");
  }, [dark]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    localStorage.setItem("apkforge_accent", accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.bg = bgTheme;
    localStorage.setItem("apkforge_bg", bgTheme);
    // Gradient themes only — clear any inline paint and let the CSS
    // backdrops (html[data-bg]) style the page.
    const body = document.body.style;
    body.backgroundImage = "";
    body.backgroundSize = "";
    body.backgroundPosition = "";
    body.backgroundRepeat = "";
    body.backgroundAttachment = "";
  }, [bgTheme, dark]);

  /* Spotlight: cards get --mx/--my vars so a soft glow follows the pointer. */
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    function onMove(e: PointerEvent) {
      const card = (e.target as HTMLElement).closest?.(".card") as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      if (r.width === 0) return;
      card.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);

  useEffect(() => {
    document.title = L("APK Forge — আপনার ZIP থেকে Android অ্যাপ বানান", "APK Forge — Turn Your ZIP Into An Android App");
  }, [lang]);

  function switchLang(next: Lang) {
    setLang(next);
    setLangState(next);
  }

  const langToggle = (
    <div className="flex shrink-0 rounded-full bg-slate-100 p-0.5 text-[11px] font-bold dark:bg-white/[.08]" role="group" aria-label={L("ভাষা", "Language")}>
      <button type="button" onClick={() => switchLang("bn")}
        className={`rounded-full px-2.5 py-1 transition ${lang === "bn" ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}`}>
        বাংলা
      </button>
      <button type="button" onClick={() => switchLang("en")}
        className={`rounded-full px-2.5 py-1 transition ${lang === "en" ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}`}>
        EN
      </button>
    </div>
  );

  /* Close the drawer whenever the page changes, lock body scroll while it is
     open, and let Escape close it. */
  useEffect(() => { setDrawerOpen(false); }, [page]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawerOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  /* Edge swipe: a rightward swipe starting within 24px of the left edge
     opens the drawer. */
  const edgeSwipe = {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      edgeTouch.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const start = edgeTouch.current;
      edgeTouch.current = null;
      if (!start || drawerOpen) return;
      const t = e.changedTouches[0];
      if (start.x <= 24 && t.clientX - start.x > 60 && Math.abs(t.clientY - start.y) < 60) {
        setDrawerOpen(true);
      }
    },
  };

  function navigate(p: Page, id?: string) {
    if (id) setBuildId(id);
    setPage(p);
    const url = urlFor(p, id ?? (p === "console" || p === "preview" ? buildId : null));
    if (window.location.pathname !== url) window.history.pushState(null, "", url);
  }

  /* Browser back/forward restores the page from the URL. */
  useEffect(() => {
    const onPop = () => {
      const r = pathToRoute(window.location.pathname);
      setPage(r.page);
      setBuildId(r.buildId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* Per-page document title (audit 1.2). */
  useEffect(() => {
    const [bn, en] = PAGE_TITLES[page];
    document.title = L(bn, en);
  }, [page, lang]);

  const isAdmin = profile?.role === "admin";
  const appNav = isAdmin
    ? [...APP_NAV, { key: "admin" as Page, bn: "অ্যাডমিন", en: "Admin", icon: ShieldCheck }]
    : APP_NAV;
  const marketingDrawerNav = isAdmin
    ? [...MARKETING_DRAWER_NAV, { key: "admin" as Page, bn: "অ্যাডমিন", en: "Admin", icon: ShieldCheck }]
    : user
      ? MARKETING_DRAWER_NAV
      : MARKETING_DRAWER_NAV.filter((i) => ["home", "builder", "gallery", "docs"].includes(i.key));
  const guestNav = MARKETING_NAV.filter((i) => ["home", "builder", "gallery", "docs"].includes(i.key));
  const appDrawerNav = [
    { key: "home" as Page, bn: "হোম", en: "Home", icon: HomeIcon },
    ...appNav,
  ];
  const isMarketing = page === "home" || page === "auth";

  const themeButton = <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />;

  const hamburgerButton = (
    <button
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-white/[.06] dark:hover:text-white lg:hidden"
      onClick={() => setDrawerOpen(true)}
      aria-label={L("মেনু খুলুন", "Open menu")}
    >
      <Menu size={21} />
    </button>
  );

  const accountArea = user ? (
    <>
      <span className="hidden max-w-[180px] truncate text-sm text-slate-500 dark:text-slate-300 sm:block">
        {profile?.display_name || user.email}
      </span>
      <NotificationsBell userId={user.id} onOpen={openNotification} />
    </>
  ) : (
    <button className="btn-primary !px-4 !py-2 text-xs" onClick={() => navigate("auth")}>
      <UserRound size={15} /> {isGuest ? L("অতিথি — সাইন ইন করুন", "Guest — Sign in") : L("সাইন ইন", "Sign in")}
    </button>
  );

  /* User card + theme row shown at the bottom of the mobile drawer. */
  const drawerFooter = (
    <>
      {user ? (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-500 font-display text-sm font-bold text-white">
            {(profile?.display_name || user.email || "U").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{profile?.display_name || user.email}</p>
            <p className="truncate text-xs capitalize text-slate-400">{L(profile?.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী", profile?.role === "admin" ? "admin" : "user")}{isGuest ? L(" · অতিথি", " · guest") : ""}</p>
          </div>
          <button className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[.06] dark:hover:text-white"
            onClick={() => { setDrawerOpen(false); void signOut().then(() => navigate("home")); }} aria-label={L("সাইন আউট", "Sign out")}>
            <LogOut size={16} />
          </button>
        </div>
      ) : (
        <button className="btn-primary w-full !py-2.5 text-xs" onClick={() => navigate("auth")}>
          <UserRound size={15} /> {isGuest ? L("অতিথি — সাইন ইন করুন", "Guest — Sign in") : L("সাইন ইন", "Sign in")}
        </button>
      )}
    </>
  );

  const pageContent = (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center"><Loader2 size={26} className="animate-spin text-accent-500" /></div>}>
      {page === "home" && <Home onNavigate={navigate} />}
      {page === "builder" && <Builder onNavigate={navigate} />}
      {page === "console" && <ConsolePage buildId={buildId} onNavigate={navigate} />}
      {page === "downloads" && <Downloads onNavigate={navigate} />}
      {page === "gallery" && <Gallery signedIn={!!user} userId={user?.id ?? null} onNavigate={navigate} />}
      {page === "dashboard" && <Dashboard onNavigate={navigate} />}
      {page === "settings" && (
        <SettingsPage
          onNavigate={navigate}
          appearance={{
            dark, onSetDark: setDark,
            lang, onLang: switchLang,
            accent, onAccent: setAccent,
            bg: bgTheme, onBg: setBgTheme,
            anim: animMode, onAnim: setAnimMode,
          }}
        />
      )}
      {page === "docs" && <Docs />}
      {page === "tools" && <Tools />}
      {page === "help" && <Help />}
      {page === "preview" && <Preview buildId={buildId ?? ""} onNavigate={navigate} />}
      {page === "admin" && <Admin />}
      {page === "auth" && <Auth onNavigate={navigate} />}
      {page === "privacy" && <Privacy onNavigate={navigate} />}
      {page === "terms" && <Terms onNavigate={navigate} />}
      {page !== "preview" && page !== "console" && (
        <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 pb-10 pt-2 text-xs text-slate-400 sm:px-6">
          <span>© 2026 APK Forge</span>
          <button type="button" className="font-medium transition hover:text-accent-500" onClick={() => navigate("privacy")}>{L("গোপনীয়তা নীতি", "Privacy Policy")}</button>
          <button type="button" className="font-medium transition hover:text-accent-500" onClick={() => navigate("terms")}>{L("ব্যবহারের শর্তাবলি", "Terms of Use")}</button>
          <button type="button" className="font-medium transition hover:text-accent-500" onClick={() => navigate("help")}>{L("সাহায্য", "Help")}</button>
        </footer>
      )}
    </Suspense>
  );

  if (isMarketing) {
    return (
      <div key={lang} className="relative z-[1] flex min-h-screen flex-col" {...edgeSwipe}>
        <LivingBackground mode={animMode} />
        <ScrollProgress />
        <Toasts />
        <MobileDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          items={marketingDrawerNav}
          activeKey={page}
          onNavigate={navigate}
          onLogo={() => navigate("home")}
          footer={drawerFooter}
        />
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-white/[.07] dark:bg-navy-950/80">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
            {hamburgerButton}
            <Logo onClick={() => navigate("home")} />
            <nav className="ml-8 hidden items-center gap-1 lg:flex">
              {(user ? MARKETING_NAV : guestNav).map((item) => (
                <a key={item.key} href={urlFor(item.key)} onClick={(e) => { e.preventDefault(); navigate(item.key); }}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${page === item.key ? "bg-accent-500/10 text-accent-600 dark:text-accent-300" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.06] dark:hover:text-white"}`}>
                  {L(item.bn, item.en)}
                </a>
              ))}
              {isAdmin && (
                <button onClick={() => navigate("admin")}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.06] dark:hover:text-white">
                  {L("অ্যাডমিন", "Admin")}
                </button>
              )}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              {langToggle}
              {themeButton}
              {accountArea}
            </div>
          </div>
        </header>

        <main className="flex-1">{pageContent}</main>

        <LiveBuildBar currentBuildId={null} onOpen={(id) => navigate("console", id)} />
        <footer className="border-t border-slate-200 bg-white dark:border-white/[.07] dark:bg-navy-925">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-3 sm:px-6">
            <div>
              <Logo onClick={() => navigate("home")} />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {L("প্রজেক্টের ZIP আপলোড করুন আর পেয়ে যান আসল Android APK — নিজে থেকেই শনাক্ত, বিল্ড আর যাচাই করা। নতুনদের জন্য তৈরি, ফ্রি-টিয়ার সুবিধায় চলে।", "Upload a project ZIP and receive a real Android APK — automatically detected, built and validated. Built for beginners, powered by free-tier infrastructure.")}
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold">{L("প্ল্যাটফর্ম", "Platform")}</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("builder")}>{L("বিল্ডার", "Builder")}</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("downloads")}>{L("ডাউনলোড সেন্টার", "Download Center")}</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("dashboard")}>{L("ড্যাশবোর্ড", "Dashboard")}</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("docs")}>{L("নির্দেশিকা", "Documentation")}</button></li>
              </ul>
            </div>
            <div>
              <p className="font-display text-sm font-semibold">{L("সৎ সীমাবদ্ধতা", "Honest limits")}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {L("বিল্ড চলে GitHub Actions-এর ফ্রি মিনিটে — এটি একটি পরীক্ষামূলক রানার, গ্যারান্টিযুক্ত প্রোডাকশন সার্ভিস নয়। বিল্ড চলতে না পারলে ভুয়া সাফল্যের বদলে আপনি পরিষ্কার বার্তা দেখতে পাবেন।", "Builds run on GitHub Actions free minutes — an experimental runner, not a guaranteed production service. If a build cannot run, you will see a clear message instead of a fake success.")}
              </p>
            </div>
          </div>
          <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-400 dark:border-white/[.07]">
            © {new Date().getFullYear()} APK Forge — {L("আপনার ZIP থেকে Android অ্যাপ বানান।", "Turn your ZIP into an Android app.")}
          </div>
        </footer>
        <div className="h-[62px] lg:hidden" />
        <MobileBottomNav page={page} onNavigate={navigate} />
      </div>
    );
  }

  /* ------- App shell (sidebar) for Builder / Console / Downloads / Dashboard / Docs / Admin ------- */
  return (
    <div key={lang} className="relative z-[1] min-h-screen lg:flex" {...edgeSwipe}>
      <LivingBackground mode={animMode} />
      <ScrollProgress />
      <Toasts />
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={appDrawerNav}
        activeKey={page}
        onNavigate={navigate}
        onLogo={() => navigate("home")}
        footer={drawerFooter}
      />
      {/* Sidebar — desktop */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-slate-200 bg-white/80 backdrop-blur-xl dark:border-white/[.07] dark:bg-navy-925/90 lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200/80 px-5 dark:border-white/[.06]">
          <Logo onClick={() => navigate("home")} />
        </div>
        <div className="flex-1 overflow-y-auto">
        <nav className="space-y-1 px-3 py-5">
          <a href="/" onClick={(e) => { e.preventDefault(); navigate("home"); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white">
            <HomeIcon size={18} /> {L("হোম", "Home")}
          </a>
          {appNav.map((item) => (
            <a key={item.key} href={urlFor(item.key)} onClick={(e) => { e.preventDefault(); navigate(item.key); }}
              className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200 ${
                page === item.key || (item.key === "downloads" && page === "console")
                  ? "bg-accent-500/10 text-accent-600 dark:bg-accent-500/15 dark:text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white"}`}>
              {(page === item.key || (item.key === "downloads" && page === "console")) && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-blue-500 to-violet-500" />
              )}
              <item.icon size={18} className={page === item.key ? "text-accent-500 dark:text-accent-300" : ""} />
              {L(item.bn, item.en)}
            </a>
          ))}
        </nav>
        </div>
        <div className="border-t border-slate-200/80 p-4 dark:border-white/[.06]">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-500 font-display text-sm font-bold text-white">
                {(profile?.display_name || user.email || "U").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{profile?.display_name || user.email}</p>
                <p className="truncate text-xs capitalize text-slate-400">{L(profile?.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী", profile?.role === "admin" ? "admin" : "user")}{isGuest ? L(" · অতিথি", " · guest") : ""}</p>
              </div>
              <button className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[.06] dark:hover:text-white"
                onClick={() => void signOut().then(() => navigate("home"))} aria-label={L("সাইন আউট", "Sign out")}>
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn-primary w-full !py-2.5 text-xs" onClick={() => navigate("auth")}>
              <UserRound size={15} /> {isGuest ? L("অতিথি — সাইন ইন করুন", "Guest — Sign in") : L("সাইন ইন", "Sign in")}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/[.07] dark:bg-navy-950/85 lg:hidden">
        <div className="flex h-14 items-center gap-2 px-4">
          {hamburgerButton}
          <Logo onClick={() => navigate("home")} />
          <div className="ml-auto flex items-center gap-1.5">
            {langToggle}
            {themeButton}
            {user ? (
              <NotificationsBell userId={user.id} onOpen={openNotification} />
            ) : (
              <button className="btn-primary !px-3.5 !py-1.5 text-xs" onClick={() => navigate("auth")}>
                <UserRound size={14} /> {L("সাইন ইন", "Sign in")}
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="min-w-0 flex-1 animate-fade-in">{pageContent}</main>
      <div className="h-[62px] lg:hidden" />
      <MobileBottomNav page={page} onNavigate={navigate} />
      <InstallPrompt />
      <LiveBuildBar currentBuildId={page === "console" ? buildId : null} onOpen={(id) => navigate("console", id)} />
    </div>
  );
}
