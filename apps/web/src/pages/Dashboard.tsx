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
      setNameMsg("সংরক্ষিত হয়েছে। পেজ রিলোড হলেই নতুন নাম দেখা যাবে।");
    } catch (e) {
      setNameMsg(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally { setSavingName(false); }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        title={<>স্বাগতম{profile?.display_name ? `, ${profile.display_name}` : user?.email ? `, ${user.email}` : isGuest ? ", অতিথি" : ""}</>}
        sub="আপনার বিল্ড, প্রজেক্ট আর সাম্প্রতিক কার্যকলাপ এক নজরে।"
      >
        <button className="btn-primary !py-2.5" onClick={() => onNavigate("builder")}>
          <Hammer size={16} /> নতুন বিল্ড
        </button>
      </PageHeader>
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> আপনার ড্যাশবোর্ড লোড হচ্ছে...</div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="মোট বিল্ড" value={builds.length} icon={Hammer} sub="আপনার সব বিল্ড জব" />
            <StatCard label="সফল বিল্ড" value={successful} icon={CheckCircle2} accent="from-emerald-500 to-teal-600" sub="আসল, যাচাই করা APK ফাইল" />
            <StatCard label="ব্যর্থ বিল্ড" value={failed} icon={XCircle} accent="from-red-500 to-rose-600" sub="এররের বিবরণ কনসোলে দেখুন" />
            <StatCard label="চলমান" value={running} icon={Rocket} accent="from-amber-500 to-orange-600" sub="লাইনে আছে বা এখন বিল্ড হচ্ছে" />
          </div>

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">সাম্প্রতিক প্রজেক্ট</h2>
          {projects.length === 0 ? (
            <div className="mt-4"><EmptyState title="এখনো কোনো প্রজেক্ট নেই" hint="আপনার আপলোড করা প্রজেক্ট এখানে তালিকাভুক্ত হবে।" /></div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.slice(0, 6).map((p) => (
                <div key={p.id} className="card card-hover p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 to-violet-600/15 text-accent-500 ring-1 ring-inset ring-accent-500/20"><FolderGit2 size={20} /></div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold">{p.project_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.detected_framework ?? "শনাক্ত করা হচ্ছে..."}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">আপলোড: {formatDate(p.created_at)} · অবস্থা: {p.status}</p>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-10 font-display text-xl font-bold tracking-tight">সাম্প্রতিক বিল্ড</h2>
          {builds.length === 0 ? (
            <div className="mt-4"><EmptyState title="এখনো কোনো বিল্ড নেই" hint="প্রথম Android অ্যাপ বানাতে ZIP আপলোড করে APK বানান চাপুন।" /></div>
          ) : (
            <div className="card mt-4 divide-y divide-slate-100 overflow-hidden dark:divide-white/[.06]">
              {builds.slice(0, 8).map((b) => (
                <button key={b.id} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/[.04]"
                  onClick={() => onNavigate("console", b.id)}>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold">{b.app_name || "Android অ্যাপ"}</p>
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
                <Settings2 size={20} className="text-accent-500" /> আমার সেটিংস
              </h2>
              <div className="card mt-4 p-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="display-name">প্রদর্শনের নাম</label>
                    <div className="flex gap-2">
                      <input id="display-name" className="input" value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)} placeholder="আপনার নাম" />
                      <button className="btn-primary shrink-0 !px-4 !py-2.5 text-xs" disabled={savingName} onClick={() => void saveName()}>
                        {savingName ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} সংরক্ষণ
                      </button>
                    </div>
                    {nameMsg && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{nameMsg}</p>}
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                      ইমেইল: <strong className="text-slate-700 dark:text-slate-200">{user.email}</strong>
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      অ্যাকাউন্টের ধরন:{" "}
                      <span className="badge bg-accent-500/15 text-accent-600 dark:text-accent-300">{profile?.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}</span>
                    </p>
                  </div>
                  <div className="subpanel p-4">
                    <p className="flex items-center gap-2 font-display text-sm font-semibold">
                      <Gauge size={16} className="text-accent-500" /> আপনার বিল্ডের সীমা
                    </p>
                    {limits ? (
                      <div className="mt-3 space-y-2 text-sm">
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">দৈনিক বিল্ড সীমা</span><strong>দিনে {limits.daily_build_limit}টি বিল্ড</strong></p>
                        <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">আজ ব্যবহার হয়েছে</span><strong>{limits.builds_used_today}</strong></p>
                        <p className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400">APK তৈরি</span>
                          {limits.builds_enabled
                            ? <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 size={13} /> চালু আছে</span>
                            : <span className="badge bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"><Ban size={13} /> অ্যাডমিন বন্ধ রেখেছেন</span>}
                        </p>
                        {!limits.builds_enabled && (
                          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            আপনার APK তৈরির সুবিধা অ্যাডমিন বন্ধ রেখেছেন। চালু করতে অ্যাডমিনের সাথে যোগাযোগ করুন।
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-400">ব্যাকএন্ড যুক্ত হলেই আপনার সীমা এখানে দেখা যাবে।</p>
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
