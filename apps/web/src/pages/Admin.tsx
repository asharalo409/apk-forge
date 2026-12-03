import { useEffect, useMemo, useState } from "react";
import {
  Ban, CheckCircle2, Cpu, Database, Globe2, HardDrive, Loader2, Save,
  ShieldAlert, ShieldCheck, Users,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import {
  fetchAllBuilds, fetchAllProfiles, fetchAllUsageLimits, fetchSystemSettings,
  fetchWorkers, updateProfile, updateSystemSetting, updateUsageLimits,
} from "../lib/data";
import {
  formatBytes, formatDate, type Build, type BuildWorker, type Profile, type UsageLimits,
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

/**
 * Admin dashboard. All numbers come from the real Supabase tables. RLS means
 * only accounts whose profile role is "admin" receive other users' rows and
 * may change them; everyone else sees only their own data (and a note).
 */
export default function Admin() {
  const { profile } = useAuth();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [limits, setLimits] = useState<UsageLimits[]>([]);
  const [workers, setWorkers] = useState<BuildWorker[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyUser, setBusyUser] = useState("");
  const [limitDrafts, setLimitDrafts] = useState<Record<string, string>>({});
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");
  const [rowMsg, setRowMsg] = useState("");

  function reload() {
    return Promise.all([fetchAllBuilds(), fetchAllProfiles(), fetchAllUsageLimits(), fetchWorkers(), fetchSystemSettings()])
      .then(([b, p, l, w, s]) => {
        setBuilds(b); setProfiles(p); setLimits(l); setWorkers(w); setSettings(s);
        setSettingsDraft((prev) => ({ ...s, ...prev }));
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

  const limitsByUser = useMemo(() => {
    const map = new Map<string, UsageLimits>();
    for (const l of limits) map.set(l.user_id, l);
    return map;
  }, [limits]);

  const buildCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of builds) map.set(b.user_id, (map.get(b.user_id) ?? 0) + 1);
    return map;
  }, [builds]);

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mesh-bg relative overflow-hidden rounded-3xl bg-accent-600 px-6 py-7 text-white shadow-glow sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-emerald-300/20 blur-2xl" />
        <p className="relative text-[11px] font-semibold uppercase tracking-[.14em] text-white/70">{L("নিয়ন্ত্রণ কক্ষ", "Control room")}</p>
        <h1 className="relative mt-1 font-display text-3xl font-bold tracking-tight">{L("অ্যাডমিন ড্যাশবোর্ড", "Admin Dashboard")}</h1>
        <p className="relative mt-1.5 max-w-xl text-sm leading-relaxed text-white/80">{L("প্ল্যাটফর্মের মোট হিসাব, ব্যবহারকারী নিয়ন্ত্রণ, বিল্ডের লাইন, ওয়ার্কার, স্টোরেজ আর গ্লোবাল সেটিংস।", "Platform totals, user controls, build queue, workers, storage and global settings.")}</p>
        <div className="relative mt-5 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{L("ব্যবহারকারী", "Users")}: {profiles.length}</span>
          <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{L("মোট বিল্ড", "Builds")}: {builds.length}</span>
          <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{L("লাইনে আছে", "In queue")}: {queued + active}</span>
          <span className={`rounded-full px-3 py-1.5 backdrop-blur ${buildsGloballyOn ? "bg-emerald-400/25" : "bg-red-400/25"}`}>{buildsGloballyOn ? L("বিল্ড চালু", "Builds ON") : L("বিল্ড বন্ধ", "Builds STOPPED")}</span>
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
          <div className="reveal-list grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={L("মোট ব্যবহারকারী", "Total users")} value={profiles.length} icon={Users} accent="from-violet-500 to-purple-600" sub={isAdmin ? L("সব নিবন্ধিত অ্যাকাউন্ট", "All registered accounts") : L("আপনার অ্যাকাউন্টে দৃশ্যমান", "Visible to your account")} />
            <StatCard label={L("মোট বিল্ড", "Total builds")} value={builds.length} icon={HardDrive} accent="from-sky-500 to-blue-600" sub={L(`${successful}টি সফল · ${failed}টি ব্যর্থ`, `${successful} successful · ${failed} failed`)} />
            <StatCard label={L("বিল্ডের লাইন", "Build queue")} value={queued + active} icon={Cpu} accent="from-amber-500 to-orange-600" sub={L(`${queued}টি অপেক্ষমাণ · ${active}টি চলমান`, `${queued} queued · ${active} running`)} />
            <StatCard label={L("ব্যবহৃত APK স্টোরেজ", "APK storage used")} value={formatBytes(storageBytes)} icon={Database} accent="from-emerald-500 to-teal-600" sub={L("সংরক্ষিত APK আকারের যোগফল", "Sum of stored APK sizes")} />
          </div>

          {/* Global settings */}
          <div className="card mt-8 p-6">
            <h2 className="flex items-center gap-3 font-display text-base font-semibold">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600 text-white shadow-glow"><Globe2 size={17} /></span>
              {L("গ্লোবাল সেটিংস", "Global settings")}
            </h2>
            <div className={`subpanel mt-4 flex flex-wrap items-center justify-between gap-3 p-4 ${buildsGloballyOn ? "bg-gradient-to-r from-emerald-500/[.08] via-transparent to-accent-500/[.08]" : ""}`}>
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

          {/* Users */}
          <div className="card mt-8 overflow-hidden">
            <div className="flex items-center gap-3 px-6 pt-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-glow"><Users size={17} /></span>
              <h2 className="font-display text-base font-semibold">{L("ব্যবহারকারী ও বিল্ডের অনুমতি", "Users & build access")}</h2>
              {rowMsg && <p className="ml-auto text-right text-xs text-slate-500 dark:text-slate-400">{rowMsg}</p>}
            </div>
            {profiles.length === 0 ? (
              <div className="p-6"><EmptyState title={L("কোনো ব্যবহারকারী দেখা যাচ্ছে না", "No users visible")} hint={L("নিবন্ধিত ব্যবহারকারীরা অ্যাডমিনের জন্য এখানে আসবেন।", "Registered users will appear here for admins.")} /></div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="tbl min-w-[760px]">
                  <thead>
                    <tr>
                      <th>{L("ব্যবহারকারী", "User")}</th><th>{L("ভূমিকা", "Role")}</th><th>{L("যোগ দিয়েছেন", "Joined")}</th><th>{L("বিল্ড", "Builds")}</th>
                      <th>{L("দৈনিক সীমা", "Daily limit")}</th><th>{L("APK তৈরি", "APK building")}</th><th>{L("কাজ", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((p) => {
                      const lim = limitsByUser.get(p.id);
                      const enabled = lim?.builds_enabled !== false;
                      return (
                        <tr key={p.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display text-sm font-bold text-white shadow-glow ${p.role === "admin" ? "from-violet-500 to-purple-600" : "from-sky-500 to-blue-600"}`}>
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
                          <td><strong>{buildCountByUser.get(p.id) ?? 0}</strong></td>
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
            <p className="px-6 pb-5 pt-3 text-xs leading-relaxed text-slate-400">
              {L("ব্যবহারকারীকে বন্ধ করলে তাঁর নতুন বিল্ড পরিষ্কার বার্তাসহ ফিরিয়ে দেওয়া হয় — আগের APK আর ইতিহাস অক্ষত থাকে। বদল এখানেও কার্যকর হয়, আবার বিল্ড তৈরির সময় সার্ভারেও যাচাই হয়।", "Stopping a user refuses their new builds with a clear message — existing APKs and history are untouched. Changes are enforced both here and again on the server when a build is created.")}
            </p>
          </div>

          {/* Workers + latest builds */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="flex items-center gap-3 font-display text-base font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-glow"><Cpu size={17} /></span> {L("বিল্ড ওয়ার্কার", "Build workers")}</h2>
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

            <div className="card p-6">
              <h2 className="flex items-center gap-3 font-display text-base font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow"><ShieldCheck size={17} /></span> {L("সর্বশেষ বিল্ড (অপব্যবহার পর্যবেক্ষণ)", "Latest builds (abuse watch)")}</h2>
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
