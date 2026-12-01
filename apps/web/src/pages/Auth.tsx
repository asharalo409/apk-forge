import { useState } from "react";
import { Chrome, Loader2, LogIn, Mail, UserPlus, UserRound } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import type { Page } from "../lib/types";
import { SetupBanner } from "../components/ui";

export default function Auth({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { user, enterGuestMode } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">You are signed in</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
        <button className="btn-primary mt-6" onClick={() => onNavigate("builder")}>Go to the Builder</button>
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
        setMessage("Account created. If email confirmation is enabled in your Supabase project, check your inbox to confirm, then sign in.");
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        onNavigate("dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally { setBusy(false); }
  }

  async function google() {
    if (!supabase) return;
    setError("");
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (err) setError(err.message);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card relative overflow-hidden p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-accent-500 to-violet-600" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-accent-500/15 blur-3xl" />
        <h1 className="relative text-center font-display text-2xl font-bold tracking-tight">{mode === "login" ? "Welcome back" : "Create your free account"}</h1>
        <p className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">
          {mode === "login" ? "Sign in to build and download your APKs." : "Free accounts get more daily builds and full history."}
        </p>
        <div className="mt-5"><SetupBanner /></div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="label">Your name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
          )}
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <p className="mt-1 text-xs text-slate-400">This is a new APK Forge password — never type your real Gmail password anywhere except Google&apos;s own sign-in page.</p>
          </div>
          {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{error}</p>}
          {message && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-300">{message}</p>}
          <button className="btn-primary w-full" disabled={busy || !isSupabaseConfigured}>
            {busy ? <Loader2 size={17} className="animate-spin" /> : mode === "login" ? <LogIn size={17} /> : <UserPlus size={17} />}
            {mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <button className="btn-ghost mt-3 w-full" disabled={!isSupabaseConfigured} onClick={() => void google()}>
          <Chrome size={17} /> Continue with Google
        </button>
        <button className="btn-ghost mt-3 w-full" onClick={() => { enterGuestMode(); onNavigate("builder"); }}>
          <UserRound size={17} /> Continue as guest (preview only)
        </button>

        <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
          {mode === "login" ? "New to APK Forge?" : "Already have an account?"}{" "}
          <button className="font-semibold text-accent-500" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Mail size={13} /> Your projects and APKs are visible only to you.
        </p>
      </div>
    </div>
  );
}
