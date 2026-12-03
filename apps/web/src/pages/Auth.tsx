import { useState } from "react";
import {
  CheckCircle2, Eye, EyeOff, FileArchive, Hammer, Loader2, Lock,
  LogIn, LogOut, Mail, ShieldCheck, Smartphone, Sparkles, User, UserPlus, Zap,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import type { Page } from "../lib/types";
import { BackButton, SetupBanner } from "../components/ui";
import { L } from "../lib/lang";

function perks() {
  return [
    { icon: Zap, text: L("কয়েক মিনিটেই ZIP থেকে আসল APK বিল্ড", "A real APK built from your ZIP in minutes") },
    { icon: ShieldCheck, text: L("সম্পূর্ণ ফ্রি — আপনার ফাইল শুধু আপনারই", "Completely free — your files are only yours") },
    { icon: Smartphone, text: L("তৈরি APK যেকোনো Android ফোনে ইনস্টল হয়", "The finished APK installs on any Android phone") },
  ];
}

function flowSteps() {
  return [
    { icon: FileArchive, label: L("ZIP আপলোড", "Upload ZIP") },
    { icon: Sparkles, label: L("স্বয়ংক্রিয় শনাক্ত", "Auto-detect") },
    { icon: Hammer, label: L("ক্লাউড বিল্ড", "Cloud build") },
    { icon: Smartphone, label: L("APK ডাউনলোড", "Download APK") },
  ];
}

export default function Auth({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { user, signOut } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [accountView, setAccountView] = useState<"account" | "signout">("account");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  /* Signed in: two separate scenes — the account scene, and its own
     sign-out confirmation scene. */
  if (user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        {accountView === "account" ? (
          <div key="account" className="scene-in text-center">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-accent-500">Scene · {L("অ্যাকাউন্ট", "Account")}</p>
            <span className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 size={32} />
            </span>
            <h1 className="mt-5 font-display text-2xl font-bold">{L("আপনি সাইন ইন করেছেন", "You are signed in")}</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
            <div className="mt-7 flex flex-col gap-2.5">
              <button className="btn-primary w-full" onClick={() => onNavigate("builder")}>{L("বিল্ডারে যান", "Go to the Builder")}</button>
              <button className="btn-ghost w-full" onClick={() => setAccountView("signout")}>
                <LogOut size={16} /> {L("সাইন আউট", "Sign out")}
              </button>
            </div>
          </div>
        ) : (
          <div key="signout" className="scene-in text-center">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-red-500">Scene · {L("সাইন আউট", "Sign out")}</p>
            <span className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/12 text-red-500">
              <LogOut size={30} />
            </span>
            <h1 className="mt-5 font-display text-2xl font-bold">{L("সাইন আউট করবেন?", "Sign out?")}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {L("সাইন আউট করলে আবার বিল্ড করতে সাইন ইন করতে হবে। আপনার বিল্ড আর ডাউনলোড আগের মতোই থাকবে।", "After signing out you will need to sign in again to build. Your builds and downloads stay exactly as they are.")}
            </p>
            <div className="mt-7 flex flex-col gap-2.5">
              <button className="btn-danger w-full !py-3" onClick={async () => { await signOut(); onNavigate("home"); }}>
                <LogOut size={16} /> {L("হ্যাঁ, সাইন আউট করুন", "Yes, sign me out")}
              </button>
              <button className="btn-ghost w-full" onClick={() => setAccountView("account")}>{L("না, থাকুন", "No, stay")}</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "register") {
        const { error: err } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name } },
        });
        if (err) throw err;
        setMessage(L("অ্যাকাউন্ট তৈরি হয়েছে। Supabase প্রজেক্টে ইমেইল নিশ্চিতকরণ চালু থাকলে ইনবক্সে গিয়ে নিশ্চিত করুন, তারপর সাইন ইন করুন।", "Account created. If email confirmation is enabled in your Supabase project, check your inbox to confirm, then sign in."));
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        onNavigate("dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : L("সাইন ইন ব্যর্থ হয়েছে।", "Authentication failed."));
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-14">
      <BackButton onClick={() => onNavigate("home")} />
      <div className="auth-frame chip-pop grid overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-card dark:border-white/[.08] dark:bg-white/[.03] dark:shadow-card-dark lg:grid-cols-[1.05fr_1fr]">
        {/* ---------- Branding panel ---------- */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-accent-600 to-violet-700 px-7 py-10 text-white sm:px-10 lg:py-14">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.06)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_70%_60%_at_30%_0%,black,transparent)]" />
          <div className="mesh-bg pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative">
            <span className="tilt-3d flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <Smartphone size={24} />
            </span>
            <h1 className="mt-6 font-display text-3xl font-bold leading-snug tracking-tight sm:text-4xl">
              {L("আপনার ZIP থেকে", "Turn Your ZIP Into")}<br />{L("Android অ্যাপ বানান", "An Android App")}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
              {L("ওয়েবসাইট বা প্রজেক্টের ZIP আপলোড করুন — APK Forge নিজে থেকেই শনাক্ত করে, বিল্ড করে আর যাচাই করা APK তৈরি করে দেবে। কোডিং জানা লাগবে না।", "Upload the ZIP of your website or project — APK Forge detects it, builds it and produces a validated APK by itself. No coding knowledge needed.")}
            </p>
            <ul className="mt-7 space-y-3.5">
              {perks().map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-sm font-medium sm:text-[15px]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                    <p.icon size={16} />
                  </span>
                  {p.text}
                </li>
              ))}
            </ul>
            <div className="mt-9 hidden flex-wrap items-center gap-2 lg:flex">
              {flowSteps().map((f, i) => (
                <span key={f.label} className="flex items-center gap-2">
                  <span className="chip-pop flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/20 backdrop-blur" style={{ animationDelay: `${0.35 + i * 0.14}s` }}>
                    <f.icon size={13} /> {f.label}
                  </span>
                  {i < flowSteps().length - 1 && <span className="text-white/50">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- Form panel: sign-in and create-account are separate
             scenes inside this one view; switching replays the scene-in
             animation so each feels like its own screen. ---------- */}
        <div className="relative px-6 py-9 sm:px-10 lg:py-12">
          <div key={mode} className="scene-in">
          <div className="flex items-center justify-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[.16em]">
            <span className={mode === "login" ? "text-accent-500" : "text-slate-400 dark:text-slate-500"}>Scene 01 · {L("সাইন ইন", "Sign in")}</span>
            <span className="h-px w-6 bg-slate-300 dark:bg-white/15" />
            <span className={mode === "register" ? "text-accent-500" : "text-slate-400 dark:text-slate-500"}>Scene 02 · {L("অ্যাকাউন্ট খুলুন", "Create account")}</span>
          </div>
          <h2 className="mt-3 text-center font-display text-2xl font-bold tracking-tight">
            <span className="gradient-text gradient-text-animated">{mode === "login" ? L("স্বাগতম ফিরে আসায়", "Welcome back") : L("ফ্রি অ্যাকাউন্ট খুলুন", "Create your free account")}</span>
          </h2>
          <p className="mt-1.5 text-center text-sm text-slate-500 dark:text-slate-400">
            {mode === "login" ? L("সাইন ইন করে আপনার APK বানান আর ডাউনলোড করুন।", "Sign in to build and download your APKs.") : L("ফ্রি অ্যাকাউন্টে প্রতিদিন বেশি বিল্ড আর পুরো ইতিহাস পাবেন।", "Free accounts get more daily builds and full history.")}
          </p>

          {/* Mode toggle */}
          <div className="mx-auto mt-6 grid max-w-xs grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/[.06]">
            {([
              { key: "login", label: L("সাইন ইন", "Sign in"), icon: LogIn },
              { key: "register", label: L("অ্যাকাউন্ট খুলুন", "Create account"), icon: UserPlus },
            ] as const).map((t) => (
              <button key={t.key} type="button" onClick={() => { setMode(t.key); setError(""); setMessage(""); }}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition duration-300 ${
                  mode === t.key
                    ? "bg-gradient-to-r from-blue-600 via-accent-500 to-violet-600 text-white shadow-glow"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}>
                <t.icon size={15} /> {t.label}
              </button>
            ))}
          </div>

          <div className="mt-5"><SetupBanner /></div>

          <form onSubmit={submit} className="mx-auto max-w-sm space-y-4">
            {mode === "register" && (
              <div>
                <label className="label">{L("আপনার নাম", "Your name")}</label>
                <div className="relative">
                  <User size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input className="input !pl-10" value={name} onChange={(e) => setName(e.target.value)} placeholder={L("আপনার নাম লিখুন", "Your name")} />
                </div>
              </div>
            )}
            <div>
              <label className="label">{L("ইমেইল", "Email")}</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input !pl-10" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label className="label">{L("পাসওয়ার্ড", "Password")}</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input !pl-10 !pr-11" type={showPassword ? "text" : "password"} required minLength={6}
                  value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                <button type="button" aria-label={showPassword ? L("পাসওয়ার্ড লুকান", "Hide password") : L("পাসওয়ার্ড দেখুন", "Show password")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  onClick={() => setShowPassword((v) => !v)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {L("এটি APK Forge-এর জন্য নতুন পাসওয়ার্ড — Google-এর নিজের সাইন-ইন পেজ ছাড়া অন্য কোথাও আপনার আসল Gmail পাসওয়ার্ড লিখবেন না।", "This is a new APK Forge password — never type your real Gmail password anywhere except Google's own sign-in page.")}
              </p>
            </div>

            {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{error}</p>}
            {message && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-300">{message}</p>}

            <button className="btn-primary w-full !py-3.5 text-base" disabled={busy || !isSupabaseConfigured}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
              {mode === "login" ? L("সাইন ইন করুন", "Sign in") : L("অ্যাকাউন্ট খুলুন", "Create account")}
            </button>

            <p className="pt-1 text-center text-sm text-slate-500 dark:text-slate-400">
              {mode === "login" ? (
                <>{L("এখানে নতুন?", "New here?")}{" "}
                  <button type="button" className="font-semibold text-accent-600 hover:underline dark:text-accent-300" onClick={() => { setMode("register"); setError(""); setMessage(""); }}>
                    {L("অ্যাকাউন্ট খুলুন →", "Create an account →")}
                  </button>
                </>
              ) : (
                <>{L("ইতিমধ্যে অ্যাকাউন্ট আছে?", "Already have an account?")}{" "}
                  <button type="button" className="font-semibold text-accent-600 hover:underline dark:text-accent-300" onClick={() => { setMode("login"); setError(""); setMessage(""); }}>
                    {L("সাইন ইন করুন →", "Sign in →")}
                  </button>
                </>
              )}
            </p>
          </form>
          </div>

          <div className="mx-auto max-w-sm">
            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
              <ShieldCheck size={14} /> {L("আপনার প্রজেক্ট আর APK শুধু আপনিই দেখতে পাবেন।", "Your projects and APKs are visible only to you.")}
            </p>
            {/* Digital process readout — the four build stages, mono style. */}
            <div className="mt-6 grid grid-cols-4 divide-x divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 dark:divide-white/[.07] dark:border-white/[.08] dark:bg-white/[.03]">
              {flowSteps().map((f, i) => (
                <div key={f.label} className="chip-pop flex flex-col items-center gap-1.5 px-1 py-3 text-center" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                  <f.icon size={16} className="text-accent-500" />
                  <span className="font-mono text-[9px] font-semibold uppercase tracking-[.08em] text-slate-500 dark:text-slate-400">{f.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
