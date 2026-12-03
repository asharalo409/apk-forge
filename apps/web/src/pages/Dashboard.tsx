import { useEffect, useState } from "react";
import {
  Activity, Ban, CheckCircle2, Download, FolderGit2, GalleryHorizontalEnd, Gauge, Hammer, HardDrive, Loader2, Rocket, Save, Settings2, Smartphone, Wrench, XCircle,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { fetchMyBuilds, fetchMyProjects, fetchMyUsageLimits, updateProfile } from "../lib/data";
import { formatBytes, formatDate, type Build, type Page, type Project, type UsageLimits } from "../lib/types";
import { EmptyState, Reveal, SetupBanner, StatCard, StatusBadge } from "../components/ui";
import { BuildListSkeleton, StatSkeleton } from "../components/skeletons";
import { L } from "../lib/lang";

export default function Dashboard({ onNavigate }: { onNavigate: (p: Page, buildId?: string) => void }) {
  const { profile, user, isGuest } = useAuth();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [limits, setLimits] = useState<UsageLimits | null>(null);
  const [loading, setLoading] = useState(true);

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
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - i));
    const next = new Date(day); next.setDate(day.getDate() + 1);
    const count = builds.filter((b) => { const t = new Date(b.created_at).getTime(); return t >= day.getTime() && t < next.getTime(); }).length;
    return { label: day.toLocaleDateString(L("bn-BD", "en-GB"), { weekday: "short" }), count };
  });
  const maxDay = Math.max(1, ...last7Days.map((d) => d.count));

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-accent-600 to-violet-700 px-6 py-7 text-white shadow-glow-lg sm:px-8">
        <div className="mesh-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-32 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <span className="pointer-events-none absolute right-24 top-6 hidden animate-float rounded-2xl bg-white/15 p-3 backdrop-blur sm:block">
          <Smartphone size={22} />
        </span>
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight sm:text-3xl">
              {L("স্বাগতম", "Welcome")}{profile?.display_name ? `, ${profile.display_name}` : user?.email ? `, ${user.email}` : isGuest ? L(", অতিথি", ", Guest") : ""}
            </h1>
            <p className="mt-1.5 text-sm text-white/80">{L("আপনার বিল্ড, প্রজেক্ট আর সাম্প্রতিক কার্যকলাপ এক নজরে।", "Your builds, projects and recent activity at a glance.")}</p>
          </div>
          <button className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-display text-sm font-semibold text-accent-600 shadow-lift transition duration-300 hover:scale-[1.03] hover:bg-slate-50 active:scale-[.98]" onClick={() => onNavigate("builder")}>
            <Hammer size={16} /> {L("নতুন বিল্ড", "New build")}
          </button>
        </div>
      </div>
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <div className="mt-6"><StatSkeleton /><BuildListSkeleton rows={2} /></div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal delay={0}><StatCard label={L("মোট বিল্ড", "Total builds")} value={builds.length} icon={Hammer} sub={L("আপনার সব বিল্ড জব", "All your build jobs")} /></Reveal>
            <Reveal delay={80}><StatCard label={L("সফল বিল্ড", "Successful builds")} value={successful} icon={CheckCircle2} accent="from-emerald-500 to-teal-600" sub={L("আসল, যাচাই করা APK ফাইল", "Real, validated APK files")} /></Reveal>
            <Reveal delay={160}><StatCard label={L("ব্যর্থ বিল্ড", "Failed builds")} value={failed} icon={XCircle} accent="from-red-500 to-rose-600" sub={L("এররের বিবরণ কনসোলে দেখুন", "See the console for error details")} /></Reveal>
            <Reveal delay={240}><StatCard label={L("চলমান", "In progress")} value={running} icon={Rocket} accent="from-amber-500 to-orange-600" sub={L("লাইনে আছে বা এখন বিল্ড হচ্ছে", "Queued or building now")} /></Reveal>
          </div>

          {/* Insights: success ring, 7-day activity, storage */}
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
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
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <HardDrive size={13} className="text-accent-500" />
                    {L("মোট ফাইলের আকার", "Total file size")}: <strong className="text-slate-700 dark:text-slate-200">{formatBytes(storageBytes)}</strong>
                  </p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="card card-hover h-full p-6">
                <p className="flex items-center gap-2 font-display text-sm font-semibold">
                  <Activity size={16} className="text-accent-500" /> {L("গত ৭ দিনের বিল্ড", "Builds — last 7 days")}
                </p>
                <div className="mt-5 flex h-28 items-end gap-2.5">
                  {last7Days.map((d, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300">{d.count > 0 ? d.count : ""}</span>
                      <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-slate-500/[.06]">
                        <div
                          className="w-full rounded-lg bg-gradient-to-t from-blue-600 via-accent-500 to-violet-500 transition-all duration-700"
                          style={{ height: `${Math.max(6, (d.count / maxDay) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-400">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={180}>
              <div className="card card-hover h-full p-6">
                <p className="font-display text-sm font-semibold">{L("দ্রুত কাজ", "Quick actions")}</p>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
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
          {projects.length === 0 ? (
            <div className="mt-4"><EmptyState title={L("এখনো কোনো প্রজেক্ট নেই", "No projects yet")} hint={L("আপনার আপলোড করা প্রজেক্ট এখানে তালিকাভুক্ত হবে।", "Your uploaded projects will be listed here.")} /></div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.slice(0, 6).map((p) => (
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
          {builds.length === 0 ? (
            <div className="mt-4"><EmptyState title={L("এখনো কোনো বিল্ড নেই", "No builds yet")} hint={L("প্রথম Android অ্যাপ বানাতে ZIP আপলোড করে APK বানান চাপুন।", "Press Upload ZIP & Build APK to create your first Android app.")} /></div>
          ) : (
            <div className="card mt-4 divide-y divide-slate-100 overflow-hidden dark:divide-white/[.06]">
              {builds.slice(0, 8).map((b) => (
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
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("দৈনিক বিল্ড সীমা", "Daily build limit")}</span><strong>{L(`দিনে ${limits.daily_build_limit}টি বিল্ড`, `${limits.daily_build_limit} builds / day`)}</strong></p>
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("আজ ব্যবহার হয়েছে", "Used today")}</span><strong>{limits.builds_used_today}</strong></p>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-accent-500 to-violet-500 transition-all duration-700"
                            style={{ width: `${limits.daily_build_limit > 0 ? Math.min(100, (limits.builds_used_today / limits.daily_build_limit) * 100) : 0}%` }} />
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
            </>
          )}
        </>
      )}
    </div>
  );
}
