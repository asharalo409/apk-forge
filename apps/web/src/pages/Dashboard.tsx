import { useEffect, useState } from "react";
import {
  Ban, CheckCircle2, FolderGit2, Gauge, Hammer, Loader2, Rocket, Save, Settings2, XCircle,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { fetchMyBuilds, fetchMyProjects, fetchMyUsageLimits, updateProfile } from "../lib/data";
import { formatDate, type Build, type Page, type Project, type UsageLimits } from "../lib/types";
import { EmptyState, PageHeader, SetupBanner, StatCard, StatusBadge } from "../components/ui";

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

  async function saveName() {
    if (!user || !supabase) return;
    setSavingName(true); setNameMsg("");
    try {
      await updateProfile(user.id, { display_name: displayName.trim() || null });
      setNameMsg("Saved. Your new name appears after the page reloads.");
    } catch (e) {
      setNameMsg(e instanceof Error ? e.message : "Could not save.");
    } finally { setSavingName(false); }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        title={<>Welcome{profile?.display_name ? `, ${profile.display_name}` : user?.email ? `, ${user.email}` : isGuest ? ", Guest" : ""}</>}
        sub="Your builds, projects and recent activity at a glance."
      >
        <button className="btn-primary !py-2.5" onClick={() => onNavigate("builder")}>
          <Hammer size={16} /> New build
        </button>
      </PageHeader>
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> Loading your dashboard...</div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total builds" value={builds.length} icon={Hammer} sub="All your build jobs" />
            <StatCard label="Successful builds" value={successful} icon={CheckCircle2} accent="from-emerald-500 to-teal-600" sub="Real, validated APK files" />
            <StatCard label="Failed builds" value={failed} icon={XCircle} accent="from-red-500 to-rose-600" sub="See the console for error details" />
            <StatCard label="In progress" value={running} icon={Rocket} accent="from-amber-500 to-orange-600" sub="Queued or building now" />
          </div>

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">Recent projects</h2>
          {projects.length === 0 ? (
            <div className="mt-4"><EmptyState title="No projects yet" hint="Your uploaded projects will be listed here." /></div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.slice(0, 6).map((p) => (
                <div key={p.id} className="card card-hover p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 to-violet-600/15 text-accent-500 ring-1 ring-inset ring-accent-500/20"><FolderGit2 size={20} /></div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold">{p.project_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.detected_framework ?? "Detecting..."}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">Uploaded {formatDate(p.created_at)} · status: {p.status}</p>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">Recent builds</h2>
          {builds.length === 0 ? (
            <div className="mt-4"><EmptyState title="No builds yet" hint="Press Upload ZIP & Build APK to create your first Android app." /></div>
          ) : (
            <div className="card mt-4 divide-y divide-slate-100 overflow-hidden dark:divide-white/[.06]">
              {builds.slice(0, 8).map((b) => (
                <button key={b.id} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/[.04]"
                  onClick={() => onNavigate("console", b.id)}>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold">{b.app_name || "Android App"}</p>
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
                <Settings2 size={20} className="text-accent-500" /> My Settings
              </h2>
              <div className="card mt-4 p-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="display-name">Display name</label>
                    <div className="flex gap-2">
                      <input id="display-name" className="input" value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" />
                      <button className="btn-primary shrink-0 !px-4 !py-2.5 text-xs" disabled={savingName} onClick={() => void saveName()}>
                        {savingName ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
                      </button>
                    </div>
                    {nameMsg && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{nameMsg}</p>}
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                      Email: <strong className="text-slate-700 dark:text-slate-200">{user.email}</strong>
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Account type:{" "}
                      <span className="badge bg-accent-500/15 text-accent-600 dark:text-accent-300">{profile?.role ?? "user"}</span>
                    </p>
                  </div>
                  <div className="subpanel p-4">
                    <p className="flex items-center gap-2 font-display text-sm font-semibold">
                      <Gauge size={16} className="text-accent-500" /> Your build allowance
                    </p>
                    {limits ? (
                      <div className="mt-3 space-y-2 text-sm">
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Daily build limit</span><strong>{limits.daily_build_limit} builds / day</strong></p>
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Used today</span><strong>{limits.builds_used_today}</strong></p>
                        <p className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400">APK building</span>
                          {limits.builds_enabled
                            ? <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 size={13} /> Enabled</span>
                            : <span className="badge bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"><Ban size={13} /> Stopped by admin</span>}
                        </p>
                        {!limits.builds_enabled && (
                          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            আপনার APK তৈরির সুবিধা অ্যাডমিন বন্ধ রেখেছেন। চালু করতে অ্যাডমিনের সাথে যোগাযোগ করুন।
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-400">Your limits will appear here once the backend is connected.</p>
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
