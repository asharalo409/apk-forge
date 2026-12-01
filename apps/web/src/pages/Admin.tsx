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
import { EmptyState, PageHeader, SetupBanner, StatCard, StatusBadge, Toggle } from "../components/ui";

const EDITABLE_SETTINGS = [
  { key: "max_zip_size_mb", label: "সর্বোচ্চ ZIP আকার (MB)" },
  { key: "guest_daily_builds", label: "অতিথির দৈনিক বিল্ড" },
  { key: "user_daily_builds", label: "ব্যবহারকারীর দৈনিক বিল্ড (ডিফল্ট)" },
  { key: "apk_expiry_days", label: "APK-র মেয়াদ (দিন)" },
  { key: "admin_email", label: "অ্যাডমিন ইমেইল (সাইন আপে স্বয়ংক্রিয় অ্যাডমিন)" },
];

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
  const storageBytes = builds.reduce((sum, b) => sum + (b.apk_size ?? 0), 0);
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
      setRowMsg(`${u.email}: APK তৈরি ${next ? "চালু করা হয়েছে" : "বন্ধ করা হয়েছে"}।`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : "আপডেট ব্যর্থ হয়েছে।");
    } finally { setBusyUser(""); }
  }

  async function saveUserLimit(u: Profile) {
    const raw = limitDrafts[u.id];
    const value = Number(raw);
    if (!raw || !Number.isFinite(value) || value < 0) { setRowMsg("সঠিক দৈনিক সীমা দিন (০ বা তার বেশি)।"); return; }
    setBusyUser(u.id); setRowMsg("");
    try {
      await updateUsageLimits(u.id, { daily_build_limit: Math.floor(value) });
      setLimits((prev) => prev.map((l) => (l.user_id === u.id ? { ...l, daily_build_limit: Math.floor(value) } : l)));
      setRowMsg(`${u.email}: দৈনিক বিল্ড সীমা ${Math.floor(value)} করা হয়েছে।`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : "আপডেট ব্যর্থ হয়েছে।");
    } finally { setBusyUser(""); }
  }

  async function changeRole(u: Profile) {
    const next = u.role === "admin" ? "user" : "admin";
    const ok = window.confirm(
      next === "admin"
        ? `${u.email}-কে অ্যাডমিন বানাবেন? অ্যাডমিনরা সব ব্যবহারকারীকে দেখতে পারেন আর যেকারো বিল্ড বন্ধ করতে পারেন।`
        : `${u.email}-এর অ্যাডমিন অধিকার সরিয়ে দেবেন?`,
    );
    if (!ok) return;
    setBusyUser(u.id); setRowMsg("");
    try {
      await updateProfile(u.id, { role: next });
      setProfiles((prev) => prev.map((p) => (p.id === u.id ? { ...p, role: next } : p)));
      setRowMsg(`${u.email} এখন ${next === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}।`);
    } catch (e) {
      setRowMsg(e instanceof Error ? e.message : "ভূমিকা বদল ব্যর্থ হয়েছে।");
    } finally { setBusyUser(""); }
  }

  async function toggleGlobalBuilds(next: boolean) {
    setSavingSettings(true); setSettingsMsg("");
    try {
      await updateSystemSetting("builds_enabled_globally", next ? "true" : "false");
      setSettings((s) => ({ ...s, builds_enabled_globally: next ? "true" : "false" }));
      setSettingsDraft((s) => ({ ...s, builds_enabled_globally: next ? "true" : "false" }));
      setSettingsMsg(next ? "সবার জন্য বিল্ড চালু করা হয়েছে।" : "সবার জন্য বিল্ড বন্ধ করা হয়েছে।");
    } catch (e) {
      setSettingsMsg(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally { setSavingSettings(false); }
  }

  async function saveSettings() {
    setSavingSettings(true); setSettingsMsg("");
    try {
      for (const { key } of EDITABLE_SETTINGS) {
        const value = (settingsDraft[key] ?? "").trim();
        if (value !== (settings[key] ?? "")) await updateSystemSetting(key, value);
      }
      setSettings((s) => ({ ...s, ...settingsDraft }));
      setSettingsMsg("সেটিংস সংরক্ষিত হয়েছে।");
    } catch (e) {
      setSettingsMsg(e instanceof Error ? e.message : "সেটিংস সংরক্ষণ করা যায়নি।");
    } finally { setSavingSettings(false); }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="অ্যাডমিন ড্যাশবোর্ড" sub="প্ল্যাটফর্মের মোট হিসাব, ব্যবহারকারী নিয়ন্ত্রণ, বিল্ডের লাইন, ওয়ার্কার, স্টোরেজ আর গ্লোবাল সেটিংস।" />
      <div className="mt-6"><SetupBanner /></div>

      {!isAdmin && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 shrink-0" size={18} />
          <p>আপনি অ্যাডমিন হিসেবে সাইন ইন করেননি, তাই Row Level Security এই পেজকে আপনার নিজের ডেটায় সীমিত রেখেছে আর নিয়ন্ত্রণগুলো বন্ধ আছে।
            নিজেকে অ্যাডমিন করতে সাইন আপের আগে <code className="rounded bg-amber-100 px-1 dark:bg-white/10">admin_email</code> সেটিংটি সেট করুন (migration 0002),
            অথবা Supabase SQL editor-এ চালান:{" "}
            <code className="rounded bg-amber-100 px-1 dark:bg-white/10">update public.profiles set role = &apos;admin&apos; where email = &apos;your-email&apos;;</code></p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="animate-spin" /> অ্যাডমিন ডেটা লোড হচ্ছে...</div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="মোট ব্যবহারকারী" value={profiles.length} icon={Users} sub={isAdmin ? "সব নিবন্ধিত অ্যাকাউন্ট" : "আপনার অ্যাকাউন্টে দৃশ্যমান"} />
            <StatCard label="মোট বিল্ড" value={builds.length} icon={HardDrive} sub={`${successful}টি সফল · ${failed}টি ব্যর্থ`} />
            <StatCard label="বিল্ডের লাইন" value={queued + active} icon={Cpu} accent="from-amber-500 to-orange-600" sub={`${queued}টি অপেক্ষমাণ · ${active}টি চলমান`} />
            <StatCard label="ব্যবহৃত APK স্টোরেজ" value={formatBytes(storageBytes)} icon={Database} accent="from-emerald-500 to-teal-600" sub="সংরক্ষিত APK আকারের যোগফল" />
          </div>

          {/* Global settings */}
          <div className="card mt-8 p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold">
              <Globe2 size={18} className="text-accent-500" /> গ্লোবাল সেটিংস
            </h2>
            <div className="subpanel mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-display text-sm font-semibold">সবার জন্য APK তৈরি</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {buildsGloballyOn
                    ? "বিল্ড স্বাভাবিকভাবে চলছে।"
                    : "আবার চালু না করা পর্যন্ত সব নতুন বিল্ড পরিষ্কার বার্তাসহ ফিরিয়ে দেওয়া হবে।"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge ${buildsGloballyOn ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"}`}>
                  {buildsGloballyOn ? <><CheckCircle2 size={13} /> চালু</> : <><Ban size={13} /> বন্ধ</>}
                </span>
                <Toggle label="সবার জন্য বিল্ড চালু" checked={buildsGloballyOn} disabled={!isAdmin || savingSettings}
                  onChange={(next) => void toggleGlobalBuilds(next)} />
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {EDITABLE_SETTINGS.map(({ key, label }) => (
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
                {savingSettings ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} সেটিংস সংরক্ষণ
              </button>
              {settingsMsg && <p className="text-sm text-slate-500 dark:text-slate-400">{settingsMsg}</p>}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[.06]">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">সব সেটিংস (শুধু দেখার দৃশ্য)</p>
              <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                {Object.keys(settings).length === 0 && <p className="text-slate-400">কোনো সেটিংস পাওয়া যায়নি (migration চালান)।</p>}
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
            <div className="flex items-center gap-2 px-6 pt-6">
              <Users size={18} className="text-accent-500" />
              <h2 className="font-display text-base font-semibold">ব্যবহারকারী ও বিল্ডের অনুমতি</h2>
              {rowMsg && <p className="ml-auto text-right text-xs text-slate-500 dark:text-slate-400">{rowMsg}</p>}
            </div>
            {profiles.length === 0 ? (
              <div className="p-6"><EmptyState title="কোনো ব্যবহারকারী দেখা যাচ্ছে না" hint="নিবন্ধিত ব্যবহারকারীরা অ্যাডমিনের জন্য এখানে আসবেন।" /></div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="tbl min-w-[760px]">
                  <thead>
                    <tr>
                      <th>ব্যবহারকারী</th><th>ভূমিকা</th><th>যোগ দিয়েছেন</th><th>বিল্ড</th>
                      <th>দৈনিক সীমা</th><th>APK তৈরি</th><th>কাজ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((p) => {
                      const lim = limitsByUser.get(p.id);
                      const enabled = lim?.builds_enabled !== false;
                      return (
                        <tr key={p.id}>
                          <td>
                            <p className="font-semibold leading-tight">{p.display_name || p.email}</p>
                            <p className="text-xs text-slate-400">{p.email}</p>
                          </td>
                          <td>
                            <span className={`badge ${p.role === "admin" ? "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" : "bg-accent-500/12 text-accent-600 dark:text-accent-300"}`}>
                              {p.role === "admin" && <ShieldCheck size={12} />} {p.role === "admin" ? "অ্যাডমিন" : "ব্যবহারকারী"}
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
                                onClick={() => void saveUserLimit(p)}>সেট</button>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Toggle label={`${p.email}-এর জন্য APK তৈরি`} checked={enabled}
                                disabled={!isAdmin || busyUser === p.id || !lim}
                                onChange={(next) => void toggleUserBuilds(p, next)} />
                              <span className={`text-xs font-semibold ${enabled ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                {enabled ? "চালু" : "বন্ধ"}
                              </span>
                            </div>
                            {!lim && <p className="mt-1 text-[11px] text-slate-400">এখনো সীমার সারি নেই</p>}
                          </td>
                          <td>
                            <button className="btn-ghost !px-3 !py-1.5 text-xs" disabled={!isAdmin || busyUser === p.id}
                              onClick={() => void changeRole(p)}>
                              {busyUser === p.id ? <Loader2 size={13} className="animate-spin" /> : null}
                              {p.role === "admin" ? "পদাবনতি" : "অ্যাডমিন করুন"}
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
              ব্যবহারকারীকে বন্ধ করলে তাঁর নতুন বিল্ড পরিষ্কার বার্তাসহ ফিরিয়ে দেওয়া হয় — আগের APK আর ইতিহাস অক্ষত থাকে।
              বদল এখানেও কার্যকর হয়, আবার বিল্ড তৈরির সময় সার্ভারেও যাচাই হয়।
            </p>
          </div>

          {/* Workers + latest builds */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold"><Cpu size={18} className="text-accent-500" /> বিল্ড ওয়ার্কার</h2>
              {workers.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">এখনো কোনো ওয়ার্কার রিপোর্ট করেনি। GitHub Actions রানার তার প্রথম heartbeat/বিল্ডের পর এখানে আসবে।</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {workers.map((w) => (
                    <div key={w.id} className="subpanel flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <span className="flex items-center gap-2 font-semibold">
                        <span className={`h-2 w-2 rounded-full ${w.status === "offline" ? "bg-slate-400" : "bg-emerald-500"}`} />
                        {w.worker_name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{w.status === "online" ? "অনলাইন" : w.status === "busy" ? "ব্যস্ত" : "অফলাইন"} · {w.active_jobs}টি সক্রিয় জব · শেষ দেখা {formatDate(w.last_heartbeat)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-6">
              <h2 className="font-display text-base font-semibold">সর্বশেষ বিল্ড (অপব্যবহার পর্যবেক্ষণ)</h2>
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                {builds.slice(0, 10).map((b) => (
                  <div key={b.id} className="subpanel flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{b.app_name || "অ্যাপ"} · {formatDate(b.created_at)}</span>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
                {builds.length === 0 && <EmptyState title="এখনো কোনো বিল্ড নেই" />}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
