import { useEffect, useMemo, useState } from "react";
import {
  Ban, CheckCircle2, ChevronRight, Download, FolderGit2, GalleryHorizontalEnd, Gauge, Hammer,
  HardDrive, Loader2, Rocket, Save, Search, Settings2, Smartphone, TrendingDown, TrendingUp, Wrench, XCircle,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { fetchMyBuilds, fetchMyProjects, fetchMyUsageLimits, updateProfile } from "../lib/data";
import { formatBytes, formatDate, type Build, type Page, type Project, type UsageLimits } from "../lib/types";
import { EmptyState, Reveal, SetupBanner, StatusBadge } from "../components/ui";
import { BuildListSkeleton, StatSkeleton } from "../components/skeletons";
import { AppearancePanel, type AccentKey, type BgKey } from "../components/shell";
import { L, type Lang } from "../lib/lang";

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

export type AppearanceProps = {
  dark: boolean; onSetDark: (dark: boolean) => void;
  lang: Lang; onLang: (l: Lang) => void;
  accent: AccentKey; onAccent: (a: AccentKey) => void;
  bg: BgKey; onBg: (b: BgKey) => void;
};

export default function Dashboard({ onNavigate, appearance }: { onNavigate: (p: Page, buildId?: string) => void; appearance: AppearanceProps }) {
  const { profile, user, isGuest } = useAuth();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [limits, setLimits] = useState<UsageLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState("");

  useEffect(() => {
    Promise.all([fetchMyBuilds(), fetchMyProjects()])
      .then(([b, p]) => { setBuilds(b); setProjects(p); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) void fetchMyUsageLimits(user.id).then(setLimits).catch(() => {});
  }, [user]);

  useEffect(() => { setDisplayName(profile?.display_name ?? ""); }, [profile]);

  const successful = builds.filter((b) => b.status === "completed").length;
  const failed = builds.filter((b) => b.status === "failed" || b.status === "unsupported").length;
  const running = builds.filter((b) => !["completed", "failed", "cancelled", "unsupported"].includes(b.status)).length;

  const finishedCount = builds.filter((b) => ["completed", "failed", "cancelled", "unsupported"].includes(b.status)).length;
  const successRate = finishedCount > 0 ? Math.round((successful / finishedCount) * 100) : 0;
  const storageBytes = builds.reduce((sum, b) => sum + (b.apk_size ?? 0) + (b.aab_size ?? 0), 0);

  const todayCount = builds.filter((b) => startOfDay(new Date(b.created_at)).getTime() === startOfDay(new Date()).getTime()).length;
  const now = new Date();
  const thisMonth = builds.filter((b) => { const d = new Date(b.created_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
  const lastMonth = builds.filter((b) => { const d = new Date(b.created_at); const m = new Date(now.getFullYear(), now.getMonth() - 1, 1); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).length;

  /* Last 14 days for the Mint-style lollipop chart. */
  const last14 = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const day = startOfDay(new Date());
    day.setDate(day.getDate() - (13 - i));
    const next = new Date(day); next.setDate(day.getDate() + 1);
    const count = builds.filter((b) => { const t = new Date(b.created_at).getTime(); return t >= day.getTime() && t < next.getTime(); }).length;
    return { label: String(day.getDate()), count, today: i === 13 };
  }), [builds]);
  const max14 = Math.max(1, ...last14.map((d) => d.count));

  /* Week-over-week delta for the total-builds stat card. */
  const weekDelta = useMemo(() => {
    const t0 = startOfDay(new Date()).getTime();
    const inRange = (b: Build, from: number, to: number) => { const t = new Date(b.created_at).getTime(); return t >= from && t < to; };
    const thisWeek = builds.filter((b) => inRange(b, t0 - 6 * 864e5, t0 + 864e5)).length;
    const prevWeek = builds.filter((b) => inRange(b, t0 - 13 * 864e5, t0 - 6 * 864e5)).length;
    if (prevWeek === 0) return thisWeek > 0 ? 100 : 0;
    return Math.round(((thisWeek - prevWeek) / prevWeek) * 100);
  }, [builds]);

  const q = query.trim().toLowerCase();
  const filteredBuilds = q ? builds.filter((b) => (b.app_name ?? "").toLowerCase().includes(q) || (b.package_name ?? "").toLowerCase().includes(q)) : builds;
  const filteredProjects = q ? projects.filter((p) => p.project_name.toLowerCase().includes(q)) : projects;

  async function saveName() {
    if (!user || !supabase) return;
    setSavingName(true); setNameMsg("");
    try {
      await updateProfile(user.id, { display_name: displayName.trim() || null });
      setNameMsg(L("সংরক্ষিত হয়েছে। পেজ রিলোড হলেই নতুন নাম দেখা যাবে।", "Saved. Your new name appears after the page reloads."));
    } catch (e) {
      setNameMsg(e instanceof Error ? e.message : L("সংরক্ষণ করা যায়নি।", "Could not save."));
    } finally { setSavingName(false); }
  }

  const statCards = [
    { icon: Hammer, label: L("মোট বিল্ড", "Total builds"), value: builds.length, chip: "bg-accent-500/12 text-accent-500 ring-accent-500/20", bar: "bg-accent-500", pct: 100, delta: weekDelta },
    { icon: CheckCircle2, label: L("সফল বিল্ড", "Successful"), value: successful, chip: "bg-emerald-500/12 text-emerald-500 ring-emerald-500/20", bar: "bg-emerald-500", pct: builds.length ? (successful / builds.length) * 100 : 0 },
    { icon: XCircle, label: L("ব্যর্থ বিল্ড", "Failed"), value: failed, chip: "bg-red-500/12 text-red-500 ring-red-500/20", bar: "bg-red-400", pct: builds.length ? (failed / builds.length) * 100 : 0 },
    { icon: Rocket, label: L("চলমান", "In progress"), value: running, chip: "bg-cyan-500/12 text-cyan-500 ring-cyan-500/20", bar: "bg-cyan-400", pct: builds.length ? Math.max(6, (running / builds.length) * 100) : 0 },
  ];

  const recentApps = builds.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Mint-style header: violet title + pill search */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-accent-600 dark:text-accent-300 sm:text-3xl">
            {L("ড্যাশবোর্ড", "Dashboard")}
          </h1>
          <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
            {L("স্বাগতম", "Welcome")}{profile?.display_name ? `, ${profile.display_name}` : user?.email ? `, ${user.email}` : isGuest ? L(", অতিথি", ", Guest") : ""} — {L("আপনার বিল্ড আর প্রজেক্ট এক নজরে।", "your builds and projects at a glance.")}
          </p>
        </div>
        <div className="relative ml-auto w-full max-w-xs">
          <Search size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L("অ্যাপ বা প্রজেক্ট খুঁজুন...", "Search anything here...")}
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-5 pr-11 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-accent-400 focus:ring-4 focus:ring-accent-500/15 dark:border-white/10 dark:bg-white/[.04] dark:shadow-none"
          />
        </div>
        <button className="btn-primary shrink-0 !rounded-full !px-5 !py-2.5 text-sm" onClick={() => onNavigate("builder")}>
          <Hammer size={16} /> {L("নতুন বিল্ড", "New build")}
        </button>
      </div>
      <div className="mt-5"><SetupBanner /></div>

      {loading ? (
        <div className="mt-6"><StatSkeleton /><BuildListSkeleton rows={2} /></div>
      ) : (
        <>
          {/* Hero row: activity chart card + right rail */}
          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
            <Reveal delay={0}>
              <div className="card card-hover h-full p-6 sm:p-7">
                <div className="flex flex-wrap gap-6">
                  <div className="min-w-[130px]">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{L("এখন চলমান বিল্ড", "Builds running right now")}</p>
                    <p className="mt-2 font-display text-[44px] font-bold leading-none text-accent-600 dark:text-accent-300">{running}</p>
                    <p className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Hammer size={13} className="text-accent-500" />
                      {L(`আজ মোট ${todayCount}টি বিল্ড হয়েছে`, `${todayCount} builds today`)}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <HardDrive size={13} className="text-accent-500" />
                      {L("মোট ফাইলের আকার", "Total file size")}: <strong className="text-slate-700 dark:text-slate-200">{formatBytes(storageBytes)}</strong>
                    </p>
                  </div>
                  {/* Gradient lollipop chart — builds per day, last 14 days */}
                  <div className="relative min-w-[240px] flex-1 overflow-hidden rounded-3xl bg-gradient-to-br from-accent-500 via-accent-600 to-violet-700 p-4 shadow-glow">
                    <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent,transparent_26px,rgba(255,255,255,.14)_27px)]" />
                    <div className="relative flex h-32 items-end justify-between gap-1 px-1">
                      {last14.map((d, i) => (
                        <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end" title={`${d.count}`}>
                          <span className={`mb-1 h-2 w-2 rounded-full ring-2 ${d.count > 0 ? "bg-white ring-white/40" : "bg-white/40 ring-transparent"}`} />
                          <div className="w-[3px] flex-1 rounded-full bg-white/25">
                            <div className="flex h-full flex-col justify-end">
                              <div className="w-full rounded-full bg-white transition-all duration-700" style={{ height: `${Math.max(4, (d.count / max14) * 100)}%` }} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="relative mt-2 flex justify-between px-1 font-mono text-[9px] uppercase tracking-wider text-white/70">
                      {last14.map((d, i) => (
                        <span key={i} className={`flex-1 text-center ${d.today ? "font-bold text-white" : ""}`}>{d.label}</span>
                      ))}
                    </div>
                    <p className="relative mt-2 text-center font-mono text-[10px] uppercase tracking-[.14em] text-white/75">
                      {L("গত ১৪ দিনের বিল্ড", "Builds — last 14 days")}
                    </p>
                  </div>
                </div>

                {/* Mint stat cards */}
                <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {statCards.map((s) => (
                    <div key={s.label} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-white/[.06] dark:bg-white/[.03]">
                      <div className="flex items-center gap-2">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ring-1 ring-inset ${s.chip}`}>
                          <s.icon size={14} />
                        </span>
                        <span className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{s.label}</span>
                        {s.delta !== undefined && (
                          <span className={`ml-auto flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${s.delta >= 0 ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300" : "bg-red-500/12 text-red-500"}`}>
                            {s.delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />} {Math.abs(s.delta)}%
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 font-display text-[26px] font-bold leading-none">{s.value}</p>
                      <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                        <div className={`h-full rounded-full ${s.bar} transition-all duration-700`} style={{ width: `${Math.min(100, Math.max(4, s.pct))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* Right rail */}
            <div className="flex flex-col gap-5">
              <Reveal delay={80}>
                <div className="card card-hover p-6">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{L("এই মাসের বিল্ড", "Your builds this month")}</p>
                  <p className="mt-2 font-display text-[40px] font-bold leading-none text-accent-600 dark:text-accent-300">{thisMonth}</p>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {L(`গত মাসে হয়েছিল ${lastMonth}টি বিল্ড। সব ফাইল ডাউনলোড সেন্টারে থাকে ৭ দিন।`, `Last month you made ${lastMonth}. Files stay in the Download Center for 7 days.`)}
                  </p>
                  <button className="mt-4 w-full rounded-full border border-accent-500/40 py-2.5 font-display text-sm font-semibold text-accent-600 transition hover:bg-accent-500/10 dark:text-accent-300" onClick={() => onNavigate("downloads")}>
                    {L("সব ডাউনলোড দেখুন", "See all downloads")}
                  </button>
                </div>
              </Reveal>
              <Reveal delay={140}>
                <div className="card card-hover flex-1 p-6">
                  <p className="font-display text-sm font-semibold">{L("সাম্প্রতিক অ্যাপ", "Recent apps")}</p>
                  <div className="mt-3.5 space-y-1">
                    {recentApps.length === 0 ? (
                      <p className="py-3 text-sm text-slate-400">{L("এখনো কোনো বিল্ড নেই।", "No builds yet.")}</p>
                    ) : recentApps.map((b) => {
                      const tint = b.status === "completed" ? "bg-emerald-500/12 text-emerald-500"
                        : b.status === "failed" || b.status === "unsupported" ? "bg-red-500/12 text-red-500"
                        : b.status === "cancelled" ? "bg-slate-500/12 text-slate-400"
                        : "bg-amber-500/12 text-amber-500";
                      return (
                        <button key={b.id} onClick={() => onNavigate("console", b.id)}
                          className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-white/[.04]">
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                            <Smartphone size={18} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-sm font-semibold">{b.app_name || L("Android অ্যাপ", "Android App")}</span>
                            <span className="block truncate text-xs capitalize text-slate-400">{b.status} · {formatDate(b.created_at)}</span>
                          </span>
                          <ChevronRight size={16} className="shrink-0 text-slate-300 dark:text-slate-600" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          {/* Success ring + quick actions */}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Reveal delay={0}>
              <div className="card card-hover flex h-full items-center gap-5 p-6">
                <div className="relative h-[104px] w-[104px] shrink-0">
                  <svg viewBox="0 0 104 104" className="h-full w-full -rotate-90">
                    <circle cx="52" cy="52" r="44" fill="none" strokeWidth="10" className="stroke-slate-200 dark:stroke-white/10" />
                    <circle cx="52" cy="52" r="44" fill="none" strokeWidth="10" strokeLinecap="round"
                      stroke="url(#rateGrad)"
                      strokeDasharray={`${2 * Math.PI * 44}`}
                      strokeDashoffset={`${2 * Math.PI * 44 * (1 - successRate / 100)}`}
                      className="transition-all duration-1000" />
                    <defs>
                      <linearGradient id="rateGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="55%" stopColor="#6366F1" />
                        <stop offset="100%" stopColor="#7C3AED" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[22px] font-bold leading-none">{successRate}%</span>
                    <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{L("সাফল্য", "Success")}</span>
                  </span>
                </div>
                <div>
                  <p className="font-display text-sm font-semibold">{L("বিল্ড সাফল্যের হার", "Build success rate")}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    {L(`শেষ হওয়া ${finishedCount}টি বিল্ডের মধ্যে ${successful}টি সফল হয়েছে।`, `${successful} of ${finishedCount} finished builds succeeded.`)}
                  </p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="card card-hover h-full p-6">
                <p className="font-display text-sm font-semibold">{L("দ্রুত কাজ", "Quick actions")}</p>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { icon: Hammer, label: L("নতুন বিল্ড", "New build"), page: "builder" as Page },
                    { icon: Download, label: L("ডাউনলোড", "Downloads"), page: "downloads" as Page },
                    { icon: GalleryHorizontalEnd, label: L("গ্যালারি", "Gallery"), page: "gallery" as Page },
                    { icon: Wrench, label: L("টুলস", "Tools"), page: "tools" as Page },
                  ].map((a) => (
                    <button key={a.page} onClick={() => onNavigate(a.page)}
                      className="flex flex-col items-start gap-2.5 rounded-2xl border border-slate-200/80 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-accent-500/40 hover:bg-accent-500/[.06] dark:border-white/[.08] dark:hover:bg-white/[.04]">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 via-accent-500/15 to-violet-600/15 text-accent-500 ring-1 ring-inset ring-accent-500/20">
                        <a.icon size={17} />
                      </span>
                      <span className="text-[13px] font-semibold">{a.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">{L("সাম্প্রতিক প্রজেক্ট", "Recent projects")}</h2>
          {filteredProjects.length === 0 ? (
            <div className="mt-4"><EmptyState title={L("এখনো কোনো প্রজেক্ট নেই", "No projects yet")} hint={L("আপনার আপলোড করা প্রজেক্ট এখানে তালিকাভুক্ত হবে।", "Your uploaded projects will be listed here.")} /></div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.slice(0, 6).map((p) => (
                <div key={p.id} className="card card-hover p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 to-violet-600/15 text-accent-500 ring-1 ring-inset ring-accent-500/20"><FolderGit2 size={20} /></div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold">{p.project_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.detected_framework ?? L("শনাক্ত করা হচ্ছে...", "Detecting...")}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">{L("আপলোড", "Uploaded")} {formatDate(p.created_at)} · {L("অবস্থা", "status")}: {p.status}</p>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">{L("সাম্প্রতিক বিল্ড", "Recent builds")}</h2>
          {filteredBuilds.length === 0 ? (
            <div className="mt-4"><EmptyState title={L("এখনো কোনো বিল্ড নেই", "No builds yet")} hint={L("প্রথম Android অ্যাপ বানাতে ZIP আপলোড করে APK বানান চাপুন।", "Press Upload ZIP & Build APK to create your first Android app.")} /></div>
          ) : (
            <div className="card mt-4 divide-y divide-slate-100 overflow-hidden dark:divide-white/[.06]">
              {filteredBuilds.slice(0, 8).map((b) => (
                <button key={b.id} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/[.04]"
                  onClick={() => onNavigate("console", b.id)}>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{b.package_name} · {formatDate(b.created_at)}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </button>
              ))}
            </div>
          )}

          {/* My Settings — only the signed-in user's own account controls */}
          {user && (
            <>
              <h2 className="mt-10 flex items-center gap-2 font-display text-xl font-bold tracking-tight">
                <Settings2 size={20} className="text-accent-500" /> {L("আমার সেটিংস", "My Settings")}
              </h2>
              <div className="card mt-4 p-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="display-name">{L("প্রদর্শনের নাম", "Display name")}</label>
                    <div className="flex gap-2">
                      <input id="display-name" className="input" value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)} placeholder={L("আপনার নাম", "Your name")} />
                      <button className="btn-primary shrink-0 !px-4 !py-2.5 text-xs" disabled={savingName} onClick={() => void saveName()}>
                        {savingName ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {L("সংরক্ষণ", "Save")}
                      </button>
                    </div>
                    {nameMsg && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{nameMsg}</p>}
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                      {L("ইমেইল", "Email")}: <strong className="text-slate-700 dark:text-slate-200">{user.email}</strong>
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {L("অ্যাকাউন্টের ধরন", "Account type")}:{" "}
                      <span className="badge bg-accent-500/15 text-accent-600 dark:text-accent-300">{profile?.role === "admin" ? L("অ্যাডমিন", "admin") : L("ব্যবহারকারী", "user")}</span>
                    </p>
                  </div>
                  <div className="subpanel p-4">
                    <p className="flex items-center gap-2 font-display text-sm font-semibold">
                      <Gauge size={16} className="text-accent-500" /> {L("আপনার বিল্ডের সীমা", "Your build allowance")}
                    </p>
                    {limits ? (
                      <div className="mt-3 space-y-2 text-sm">
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("দৈনিক বিল্ড সীমা", "Daily build limit")}</span><strong>{limits.daily_build_limit != null ? L(`দিনে ${limits.daily_build_limit}টি বিল্ড`, `${limits.daily_build_limit} builds / day`) : L("সীমাহীন", "Unlimited")}</strong></p>
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("আজ ব্যবহার হয়েছে", "Used today")}</span><strong>{limits.builds_used_today ?? 0}</strong></p>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500 transition-all duration-700"
                            style={{ width: `${limits.daily_build_limit ? Math.min(100, ((limits.builds_used_today ?? 0) / limits.daily_build_limit) * 100) : 0}%` }} />
                        </div>
                        <p className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400">{L("APK তৈরি", "APK building")}</span>
                          {limits.builds_enabled
                            ? <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 size={13} /> {L("চালু আছে", "Enabled")}</span>
                            : <span className="badge bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"><Ban size={13} /> {L("অ্যাডমিন বন্ধ রেখেছেন", "Stopped by admin")}</span>}
                        </p>
                        {!limits.builds_enabled && (
                          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {L("আপনার APK তৈরির সুবিধা অ্যাডমিন বন্ধ রেখেছেন। চালু করতে অ্যাডমিনের সাথে যোগাযোগ করুন।", "Your APK building is stopped by the admin. Contact the admin to turn it back on.")}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-400">{L("ব্যাকএন্ড যুক্ত হলেই আপনার সীমা এখানে দেখা যাবে।", "Your limits will appear here once the backend is connected.")}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Appearance — theme, language, design theme, background */}
              <div className="mt-5">
                <AppearancePanel {...appearance} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
