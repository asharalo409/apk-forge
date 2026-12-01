import { useEffect, useRef, useState } from "react";
import {
  BookOpen, Download, Hammer, Home as HomeIcon, LayoutDashboard, LogOut,
  Menu, Moon, ShieldCheck, Smartphone, Sun, UserRound, X,
} from "lucide-react";
import { useAuth } from "./lib/auth";
import type { Page } from "./lib/types";
import Home from "./pages/Home";
import Builder from "./pages/Builder";
import ConsolePage from "./pages/Console";
import Downloads from "./pages/Downloads";
import Dashboard from "./pages/Dashboard";
import Docs from "./pages/Docs";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";

const MARKETING_NAV: { key: Page; label: string }[] = [
  { key: "home", label: "হোম" },
  { key: "builder", label: "বিল্ডার" },
  { key: "downloads", label: "ডাউনলোড" },
  { key: "dashboard", label: "ড্যাশবোর্ড" },
  { key: "docs", label: "নির্দেশিকা" },
];

const APP_NAV: { key: Page; label: string; icon: typeof HomeIcon }[] = [
  { key: "dashboard", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { key: "builder", label: "বিল্ডার", icon: Hammer },
  { key: "downloads", label: "ডাউনলোড", icon: Download },
  { key: "docs", label: "নির্দেশিকা", icon: BookOpen },
];

/* Drawer (mobile) navigation for the marketing layout — same pages, with icons. */
const MARKETING_DRAWER_NAV: { key: Page; label: string; icon: typeof HomeIcon }[] = [
  { key: "home", label: "হোম", icon: HomeIcon },
  { key: "dashboard", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { key: "builder", label: "বিল্ডার", icon: Hammer },
  { key: "downloads", label: "ডাউনলোড", icon: Download },
  { key: "docs", label: "নির্দেশিকা", icon: BookOpen },
];

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="flex items-center gap-2.5" onClick={onClick}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600 text-white shadow-glow">
        <Smartphone size={19} />
      </span>
      <span className="font-display text-lg font-bold tracking-tight">
        APK <span className="gradient-text">Forge</span>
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
  items: { key: Page; label: string; icon: typeof HomeIcon }[];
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
        aria-label="মেনু"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-white/[.06]">
          <Logo onClick={() => { onLogo(); onClose(); }} />
          <button
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white"
            onClick={onClose}
            aria-label="মেনু বন্ধ করুন"
          >
            <X size={19} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {items.map((item) => {
            const active = activeKey === item.key || (item.key === "downloads" && activeKey === "console");
            return (
              <button
                key={item.key}
                onClick={() => { onNavigate(item.key); onClose(); }}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200 ${
                  active
                    ? "bg-gradient-to-r from-blue-600/12 via-accent-500/12 to-violet-600/12 text-accent-600 dark:from-blue-500/15 dark:via-accent-500/15 dark:to-violet-500/15 dark:text-white"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white"}`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-blue-500 to-violet-500" />
                )}
                <item.icon size={18} className={active ? "text-accent-500 dark:text-accent-300" : ""} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-slate-200/80 p-4 dark:border-white/[.06]">{footer}</div>
      </aside>
    </div>
  );
}

export default function App() {
  const { user, profile, isGuest, signOut } = useAuth();
  const [page, setPage] = useState<Page>("home");
  const [buildId, setBuildId] = useState<string | null>(null);
  const [dark, setDark] = useState(() => localStorage.getItem("apkforge_theme") !== "light");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const edgeTouch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("apkforge_theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);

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
  }

  const isAdmin = profile?.role === "admin";
  const appNav = isAdmin
    ? [...APP_NAV, { key: "admin" as Page, label: "অ্যাডমিন", icon: ShieldCheck }]
    : APP_NAV;
  const marketingDrawerNav = isAdmin
    ? [...MARKETING_DRAWER_NAV, { key: "admin" as Page, label: "অ্যাডমিন", icon: ShieldCheck }]
    : MARKETING_DRAWER_NAV;
  const appDrawerNav = [
    { key: "home" as Page, label: "Home", icon: HomeIcon },
    ...appNav,
  ];
  const isMarketing = page === "home" || page === "auth";

  const themeButton = (
    <button className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white"
      onClick={() => setDark((d) => !d)} aria-label="থিম বদলান">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );

  const hamburgerButton = (
    <button
      className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-white/[.06] dark:hover:text-white lg:hidden"
      onClick={() => setDrawerOpen(true)}
      aria-label="মেনু খুলুন"
    >
      <Menu size={21} />
    </button>
  );

  const accountArea = user ? (
    <>
      <span className="hidden max-w-[180px] truncate text-sm text-slate-500 dark:text-slate-300 sm:block">
        {profile?.display_name || user.email}
      </span>
      <button className="btn-ghost !px-3.5 !py-2 text-xs" onClick={() => void signOut()}>
        <LogOut size={15} /> সাইন আউট
      </button>
    </>
  ) : (
    <button className="btn-primary !px-4 !py-2 text-xs" onClick={() => navigate("auth")}>
      <UserRound size={15} /> {isGuest ? "অতিথি — সাইন ইন করুন" : "সাইন ইন"}
    </button>
  );

  /* User card + theme row shown at the bottom of the mobile drawer. */
  const drawerFooter = (
    <>
      {user ? (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 font-display text-sm font-bold text-white">
            {(profile?.display_name || user.email || "U").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{profile?.display_name || user.email}</p>
            <p className="truncate text-xs capitalize text-slate-400">{profile?.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}{isGuest ? " · অতিথি" : ""}</p>
          </div>
          <button className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[.06] dark:hover:text-white"
            onClick={() => { setDrawerOpen(false); void signOut(); }} aria-label="সাইন আউট">
            <LogOut size={16} />
          </button>
        </div>
      ) : (
        <button className="btn-primary w-full !py-2.5 text-xs" onClick={() => navigate("auth")}>
          <UserRound size={15} /> {isGuest ? "অতিথি — সাইন ইন করুন" : "সাইন ইন"}
        </button>
      )}
      <div className="mt-3 flex items-center justify-between px-1">
        <span className="text-xs text-slate-400">থিম</span>
        {themeButton}
      </div>
    </>
  );

  const pageContent = (
    <>
      {page === "home" && <Home onNavigate={navigate} />}
      {page === "builder" && <Builder onNavigate={navigate} />}
      {page === "console" && <ConsolePage buildId={buildId} onNavigate={navigate} />}
      {page === "downloads" && <Downloads onNavigate={navigate} />}
      {page === "dashboard" && <Dashboard onNavigate={navigate} />}
      {page === "docs" && <Docs />}
      {page === "admin" && <Admin />}
      {page === "auth" && <Auth onNavigate={navigate} />}
    </>
  );

  if (isMarketing) {
    return (
      <div className="flex min-h-screen flex-col" {...edgeSwipe}>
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
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
            {hamburgerButton}
            <Logo onClick={() => navigate("home")} />
            <nav className="ml-8 hidden items-center gap-1 lg:flex">
              {MARKETING_NAV.map((item) => (
                <button key={item.key} onClick={() => navigate(item.key)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${page === item.key ? "bg-accent-500/10 text-accent-600 dark:text-accent-300" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.06] dark:hover:text-white"}`}>
                  {item.label}
                </button>
              ))}
              {isAdmin && (
                <button onClick={() => navigate("admin")}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.06] dark:hover:text-white">
                  অ্যাডমিন
                </button>
              )}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              {themeButton}
              {accountArea}
            </div>
          </div>
        </header>

        <main className="flex-1">{pageContent}</main>

        <footer className="border-t border-slate-200 bg-white dark:border-white/[.07] dark:bg-navy-925">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-3 sm:px-6">
            <div>
              <Logo onClick={() => navigate("home")} />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                প্রজেক্টের ZIP আপলোড করুন আর পেয়ে যান আসল Android APK — নিজে থেকেই শনাক্ত, বিল্ড আর যাচাই করা। নতুনদের জন্য তৈরি, ফ্রি-টিয়ার সুবিধায় চলে।
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold">প্ল্যাটফর্ম</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("builder")}>বিল্ডার</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("downloads")}>ডাউনলোড সেন্টার</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("dashboard")}>ড্যাশবোর্ড</button></li>
                <li><button className="transition hover:text-accent-500" onClick={() => navigate("docs")}>নির্দেশিকা</button></li>
              </ul>
            </div>
            <div>
              <p className="font-display text-sm font-semibold">সৎ সীমাবদ্ধতা</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                বিল্ড চলে GitHub Actions-এর ফ্রি মিনিটে — এটি একটি পরীক্ষামূলক রানার, গ্যারান্টিযুক্ত প্রোডাকশন সার্ভিস নয়।
                বিল্ড চলতে না পারলে ভুয়া সাফল্যের বদলে আপনি পরিষ্কার বার্তা দেখতে পাবেন।
              </p>
            </div>
          </div>
          <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-400 dark:border-white/[.07]">
            © {new Date().getFullYear()} APK Forge — আপনার ZIP থেকে Android অ্যাপ বানান।
          </div>
        </footer>
      </div>
    );
  }

  /* ------- App shell (sidebar) for Builder / Console / Downloads / Dashboard / Docs / Admin ------- */
  return (
    <div className="min-h-screen lg:flex" {...edgeSwipe}>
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
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <button onClick={() => navigate("home")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white">
            <HomeIcon size={18} /> হোম
          </button>
          {appNav.map((item) => (
            <button key={item.key} onClick={() => navigate(item.key)}
              className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200 ${
                page === item.key || (item.key === "downloads" && page === "console")
                  ? "bg-gradient-to-r from-blue-600/12 via-accent-500/12 to-violet-600/12 text-accent-600 dark:from-blue-500/15 dark:via-accent-500/15 dark:to-violet-500/15 dark:text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[.05] dark:hover:text-white"}`}>
              {(page === item.key || (item.key === "downloads" && page === "console")) && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-blue-500 to-violet-500" />
              )}
              <item.icon size={18} className={page === item.key ? "text-accent-500 dark:text-accent-300" : ""} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-200/80 p-4 dark:border-white/[.06]">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 font-display text-sm font-bold text-white">
                {(profile?.display_name || user.email || "U").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{profile?.display_name || user.email}</p>
                <p className="truncate text-xs capitalize text-slate-400">{profile?.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}{isGuest ? " · অতিথি" : ""}</p>
              </div>
              <button className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[.06] dark:hover:text-white"
                onClick={() => void signOut()} aria-label="সাইন আউট">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn-primary w-full !py-2.5 text-xs" onClick={() => navigate("auth")}>
              <UserRound size={15} /> {isGuest ? "অতিথি — সাইন ইন করুন" : "সাইন ইন"}
            </button>
          )}
          <div className="mt-3 flex items-center justify-between px-1">
            <span className="text-xs text-slate-400">থিম</span>
            {themeButton}
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/[.07] dark:bg-navy-950/85 lg:hidden">
        <div className="flex h-14 items-center gap-2 px-4">
          {hamburgerButton}
          <Logo onClick={() => navigate("home")} />
          <div className="ml-auto flex items-center gap-1.5">
            {themeButton}
            {user ? (
              <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => void signOut()}>
                <LogOut size={14} /> সাইন আউট
              </button>
            ) : (
              <button className="btn-primary !px-3.5 !py-1.5 text-xs" onClick={() => navigate("auth")}>
                <UserRound size={14} /> সাইন ইন
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="min-w-0 flex-1 animate-fade-in">{pageContent}</main>
    </div>
  );
}
