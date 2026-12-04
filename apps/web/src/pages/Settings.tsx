import { useEffect, useState } from "react";
import { Ban, Bell, BellOff, CheckCircle2, Gauge, Loader2, Save, Settings2, UserRound } from "lucide-react";
import { disableSysNotif, enableSysNotif, sysNotifPref } from "../components/Notifications";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { fetchMyUsageLimits, updateProfile } from "../lib/data";
import type { Page, UsageLimits } from "../lib/types";
import { AppearancePanel, type AccentKey, type BgKey } from "../components/shell";
import type { AnimMode } from "../components/LivingBackground";
import { SetupBanner } from "../components/ui";
import { L, type Lang } from "../lib/lang";

export type AppearanceProps = {
  dark: boolean; onSetDark: (dark: boolean) => void;
  lang: Lang; onLang: (l: Lang) => void;
  accent: AccentKey; onAccent: (a: AccentKey) => void;
  bg: BgKey; onBg: (b: BgKey) => void;
  anim: AnimMode; onAnim: (m: AnimMode) => void;
};

/* Settings — its own page in the menu, so nothing is buried: theme presets
   first (the thing people come here for), then the account and the build
   allowance. Moved out of the Dashboard on 2026-12-03 at the owner's ask. */
export default function SettingsPage({ appearance, onNavigate }: { appearance: AppearanceProps; onNavigate: (p: Page) => void }) {
  const { profile, user } = useAuth();
  const [limits, setLimits] = useState<UsageLimits | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState("");
  const [sysNotif, setSysNotif] = useState<boolean>(() => sysNotifPref());
  const [sysNotifMsg, setSysNotifMsg] = useState("");

  async function toggleSysNotif() {
    setSysNotifMsg("");
    if (sysNotif) {
      disableSysNotif();
      setSysNotif(false);
      setSysNotifMsg(L("বন্ধ করা হয়েছে।", "Turned off."));
      return;
    }
    const ok = await enableSysNotif();
    setSysNotif(ok);
    setSysNotifMsg(ok
      ? L("চালু হয়েছে — বিল্ড শেষ হলেই ফোনে নোটিফিকেশন আসবে।", "On — you will get a phone notification when a build finishes.")
      : L("ব্রাউজার অনুমতি দেয়নি। ব্রাউজারের সাইট সেটিংসে নোটিফিকেশন Allow করুন।", "The browser did not grant permission. Allow notifications in the browser's site settings."));
  }

  useEffect(() => {
    if (user) void fetchMyUsageLimits(user.id).then(setLimits).catch(() => {});
  }, [user]);

  useEffect(() => { setDisplayName(profile?.display_name ?? ""); }, [profile]);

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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 font-display text-[26px] font-bold leading-tight tracking-tight text-accent-600 dark:text-accent-300 sm:text-3xl">
        <Settings2 size={26} className="text-accent-500" /> {L("সেটিংস", "Settings")}
      </h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        {L("থিম প্রিসেট, অ্যাকাউন্ট আর বিল্ডের সীমা — সব সেটিংস এক জায়গায়।", "Theme presets, your account and your build allowance — every setting in one place.")}
      </p>
      <div className="mt-5"><SetupBanner /></div>

      {/* Appearance — theme presets at the top, impossible to miss */}
      <h2 className="mt-8 flex items-center gap-2 font-display text-lg font-bold tracking-tight">
        {L("চেহারা ও থিম", "Appearance & themes")}
      </h2>
      <div className="mt-4">
        <AppearancePanel {...appearance} />
      </div>

      {/* Notifications — system notification when a build finishes */}
      <h2 className="mt-10 flex items-center gap-2 font-display text-lg font-bold tracking-tight">
        <Bell size={20} className="text-accent-500" /> {L("নোটিফিকেশন", "Notifications")}
      </h2>
      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{L("বিল্ড শেষ হলে ফোনে জানান", "Phone notification when a build finishes")}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {L("চালু করলে বিল্ড সম্পূর্ণ বা ব্যর্থ হলেই ফোনে সিস্টেম নোটিফিকেশন আসবে — APK Forge ব্রাউজারে ব্যাকগ্রাউন্ডে থাকলেও। নোটিফিকেশনে চাপ দিলেই ওই বিল্ডের পেজ খুলবে।", "When on, a completed or failed build raises a system notification on this phone — even while APK Forge is in the background. Tapping it opens that build's page.")}
            </p>
          </div>
          <button className={sysNotif ? "btn-ghost shrink-0 !px-4 !py-2.5 text-xs" : "btn-primary shrink-0 !px-4 !py-2.5 text-xs"} onClick={() => void toggleSysNotif()}>
            {sysNotif ? <><BellOff size={15} /> {L("বন্ধ করুন", "Turn off")}</> : <><Bell size={15} /> {L("চালু করুন", "Turn on")}</>}
          </button>
        </div>
        {sysNotifMsg && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{sysNotifMsg}</p>}
      </div>

      {user ? (
        <>
          {/* Account */}
          <h2 className="mt-10 flex items-center gap-2 font-display text-lg font-bold tracking-tight">
            <UserRound size={20} className="text-accent-500" /> {L("অ্যাকাউন্ট", "Account")}
          </h2>
          <div className="card mt-4 p-6">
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

          {/* Build allowance */}
          <h2 className="mt-10 flex items-center gap-2 font-display text-lg font-bold tracking-tight">
            <Gauge size={20} className="text-accent-500" /> {L("আপনার বিল্ডের সীমা", "Your build allowance")}
          </h2>
          <div className="card mt-4 p-6">
            {limits ? (
              <div className="space-y-2 text-sm">
                <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("দৈনিক বিল্ড সীমা", "Daily build limit")}</span><strong>{limits.daily_build_limit != null ? L(`দিনে ${limits.daily_build_limit}টি বিল্ড`, `${limits.daily_build_limit} builds / day`) : L("সীমাহীন", "Unlimited")}</strong></p>
                <p className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{L("আজ ব্যবহার হয়েছে", "Used today")}</span><strong>{limits.builds_used_today ?? 0}</strong></p>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div className="h-full rounded-full bg-accent-500 transition-[width] duration-700"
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
              <p className="text-sm text-slate-400">{L("ব্যাকএন্ড যুক্ত হলেই আপনার সীমা এখানে দেখা যাবে।", "Your limits will appear here once the backend is connected.")}</p>
            )}
          </div>
        </>
      ) : (
        <div className="card mt-10 p-6 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">{L("অ্যাকাউন্টের সেটিংস দেখতে সাইন ইন করুন। থিম প্রিসেট অতিথি হিসেবেও বদলানো যায়।", "Sign in to see your account settings. Theme presets work as a guest too.")}</p>
          <button className="btn-primary mt-4 !px-5 !py-2.5 text-xs" onClick={() => onNavigate("auth")}>
            <UserRound size={15} /> {L("সাইন ইন", "Sign in")}
          </button>
        </div>
      )}
    </div>
  );
}
