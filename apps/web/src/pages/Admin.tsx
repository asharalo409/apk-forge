import { useEffect, useMemo, useState } from "react";
import {
  Ban, BarChart3, CheckCheck, CheckCircle2, Cpu, Database, Download, Flag, Globe2, HardDrive,
  ImagePlus, LifeBuoy, Loader2, Mail, Reply, Save, ShieldAlert, ShieldCheck, Trash2, Users, X,
} from "lucide-react";
import ChatImage from "../components/ChatImage";
import { useAuth } from "../lib/auth";
import {
  addSupportReply, deleteSupportMessage, deleteSupportReply, fetchAllBuilds, fetchAllProfiles, fetchAllUsageLimits, fetchBuildReports,
  fetchDownloadEvents, fetchSupportMessages, fetchSupportReplies, fetchSystemSettings, fetchWorkers, setBuildPublic, setReportStatus,
  getSupportImageUrl, markSupportRead, setSupportStatus, updateProfile, updateSystemSetting, updateUsageLimits,
} from "../lib/data";
import Ticks from "../components/Ticks";
import {
  formatBytes, formatDate, type Build, type BuildWorker, type DownloadEvent,
  type BuildReport, type Profile, type SupportMessage, type SupportReply, type UsageLimits,
} from "../lib/types";
import { EmptyState, SetupBanner, StatCard, StatusBadge, Toggle } from "../components/ui";
import { L } from "../lib/lang";

function editableSettings(): { key: string; label: string }[] {
  return [
    { key: "max_zip_size_mb", label: L("সর্বোচ্চ ZIP আকার (MB)", "Max ZIP size (MB)") },
    { key: "guest_daily_builds", label: L("অতিথির দৈনিক বিল্ড", "Guest daily builds") },
    { key: "user_daily_builds", label: L("ব্যবহারকারীর দৈনিক বিল্ড (ডিফল্ট)", "User daily builds (default)") },
    { key: "apk_expiry_days", label: L("APK-র মেয়াদ (দিন)", "APK expiry (days)") },
    { key: "admin_email", label: L("অ্যাডমিন ইমেইল (সাইন আপে স্বয়ংক্রিয় অ্যাডমিন)", "Admin email (auto-admin on signup)") },
  ];
}

function SectionTitle({ icon: Icon, title, badge }: { icon: typeof Users; title: string; badge?: string }) {
  return (
    <h2 className="flex items-center gap-2.5 font-display text-[15px] font-semibold">
      <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-accent-500/10 text-accent-500"><Icon size={16} /></span>
      {title}
      {badge && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{badge}</span>}
    </h2>
  );
}

/**
 * Admin dashboard — Mint-style clean cards. All numbers come from the real
 * Supabase tables: platform totals, a 14-day build chart, a status donut,
 * per-user usage (builds, success/failure, downloads, storage) with the
 * access controls, the help inbox, workers and global settings. RLS means
 * only accounts whose profile role is "admin" receive other users' rows.
 */
export default function Admin() {
  const { profile } = useAuth();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [limits, setLimits] = useState<UsageLimits[]>([]);
  const [workers, setWorkers] = useState<BuildWorker[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [support, setSupport] = useState<SupportMessage[]>([]);
  const [reports, setReports] = useState<BuildReport[]>([]);
  const [supportImgs, setSupportImgs] = useState<Record<string, string>>({});
  const [downloads, setDownloads] = useState<DownloadEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUser, setBusyUser] = useState("");
  const [limitDrafts, setLimitDrafts] = useState<Record<string, string>>({});
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");
  const [rowMsg, setRowMsg] = useState("");

  function reload() {
    return Promise.all([fetchAllBuilds(), fetchAllProfiles(), fetchAllUsageLimits(), fetchWorkers(), fetchSystemSettings(), fetchSupportMessages(), fetchDownloadEvents(), fetchBuildReports()])
      .then(([b, p, l, w, s, sup, dl, rep]) => {
        setBuilds(b); setProfiles(p); setLimits(l); setWorkers(w); setSettings(s); setSupport(sup); setDownloads(dl); setReports(rep);
        void fetchSupportReplies(sup.map((m) => m.id)).then(setThreads);
        void markSupportRead(sup.map((m) => m.id), "admin");
        setSettingsDraft((prev) => ({ ...s, ...prev }));
        for (const m of sup) {
          if (m.image_path) {
            void getSupportImageUrl(m.image_path).then((url) => {
              if (url) setSupportImgs((prev) => ({ ...prev, [m.id]: url }));
            });
          }
        }
      })
      .catch(() => {});
  }

  useEffect(() => { void reload().finally(() => setLoading(false)); }, []);

  const isAdmin = profile?.role === "admin";
  const successful = builds.filter((b) => b.status === "completed").length;
  const failed = builds.filter((b) => b.status === "failed" || b.status === "unsupported").length;
  const queued = builds.filter((b) => b.status === "queued").length;
  const active = builds.filter((b) => !["queued", "completed", "failed", "cancelled", "unsupported"].includes(b.status)).length;
  const storageBytes = builds.reduce((sum, b) => sum + (b.apk_size ?? 0) + (b.aab_size ?? 0), 0);
  const buildsGloballyOn = (settingsDraft["builds_enabled_globally"] ?? settings["builds_enabled_globally"] ?? "true") !== "false";
  const openSupport = support.filter((m) => m.status === "open").length;

  const limitsByUser = useMemo(() => {
    const map = new Map<string, UsageLimits>();
    for (const l of limits) map.set(l.user_id, l);
    return map;
  }, [limits]);

  const statsByUser = useMemo(() => {
    const map = new Map<string, { total: number; ok: number; fail: number; bytes: number; downloads: number }>();
    const get = (id: string) => {
      let s = map.get(id);
      if (!s) { s = { total: 0, ok: 0, fail: 0, bytes: 0, downloads: 0 }; map.set(id, s); }
      return s;
    };
    for (const b of builds) {
      const s = get(b.user_id);
      s.total += 1;
      if (b.status === "completed") s.ok += 1;
      if (b.status === "failed" || b.status === "unsupported") s.fail += 1;
      s.bytes += (b.apk_size ?? 0) + (b.aab_size ?? 0);
    }
    for (const d of downloads) get(d.user_id).downloads += 1;
    return map;
  }, [builds, downloads]);

  const last14 = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toDateString();
      days.push({ label: `${d.getDate()}`, count: builds.filter((b) => new Date(b.created_at).toDateString() === key).length });
    }
    return days;
  }, [builds]);
  const maxDay = Math.max(1, ...last14.map((d) => d.count));

  const donut = useMemo(() => {
    const total = Math.max(1, builds.length);
    const ok = (successful / total) * 100;
    const bad = (failed / total) * 100;
    return { ok, bad, rest: 100 - ok - bad };
  }, [builds.length, successful, failed]);

  async function toggleUserBuilds(u: Profile, next: boolean) {
    setBusyUser(u.id); setRowMsg("");
    try {
      await updateUsageLimits(u.id, { builds_enabled: next });
      setLimits((prev) => prev.map((l) => (l.user_id === u.id ? { ...l, builds_enabled: next } : l)));
      setRowMsg(`${u.email}: ${L(`APK তৈরি ${next ? "চালু করা হয়েছে" : "বন্ধ করা হয়েছে"}।`, `APK building ${next ? "enabled" : "stopped"}.`)}`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : L("আপডেট ব্যর্থ হয়েছে।", "Update failed."));
    } finally { setBusyUser(""); }
  }

  async function saveUserLimit(u: Profile) {
    const raw = limitDrafts[u.id];
    const value = Number(raw);
    if (!raw || !Number.isFinite(value) || value < 0) { setRowMsg(L("সঠিক দৈনিক সীমা দিন (০ বা তার বেশি)।", "Enter a valid daily limit (0 or more).")); return; }
    setBusyUser(u.id); setRowMsg("");
    try {
      await updateUsageLimits(u.id, { daily_build_limit: Math.floor(value) });
      setLimits((prev) => prev.map((l) => (l.user_id === u.id ? { ...l, daily_build_limit: Math.floor(value) } : l)));
      setRowMsg(`${u.email}: ${L(`দৈনিক বিল্ড সীমা ${Math.floor(value)} করা হয়েছে।`, `daily build limit set to ${Math.floor(value)}.`)}`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : L("আপডেট ব্যর্থ হয়েছে।", "Update failed."));
    } finally { setBusyUser(""); }
  }

  async function changeRole(u: Profile) {
    const next = u.role === "admin" ? "user" : "admin";
    const ok = window.confirm(
      next === "admin"
        ? L(`${u.email}-কে অ্যাডমিন বানাবেন? অ্যাডমিনরা সব ব্যবহারকারীকে দেখতে পারেন আর যেকারো বিল্ড বন্ধ করতে পারেন।`, `Make ${u.email} an ADMIN? Admins can see all users and stop anyone's builds.`)
        : L(`${u.email}-এর অ্যাডমিন অধিকার সরিয়ে দেবেন?`, `Remove admin rights from ${u.email}?`),
    );
    if (!ok) return;
    setBusyUser(u.id); setRowMsg("");
    try {
      await updateProfile(u.id, { role: next });
      setProfiles((prev) => prev.map((p) => (p.id === u.id ? { ...p, role: next } : p)));
      setRowMsg(`${u.email} ${L(`এখন ${next === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}।`, `is now ${next}.`)}`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : L("ভূমিকা বদল ব্যর্থ হয়েছে।", "Role change failed."));
    } finally { setBusyUser(""); }
  }

  async function toggleGlobalBuilds(next: boolean) {
    setSavingSettings(true); setSettingsMsg("");
    try {
      await updateSystemSetting("builds_enabled_globally", next ? "true" : "false");
      setSettings((s) => ({ ...s, builds_enabled_globally: next ? "true" : "false" }));
      setSettingsDraft((s) => ({ ...s, builds_enabled_globally: next ? "true" : "false" }));
      setSettingsMsg(next ? L("সবার জন্য বিল্ড চালু করা হয়েছে।", "Builds are ON for everyone.") : L("সবার জন্য বিল্ড বন্ধ করা হয়েছে।", "Builds are STOPPED for everyone."));
    } catch (e) {
      setSettingsMsg(e instanceof Error ? e.message : L("সংরক্ষণ করা যায়নি।", "Could not save."));
    } finally { setSavingSettings(false); }
  }

  async function saveSettings() {
    setSavingSettings(true); setSettingsMsg("");
    try {
      for (const { key } of editableSettings()) {
        const value = (settingsDraft[key] ?? "").trim();
        if (value !== (settings[key] ?? "")) await updateSystemSetting(key, value);
      }
      setSettings((s) => ({ ...s, ...settingsDraft }));
      setSettingsMsg(L("সেটিংস সংরক্ষিত হয়েছে।", "Settings saved."));
    } catch (e) {
      setSettingsMsg(e instanceof Error ? e.message : L("সেটিংস সংরক্ষণ করা যায়নি।", "Could not save settings."));
    } finally { setSavingSettings(false); }
  }

  async function toggleSupport(m: SupportMessage) {
    const next = m.status === "open" ? "resolved" : "open";
    await setSupportStatus(m.id, next);
    setSupport((prev) => prev.map((x) => (x.id === m.id ? { ...x, status: next } : x)));
  }

  async function removeSupport(m: SupportMessage) {
    await deleteSupportMessage(m.id, m.image_path);
    setSupport((prev) => prev.filter((x) => x.id !== m.id));
  }

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusy, setReplyBusy] = useState("");
  const [threads, setThreads] = useState<Record<string, SupportReply[]>>({});
  const [chatImgs, setChatImgs] = useState<Record<string, { file: File; preview: string }>>({});

  function pickChatImage(m: SupportMessage, f: File | null) {
    if (!f) { setChatImgs((prev) => { const n = { ...prev }; delete n[m.id]; return n; }); return; }
    if (!f.type.startsWith("image/") || f.size > 5 * 1024 * 1024) return;
    setChatImgs((prev) => ({ ...prev, [m.id]: { file: f, preview: URL.createObjectURL(f) } }));
  }

  async function sendReply(m: SupportMessage) {
    const text = (replyDrafts[m.id] ?? "").trim();
    const img = chatImgs[m.id]?.file ?? null;
    if ((text.length < 2 && !img) || replyBusy || !profile?.id) return;
    setReplyBusy(m.id);
    const r = await addSupportReply({ messageId: m.id, senderId: profile.id, isAdmin: true, body: text, image: img });
    setReplyBusy("");
    if (r) {
      setThreads((prev) => ({ ...prev, [m.id]: [...(prev[m.id] ?? []), r] }));
      setReplyDrafts((prev) => ({ ...prev, [m.id]: "" }));
      pickChatImage(m, null);
    }
  }

  async function removeReply(m: SupportMessage, r: SupportReply) {
    if (await deleteSupportReply(r.id)) {
      setThreads((prev) => ({ ...prev, [m.id]: (prev[m.id] ?? []).filter((x) => x.id !== r.id) }));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="card p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">{L("নিয়ন্ত্রণ কক্ষ", "Control room")}</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-accent-600 dark:text-accent-300">{L("অ্যাডমিন ড্যাশবোর্ড", "Admin Dashboard")}</h1>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{L("কে কতটা ব্যবহার করেছে, কার কতটা বিল্ড হয়েছে-হয়নি, কে কতটা ডাউনলোড করেছে — সব হিসাব এক জায়গায়।", "Who used how much, whose builds succeeded or failed, who downloaded how much — every number in one place.")}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-accent-500/10 px-2.5 py-1 text-accent-600 dark:text-accent-300">{L("ব্যবহারকারী", "Users")}: {profiles.length}</span>
            <span className="rounded-full bg-accent-500/10 px-2.5 py-1 text-accent-600 dark:text-accent-300">{L("মোট বিল্ড", "Builds")}: {builds.length}</span>
            <span className="rounded-full bg-accent-500/10 px-2.5 py-1 text-accent-600 dark:text-accent-300">{L("ডাউনলোড", "Downloads")}: {downloads.length}</span>
            <span className={`rounded-full px-2.5 py-1 ${buildsGloballyOn ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300" : "bg-red-500/12 text-red-600 dark:text-red-300"}`}>{buildsGloballyOn ? L("বিল্ড চালু", "Builds ON") : L("বিল্ড বন্ধ", "Builds STOPPED")}</span>
          </div>
        </div>
      </div>
      <div className="mt-6"><SetupBanner /></div>

      {!isAdmin && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 shrink-0" size={18} />
          <p>{L("আপনি অ্যাডমিন হিসেবে সাইন ইন করেননি, তাই Row Level Security এই পেজকে আপনার নিজের ডেটায় সীমিত রেখেছে আর নিয়ন্ত্রণগুলো বন্ধ আছে। নিজেকে অ্যাডমিন করতে সাইন আপের আগে ", "You are not signed in as an admin, so Row Level Security limits this page to your own data and the controls are disabled. To make yourself admin, either set the ")}<code className="rounded bg-amber-100 px-1 dark:bg-white/10">admin_email</code>{L(" সেটিংটি সেট করুন (migration 0002), অথবা Supabase SQL editor-এ চালান:", " setting before signing up (migration 0002), or run in the Supabase SQL editor:")}{" "}
            <code className="rounded bg-amber-100 px-1 dark:bg-white/10">update public.profiles set role = &apos;admin&apos; where email = &apos;your-email&apos;;</code></p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> {L("অ্যাডমিন ডেটা লোড হচ্ছে...", "Loading admin data...")}</div>
      ) : (
        <>
          <div className="reveal-list grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={L("মোট ব্যবহারকারী", "Total users")} value={profiles.length} icon={Users} sub={isAdmin ? L("সব নিবন্ধিত অ্যাকাউন্ট", "All registered accounts") : L("আপনার অ্যাকাউন্টে দৃশ্যমান", "Visible to your account")} />
            <StatCard label={L("মোট বিল্ড", "Total builds")} value={builds.length} icon={HardDrive} sub={L(`${successful}টি সফল · ${failed}টি ব্যর্থ`, `${successful} successful · ${failed} failed`)} />
            <StatCard label={L("মোট ডাউনলোড", "Total downloads")} value={downloads.length} icon={Download} sub={L("হিসাব শুরু এই ফিচার চালুর পর থেকে", "Counted since this feature launched")} />
            <StatCard label={L("ব্যবহৃত স্টোরেজ", "Storage used")} value={formatBytes(storageBytes)} icon={Database} sub={L(`${queued + active}টি বিল্ড লাইনে/চলমান`, `${queued + active} builds queued/running`)} />
          </div>

          {/* Analytics: 14-day chart + status donut */}
          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <div className="card p-5 lg:col-span-3">
              <SectionTitle icon={BarChart3} title={L("গত ১৪ দিনের বিল্ড", "Builds — last 14 days")} />
              <div className="mt-5 flex h-32 items-end gap-1.5 sm:gap-2">
                {last14.map((d, i) => (
                  <div key={i} className="group flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-400">{d.count || ""}</span>
                    <div className="flex w-full items-end justify-center">
                      <div className="w-full max-w-[22px] rounded-t-full bg-accent-500 transition-colors duration-500 group-hover:bg-accent-400"
                        style={{ height: `${Math.max(6, (d.count / maxDay) * 84)}px` }} />
                    </div>
                    <span className="text-[10px] text-slate-400">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card flex items-center gap-5 p-5 lg:col-span-2">
              <div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: `conic-gradient(#10b981 0% ${donut.ok}%, #ef4444 ${donut.ok}% ${donut.ok + donut.bad}%, #cbd5e1 ${donut.ok + donut.bad}% 100%)` }}>
                <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-white dark:bg-navy-900">
                  <span className="font-display text-xl font-bold">{builds.length ? Math.round((successful / Math.max(1, builds.length)) * 100) : 0}%</span>
                  <span className="text-[10px] text-slate-400">{L("সফল", "success")}</span>
                </div>
              </div>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {L("সম্পূর্ণ", "Completed")} <strong>{successful}</strong></li>
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> {L("ব্যর্থ", "Failed")} <strong>{failed}</strong></li>
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> {L("অন্যান্য (লাইন/চলমান/বাতিল)", "Other (queued/running/cancelled)")} <strong>{builds.length - successful - failed}</strong></li>
              </ul>
            </div>
          </div>

          {/* Support inbox */}
          <div className="card mt-4 p-5 sm:p-6">
            <SectionTitle icon={Flag} title={L("গ্যালারি রিপোর্ট", "Gallery reports")} badge={reports.filter((r) => r.status === "open").length > 0 ? `${reports.filter((r) => r.status === "open").length}` : undefined} />
            {reports.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">{L("কোনো রিপোর্ট আসেনি। কেউ গ্যালারির বিল্ড রিপোর্ট করলে এখানে আসবে।", "No reports yet. When someone reports a gallery build, it appears here.")}</p>
            ) : (
              <div className="mt-3 space-y-2">
                {reports.map((r) => {
                  const b = builds.find((x) => x.id === r.build_id);
                  const reporter = profiles.find((p) => p.id === r.reporter_id);
                  const reasonLabel = { malware: L("ম্যালওয়্যার / ক্ষতিকর", "Malware / harmful"), inappropriate: L("অনুপযুক্ত কনটেন্ট", "Inappropriate content"), copied: L("অন্যের কাজ কপি করা", "Copied from someone else"), other: L("অন্য কিছু", "Something else") }[r.reason] ?? r.reason;
                  return (
                    <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-100/80 p-3 dark:bg-white/[.04]">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{b?.app_name ?? L("মুছে ফেলা বিল্ড", "Deleted build")} <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === "open" ? "bg-amber-500/15 text-amber-600 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"}`}>{r.status === "open" ? L("খোলা", "Open") : L("সমাধান হয়েছে", "Resolved")}</span></p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{reasonLabel} · {L("রিপোর্ট করেছেন", "Reported by")} {reporter?.display_name || reporter?.email || "?"} · {new Date(r.created_at).toLocaleDateString()}</p>
                      </div>
                      {r.status === "open" && (
                        <div className="flex gap-2">
                          <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { void setReportStatus(r.id, "resolved").then(() => void reload()); }}>{L("সমাধান হয়েছে", "Mark resolved")}</button>
                          <button type="button" className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => { void setBuildPublic(r.build_id, false).then(() => setReportStatus(r.id, "resolved")).then(() => void reload()); }}>{L("গ্যালারি থেকে সরান", "Take down")}</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <SectionTitle icon={LifeBuoy} title={L("সাহায্য ইনবক্স", "Help inbox")} badge={openSupport > 0 ? `${openSupport}` : undefined} />
            {support.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">{L("এখনো কোনো সাহায্যের বার্তা আসেনি। কেউ সাহায্য পেজ থেকে লিখলে এখানে, বেল আইকনে আর আপনার ইমেইলে আসবে।", "No help messages yet. When someone writes from the Help page it lands here, on your bell, and in your email.")}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {support.map((m) => (
                  <li key={m.id} className={`rounded-2xl border p-3.5 ${m.status === "open" ? "border-accent-300/60 bg-accent-500/[.04] dark:border-accent-500/30" : "border-slate-200/80 dark:border-white/[.06]"}`}>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <strong className="text-[13px] text-slate-800 dark:text-slate-100">{m.name || L("অতিথি", "Guest")}</strong>
                      <span className="text-slate-400">{formatDate(m.created_at)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${m.status === "open" ? "bg-amber-500/15 text-amber-600 dark:text-amber-300" : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"}`}>
                        {m.status === "open" ? L("খোলা আছে", "Open") : L("সমাধান হয়েছে", "Resolved")}
                      </span>
                      <span className="ml-auto flex items-center gap-1">
                        {m.user_id && profiles.find((p) => p.id === m.user_id)?.email && (
                          <a
                            className="btn-ghost !px-2.5 !py-1 text-[11px]"
                            href={`mailto:${profiles.find((p) => p.id === m.user_id)!.email}?subject=${encodeURIComponent(L("APK Forge সাহায্য — আপনার বার্তার উত্তর", "APK Forge help — reply to your message"))}&body=${encodeURIComponent(L("আসসালামু আলাইকুম, আপনার সাহায্যের বার্তার উত্তরে লিখছি…", "Hello, writing in reply to your help message…"))}`}
                          >
                            <Mail size={13} /> {L("ইমেইল করুন", "Email")}
                          </a>
                        )}
                        <button className="btn-ghost !px-2.5 !py-1 text-[11px]" onClick={() => void toggleSupport(m)}>
                          <CheckCheck size={13} /> {m.status === "open" ? L("সমাধান হয়েছে করুন", "Mark resolved") : L("আবার খুলুন", "Reopen")}
                        </button>
                        <button className="btn-ghost !px-2 !py-1 text-[11px] hover:!text-red-500" onClick={() => void removeSupport(m)} aria-label={L("মুছুন", "Delete")}>
                          <Trash2 size={13} />
                        </button>
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{m.message}</p>
                    {m.image_path && (
                      supportImgs[m.id]
                        ? <a href={supportImgs[m.id]} target="_blank" rel="noreferrer"><img src={supportImgs[m.id]} alt={L("স্ক্রিনশট", "Screenshot")} className="mt-2 max-h-40 rounded-xl border border-slate-200 object-contain dark:border-white/10" /></a>
                        : <p className="mt-2 text-[11px] text-slate-400">{L("স্ক্রিনশট লোড হচ্ছে…", "Loading screenshot…")}</p>
                    )}
                    {(threads[m.id] ?? []).length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        {(threads[m.id] ?? []).map((r) => (
                          <div key={r.id} className={`group flex items-start gap-1.5 ${r.is_admin ? "flex-row-reverse" : ""}`}>
                            <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${r.is_admin ? "rounded-br-md bg-accent-500/12 dark:bg-accent-500/15" : "rounded-bl-md bg-slate-500/[.07] dark:bg-white/[.06]"}`}>
                              <p className="text-[10px] font-bold text-slate-400">{r.is_admin ? L("আপনি (অ্যাডমিন)", "You (admin)") : (m.name || L("ব্যবহারকারী", "User"))} · {formatDate(r.created_at)}{r.is_admin && <Ticks seen={Boolean(m.user_last_read_at && m.user_last_read_at >= r.created_at)} />}</p>
                              {r.body && <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{r.body}</p>}
                              {r.image_path && <ChatImage path={r.image_path} />}
                            </div>
                            <button className="mt-1 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:!text-red-500 dark:text-slate-600" onClick={() => void removeReply(m, r)} aria-label={L("এই কথাটি মুছুন", "Delete this message")}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {m.user_id ? (
                      <div className="mt-2.5">
                        {chatImgs[m.id] && (
                          <div className="relative mb-2 w-fit">
                            <img src={chatImgs[m.id].preview} alt={L("ছবি", "Image")} className="max-h-28 rounded-xl border border-slate-200 object-contain dark:border-white/10" />
                            <button className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow" onClick={() => pickChatImage(m, null)} aria-label={L("ছবি সরান", "Remove image")}><X size={13} /></button>
                          </div>
                        )}
                        <div className="flex items-end gap-2">
                          <label className="btn-ghost shrink-0 cursor-pointer !px-2.5 !py-2 text-[11px]" aria-label={L("ছবি জুড়ুন", "Attach image")}>
                            <ImagePlus size={14} />
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => { pickChatImage(m, e.target.files?.[0] ?? null); e.target.value = ""; }} />
                          </label>
                          <textarea
                            className="input min-h-[38px] flex-1 !py-2 text-[13px]"
                            rows={1}
                            maxLength={2000}
                            value={replyDrafts[m.id] ?? ""}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                            placeholder={L("উত্তর লিখুন — চ্যাট চলতে থাকবে, তিনি সাহায্য পেজে দেখবেন…", "Write a reply — the chat continues, they see it on the Help page…")}
                          />
                          <button className="btn-primary shrink-0 !px-3.5 !py-2 text-[11px]" disabled={replyBusy === m.id || ((replyDrafts[m.id] ?? "").trim().length < 2 && !chatImgs[m.id])} onClick={() => void sendReply(m)}>
                            {replyBusy === m.id ? <Loader2 size={13} className="animate-spin" /> : <Reply size={13} />} {L("পাঠান", "Send")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-slate-400">{L("অতিথি হিসেবে পাঠানো — চ্যাট করা যাবে না (কোনো অ্যাকাউন্ট নেই)।", "Sent as a guest — chat is not possible (no account).")}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Users with per-user usage */}
          <div className="card mt-4 overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
              <SectionTitle icon={Users} title={L("ব্যবহারকারী — কে কতটা ব্যবহার করেছে", "Users — who used how much")} />
              {rowMsg && <p className="ml-auto text-right text-xs text-slate-500 dark:text-slate-400">{rowMsg}</p>}
            </div>
            {profiles.length === 0 ? (
              <div className="p-6"><EmptyState title={L("কোনো ব্যবহারকারী দেখা যাচ্ছে না", "No users visible")} hint={L("নিবন্ধিত ব্যবহারকারীরা অ্যাডমিনের জন্য এখানে আসবেন।", "Registered users will appear here for admins.")} /></div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="tbl min-w-[880px]">
                  <thead>
                    <tr>
                      <th>{L("ব্যবহারকারী", "User")}</th><th>{L("ভূমিকা", "Role")}</th><th>{L("যোগ দিয়েছেন", "Joined")}</th>
                      <th>{L("বিল্ড (সফল/ব্যর্থ)", "Builds (ok/fail)")}</th><th>{L("ডাউনলোড", "Downloads")}</th><th>{L("স্টোরেজ", "Storage")}</th>
                      <th>{L("দৈনিক সীমা", "Daily limit")}</th><th>{L("APK তৈরি", "APK building")}</th><th>{L("কাজ", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((p) => {
                      const lim = limitsByUser.get(p.id);
                      const enabled = lim?.builds_enabled !== false;
                      const st = statsByUser.get(p.id) ?? { total: 0, ok: 0, fail: 0, bytes: 0, downloads: 0 };
                      return (
                        <tr key={p.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white ${p.role === "admin" ? "bg-violet-500" : "bg-sky-500"}`}>
                                {(p.display_name || p.email).charAt(0).toUpperCase()}
                              </span>
                              <span>
                                <p className="font-semibold leading-tight">{p.display_name || p.email}</p>
                                <p className="text-xs text-slate-400">{p.email}</p>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${p.role === "admin" ? "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" : "bg-accent-500/12 text-accent-600 dark:text-accent-300"}`}>
                              {p.role === "admin" && <ShieldCheck size={12} />} {p.role === "admin" ? L("অ্যাডমিন", "admin") : L("ব্যবহারকারী", "user")}
                            </span>
                          </td>
                          <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">{formatDate(p.created_at)}</td>
                          <td><strong>{st.total}</strong> <span className="text-slate-400">(<span className="text-emerald-500">{st.ok}</span>/<span className="text-red-500">{st.fail}</span>)</span></td>
                          <td><strong>{st.downloads}</strong></td>
                          <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">{formatBytes(st.bytes)}</td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <input className="input !w-20 !px-2.5 !py-1.5 text-center" type="number" min={0}
                                disabled={!isAdmin || busyUser === p.id}
                                value={limitDrafts[p.id] ?? String(lim?.daily_build_limit ?? 5)}
                                onChange={(e) => setLimitDrafts((d) => ({ ...d, [p.id]: e.target.value }))} />
                              <button className="btn-ghost !px-2.5 !py-1.5 text-xs" disabled={!isAdmin || busyUser === p.id}
                                onClick={() => void saveUserLimit(p)}>{L("সেট", "Set")}</button>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Toggle label={L(`${p.email}-এর জন্য APK তৈরি`, `APK building for ${p.email}`)} checked={enabled}
                                disabled={!isAdmin || busyUser === p.id || !lim}
                                onChange={(next) => void toggleUserBuilds(p, next)} />
                              <span className={`text-xs font-semibold ${enabled ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                {enabled ? L("চালু", "On") : L("বন্ধ", "Stopped")}
                              </span>
                            </div>
                            {!lim && <p className="mt-1 text-[11px] text-slate-400">{L("এখনো সীমার সারি নেই", "no limits row yet")}</p>}
                          </td>
                          <td>
                            <button className="btn-ghost !px-3 !py-1.5 text-xs" disabled={!isAdmin || busyUser === p.id}
                              onClick={() => void changeRole(p)}>
                              {busyUser === p.id ? <Loader2 size={13} className="animate-spin" /> : null}
                              {p.role === "admin" ? L("পদাবনতি", "Demote") : L("অ্যাডমিন করুন", "Make admin")}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="px-5 pb-5 pt-3 text-xs leading-relaxed text-slate-400 sm:px-6">
              {L("ডাউনলোডের হিসাব এই ফিচার চালু হওয়ার পর থেকে গোনা হচ্ছে। ব্যবহারকারীকে বন্ধ করলে তাঁর নতুন বিল্ড পরিষ্কার বার্তাসহ ফিরিয়ে দেওয়া হয় — আগের APK আর ইতিহাস অক্ষত থাকে।", "Downloads are counted from when this feature launched. Stopping a user refuses their new builds with a clear message — existing APKs and history are untouched.")}
            </p>
          </div>

          {/* Global settings */}
          <div className="card mt-4 p-5 sm:p-6">
            <SectionTitle icon={Globe2} title={L("গ্লোবাল সেটিংস", "Global settings")} />
            <div className={`subpanel mt-4 flex flex-wrap items-center justify-between gap-3 p-4 ${buildsGloballyOn ? "bg-emerald-500/[.06]" : ""}`}>
              <div>
                <p className="font-display text-sm font-semibold">{L("সবার জন্য APK তৈরি", "APK building for everyone")}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {buildsGloballyOn
                    ? L("বিল্ড স্বাভাবিকভাবে চলছে।", "Builds are running normally.")
                    : L("আবার চালু না করা পর্যন্ত সব নতুন বিল্ড পরিষ্কার বার্তাসহ ফিরিয়ে দেওয়া হবে।", "All new builds are refused with a clear message until you turn this back on.")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge ${buildsGloballyOn ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"}`}>
                  {buildsGloballyOn ? <><CheckCircle2 size={13} /> {L("চালু", "ON")}</> : <><Ban size={13} /> {L("বন্ধ", "STOPPED")}</>}
                </span>
                <Toggle label={L("সবার জন্য বিল্ড চালু", "Builds enabled globally")} checked={buildsGloballyOn} disabled={!isAdmin || savingSettings}
                  onChange={(next) => void toggleGlobalBuilds(next)} />
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {editableSettings().map(({ key, label }) => (
                <div key={key}>
                  <label className="label" htmlFor={`set-${key}`}>{label}</label>
                  <input id={`set-${key}`} className="input"
                    type={key === "admin_email" ? "email" : "number"}
                    min={key === "admin_email" ? undefined : 0}
                    disabled={!isAdmin}
                    value={settingsDraft[key] ?? ""}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, [key]: e.target.value }))}
                    placeholder={key === "admin_email" ? "malik@example.com" : ""} />
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button className="btn-primary !px-4 !py-2.5 text-xs" disabled={!isAdmin || savingSettings} onClick={() => void saveSettings()}>
                {savingSettings ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {L("সেটিংস সংরক্ষণ", "Save settings")}
              </button>
              {settingsMsg && <p className="text-sm text-slate-500 dark:text-slate-400">{settingsMsg}</p>}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[.06]">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{L("সব সেটিংস (শুধু দেখার দৃশ্য)", "All settings (read-only view)")}</p>
              <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                {Object.keys(settings).length === 0 && <p className="text-slate-400">{L("কোনো সেটিংস পাওয়া যায়নি (migration চালান)।", "No settings found (run the migrations).")}</p>}
                {Object.entries(settings).map(([k, v]) => (
                  <p key={k} className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 dark:bg-white/[.03]">
                    <span className="text-slate-500 dark:text-slate-400">{k}</span><strong className="truncate">{v || "—"}</strong>
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Workers + latest builds */}
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="card p-5 sm:p-6">
              <SectionTitle icon={Cpu} title={L("বিল্ড ওয়ার্কার", "Build workers")} />
              {workers.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">{L("এখনো কোনো ওয়ার্কার রিপোর্ট করেনি। GitHub Actions রানার তার প্রথম heartbeat/বিল্ডের পর এখানে আসবে।", "No worker has reported yet. The GitHub Actions runner appears here after its first heartbeat/build.")}</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {workers.map((w) => (
                    <div key={w.id} className="subpanel flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <span className="flex items-center gap-2 font-semibold">
                        <span className={`h-2 w-2 rounded-full ${w.status === "offline" ? "bg-slate-400" : "bg-emerald-500"}`} />
                        {w.worker_name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{w.status === "online" ? L("অনলাইন", "online") : w.status === "busy" ? L("ব্যস্ত", "busy") : L("অফলাইন", "offline")} · {L(`${w.active_jobs}টি সক্রিয় জব`, `${w.active_jobs} active job(s)`)} · {L("শেষ দেখা", "last seen")} {formatDate(w.last_heartbeat)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5 sm:p-6">
              <SectionTitle icon={ShieldCheck} title={L("সর্বশেষ বিল্ড (অপব্যবহার পর্যবেক্ষণ)", "Latest builds (abuse watch)")} />
              <div className="reveal-list mt-3 max-h-72 space-y-2 overflow-y-auto">
                {builds.slice(0, 10).map((b) => (
                  <div key={b.id} className={`subpanel flex items-center justify-between gap-3 border-l-4 px-4 py-2.5 text-sm ${b.status === "completed" ? "border-l-emerald-500" : b.status === "failed" || b.status === "unsupported" ? "border-l-red-500" : b.status === "cancelled" ? "border-l-slate-400" : "border-l-indigo-500"}`}>
                    <span className="min-w-0 truncate">{b.app_name || L("অ্যাপ", "App")} · {formatDate(b.created_at)}</span>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
                {builds.length === 0 && <EmptyState title={L("এখনো কোনো বিল্ড নেই", "No builds yet")} />}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
