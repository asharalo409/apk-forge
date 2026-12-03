import { useEffect, useRef, useState } from "react";
import { Ban, Check, CheckCircle2, Copy, Download, Loader2, MonitorSmartphone, RotateCcw, TerminalSquare, Timer, Trash2, XCircle } from "lucide-react";
import { cancelBuild, deleteBuild, fetchBuild, fetchBuildLogs, getApkDownloadUrl, rerunBuild } from "../lib/data";
import { useDisplayProgress, formatClock } from "../lib/progress";
import { buildStages, isTerminal, type Build, type BuildLog, type Page } from "../lib/types";
import { dateLocale, L } from "../lib/lang";
import { BackButton, EmptyState, StatusBadge } from "../components/ui";

/* Map the raw build error to the most likely cause + fix, in plain Bengali. */
function failureHint(err: string): { title: string; text: string } {
  const e = err.toLowerCase();
  if (e.includes("gradle") || e.includes("compile") || e.includes("কম্পাইল")) {
    return {
      title: L("সবচেয়ে সম্ভাব্য কারণ: Gradle কম্পাইল ব্যর্থ", "Most likely cause: Gradle compile failed"),
      text: L("সাধারণত settings.gradle বা build.gradle-এর সেটিং-এ সমস্যা থাকে, অথবা প্রজেক্টে দরকারি ফাইল অনুপস্থিত। লগের শেষের লাইনগুলো দেখুন, ZIP-এর ভেতরের ফাইলগুলো যাচাই করুন, তারপর আবার বিল্ড করুন।", "Usually a problem in settings.gradle or build.gradle, or a missing file in the project. Check the last lines of the log, verify the files inside the ZIP, then build again."),
    };
  }
  if (e.includes("zip") || e.includes("ফাইল নেই") || e.includes("not found") || e.includes("missing") || e.includes("no such")) {
    return {
      title: L("সবচেয়ে সম্ভাব্য কারণ: ZIP-এর ভেতরে দরকারি ফাইল নেই", "Most likely cause: required file missing from the ZIP"),
      text: L("ZIP-এর ভেতরে প্রজেক্টের মূল ফাইল (index.html, package.json, settings.gradle বা AndroidManifest.xml) খুঁজে পাওয়া যায়নি। ZIP-টি আবার বানান — ফোল্ডারের ভেতরে ফোল্ডার না দিয়ে সরাসরি প্রজেক্ট ফাইলগুলো জিপ করুন।", "The ZIP did not contain the project's main file (index.html, package.json, settings.gradle or AndroidManifest.xml). Re-make the ZIP with the project files directly at the top level, not nested inside another folder."),
    };
  }
  if (e.includes("অ্যাডমিন") || e.includes("বন্ধ")) {
    return {
      title: L("সবচেয়ে সম্ভাব্য কারণ: অ্যাডমিন সাময়িকভাবে বিল্ড বন্ধ রেখেছেন", "Most likely cause: the admin has temporarily paused builds"),
      text: L("একটু পরে আবার চেষ্টা করুন, অথবা সাহায্য পেজ থেকে জিজ্ঞেস করুন কখন চালু হবে।", "Try again shortly, or ask on the Help page when builds will resume."),
    };
  }
  return {
    title: L("সবচেয়ে সম্ভাব্য কারণ: বিল্ড লগে শেষের দিকে ত্রুটি আছে", "Most likely cause: an error near the end of the build log"),
    text: L("নিচের লগের শেষের লাইনগুলো দেখুন — সেখানেই আসল কারণ লেখা থাকে। না বুঝলে 'সাহায্যে পাঠান'-এ লগসহ বার্তা পাঠান।", "Look at the last lines of the log below — that is where the real cause is written. If it is unclear, send a message from Help with the log attached."),
  };
}

function stageState(build: Build, stageKey: string, STAGE_ORDER: string[]): "done" | "active" | "todo" | "failed" {
  if (build.status === stageKey) return build.status === "completed" ? "done" : "active";
  if (isTerminal(build.status)) {
    if (build.status === "completed") return "done";
    const failedIdx = STAGE_ORDER.indexOf("compiling");
    const thisIdx = STAGE_ORDER.indexOf(stageKey as never);
    return thisIdx <= failedIdx ? "done" : "todo";
  }
  const currentIdx = Math.max(0, STAGE_ORDER.indexOf(build.status));
  const thisIdx = STAGE_ORDER.indexOf(stageKey as never);
  if (thisIdx < currentIdx) return "done";
  if (thisIdx === currentIdx) return "active";
  return "todo";
}

export default function Console({ buildId, onNavigate }: { buildId: string | null; onNavigate: (p: Page, buildId?: string) => void }) {
  const [build, setBuild] = useState<Build | null>(null);
  const [logs, setLogs] = useState<BuildLog[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [shaCopied, setShaCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [rerunning, setRerunning] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const timer = useRef<number | null>(null);
  const disp = useDisplayProgress(build?.progress ?? 0, !!build && !isTerminal(build.status), build?.created_at ?? "", build?.completed_at);

  useEffect(() => {
    if (!buildId) return;
    setBuild(null); setLogs([]); setNotFound(false); setActionError("");
    let alive = true;
    async function poll() {
      const b = await fetchBuild(buildId!);
      if (!alive) return;
      if (!b) { setNotFound(true); return; }
      setBuild(b);
      setLogs(await fetchBuildLogs(buildId!));
      if (isTerminal(b.status) && timer.current) { window.clearInterval(timer.current); timer.current = null; }
    }
    void poll();
    timer.current = window.setInterval(poll, 4000);
    return () => { alive = false; if (timer.current) window.clearInterval(timer.current); };
  }, [buildId]);

  if (!buildId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <BackButton onClick={() => onNavigate("downloads")} />
        <EmptyState title={L("কোনো বিল্ড বাছাই করা হয়নি", "No build selected")} hint={L("বিল্ডার থেকে একটি বিল্ড শুরু করুন, অথবা ডাউনলোড সেন্টার থেকে একটি বাছুন।", "Start a build from the Builder, or pick one from your Download Center.")} />
        <div className="mt-4 text-center"><button className="btn-primary" onClick={() => onNavigate("builder")}>{L("বিল্ডারে যান", "Go to Builder")}</button></div>
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <BackButton onClick={() => onNavigate("downloads")} />
        <EmptyState title={L("বিল্ড পাওয়া যায়নি", "Build not found")} hint={L("এই বিল্ডটি নেই, অথবা এটি অন্য অ্যাকাউন্টের।", "This build does not exist, or it belongs to a different account.")} />
      </div>
    );
  }
  if (!build) {
    return <div className="flex items-center justify-center gap-2 py-24 text-slate-400"><Loader2 className="animate-spin" /> {L("বিল্ড লোড হচ্ছে...", "Loading build...")}</div>;
  }

  const terminal = isTerminal(build.status);
  const stages = buildStages();
  const stageOrder = stages.map((s) => s.key as string);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <BackButton onClick={() => onNavigate("downloads")} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight"><span>{build.app_name || L("Android অ্যাপ", "Android App")}</span></h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{build.package_name} · {build.build_type} · v{build.version_name} ({build.version_code})</p>
          {build.checksum && (
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              <span className="font-medium">SHA-256:</span>
              <code className="break-all font-mono text-[11px]">{build.checksum}</code>
              <button type="button" aria-label={L("SHA-256 কপি করুন", "Copy SHA-256")}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-accent-500 transition hover:bg-accent-500/10"
                onClick={() => { void navigator.clipboard?.writeText(build.checksum ?? ""); setShaCopied(true); window.setTimeout(() => setShaCopied(false), 2000); }}>
                {shaCopied ? <Check size={12} /> : <Copy size={12} />} {shaCopied ? L("কপি হয়েছে", "Copied") : L("কপি", "Copy")}
              </button>
            </p>
          )}
          <p className="mt-1.5 text-xs text-slate-400">
            {L("সাইনিং: এই বিল্ডটি সাইন করা নয় (debug key)। Play Store-এ দিতে নিজের keystore দিয়ে সাইন করা Release বিল্ড লাগবে।", "Signing: this build is unsigned (debug key). Publishing to the Play Store needs a Release build signed with your own keystore.")}
          </p>
        </div>
        <StatusBadge status={build.status} />
      </div>

      {/* Progress */}
      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">{L("বিল্ডের অগ্রগতি", "Build progress")}</span>
          <span className="flex items-baseline gap-2.5">
            <span className="flex items-center gap-1 font-mono text-[13px] font-semibold text-slate-500 dark:text-slate-400">
              <Timer size={13} className={!terminal ? "text-accent-500" : ""} />
              {terminal && build.completed_at ? `${L("মোট", "Total")} ` : ""}{formatClock(disp.seconds)}
            </span>
            <span className="font-display font-bold text-accent-500">{disp.pct}%</span>
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <div className={`h-full rounded-full transition-all duration-700 ${build.status === "failed" || build.status === "unsupported" ? "bg-red-500" : "bg-accent-500"}`} style={{ width: `${disp.pct}%` }} />
        </div>
        <ol className="mt-6 grid gap-2 sm:grid-cols-2">
          {stages.map((s) => {
            const st = stageState(build, s.key, stageOrder);
            return (
              <li key={s.key} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm ${st === "active" ? "bg-accent-500/10 font-semibold" : ""}`}>
                {st === "done" ? <CheckCircle2 size={17} className="text-emerald-500" />
                  : st === "active" ? <Loader2 size={17} className="animate-spin text-accent-500" />
                  : <span className="h-[17px] w-[17px] rounded-full border-2 border-slate-300 dark:border-white/20" />}
                {s.label}
              </li>
            );
          })}
        </ol>
        {build.status === "queued" && (
          <p className="mt-4 rounded-xl bg-indigo-500/10 p-3 text-sm text-indigo-700 dark:text-indigo-300">
            {L("আপনার বিল্ড লাইনে আছে। ফ্রি বিল্ড রানার এটি তুললেই শুরু হবে। এই পেজ নিজে থেকেই আপডেট হয় — খুলে রাখতে পারেন।", "Your build is in the queue. It starts when the free build runner picks it up. This page updates automatically — you can keep it open.")}
          </p>
        )}
        {(build.status === "failed" || build.status === "unsupported") && build.error_message && (
          <>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
              <XCircle size={17} className="mt-0.5 shrink-0" /> <span>{build.error_message}</span>
            </div>
            <div className="mt-3 rounded-xl bg-amber-500/10 p-4">
              <p className="font-display text-sm font-semibold text-amber-700 dark:text-amber-300">{failureHint(build.error_message).title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{failureHint(build.error_message).text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-ghost !px-3.5 !py-2 text-xs" onClick={() => onNavigate("docs")}>{L("নির্দেশিকা দেখুন", "Read the guide")}</button>
                <button type="button" className="btn-ghost !px-3.5 !py-2 text-xs" onClick={() => onNavigate("help")}>{L("সাহায্যে পাঠান", "Send to support")}</button>
              </div>
            </div>
          </>
        )}
        {actionError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
            <XCircle size={17} className="mt-0.5 shrink-0" /> <span>{actionError}</span>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          {!terminal && (
            <button className="btn-ghost" disabled={cancelling}
              onClick={async () => { setCancelling(true); try { await cancelBuild(build.id); } finally { setCancelling(false); } }}>
              <Ban size={16} /> {L("বিল্ড বাতিল করুন", "Cancel build")}
            </button>
          )}
          {build.status === "completed" && build.apk_file_path && (
            <button className="btn-primary" onClick={async () => {
              const url = await getApkDownloadUrl(build.apk_file_path!);
              if (url) window.open(url, "_blank");
            }}>
              <Download size={17} /> {L("APK ডাউনলোড করুন", "Download APK")}
            </button>
          )}
          {build.status === "completed" && build.preview_file_path && (
            <button className="btn-ghost" onClick={() => onNavigate("preview", build.id)}>
              <MonitorSmartphone size={16} /> {L("লাইভ প্রিভিউ দেখুন", "Live preview")}
            </button>
          )}
          {build.status === "completed" && build.aab_file_path && (
            <button className="btn-ghost" onClick={async () => {
              const url = await getApkDownloadUrl(build.aab_file_path!);
              if (url) window.open(url, "_blank");
            }}>
              <Download size={17} /> {L("AAB ডাউনলোড করুন (Play Store)", "Download AAB (Play Store)")}
            </button>
          )}
          {terminal && (
            <button className="btn-ghost" disabled={rerunning}
              onClick={async () => {
                setRerunning(true); setActionError("");
                try { const newId = await rerunBuild(build); onNavigate("console", newId); }
                catch (e) { setActionError(e instanceof Error ? e.message : L("আবার বিল্ড শুরু করা যায়নি।", "Could not start the build again.")); setRerunning(false); }
              }}>
              {rerunning ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />} {L("আবার বিল্ড করুন", "Build again")}
            </button>
          )}
          {terminal && <button className="btn-ghost" onClick={() => onNavigate("builder")}>{L("আরেকটি প্রজেক্ট বিল্ড করুন", "Build another project")}</button>}
          {terminal && (
            <button className="btn-danger !px-4 !py-2.5 text-sm" disabled={deleting}
              onClick={async () => {
                if (!window.confirm(L("এই বিল্ডটি স্থায়ীভাবে মুছে ফেলবেন? এর APK ফাইল আর লগও মুছে যাবে।", "Delete this build permanently? Its APK file and logs will also be deleted."))) return;
                setDeleting(true); setActionError("");
                try { await deleteBuild(build); onNavigate("downloads"); }
                catch (e) { setActionError(e instanceof Error ? e.message : L("বিল্ড মোছা যায়নি।", "Could not delete the build.")); setDeleting(false); }
              }}>
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {L("বিল্ড মুছুন", "Delete build")}
            </button>
          )}
        </div>
      </div>

      {/* Logs — styled as a real terminal window */}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center gap-2 bg-navy-950 px-5 py-3">
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
          <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
          <span className="h-3 w-3 rounded-full bg-[#28C840]" />
          <TerminalSquare size={15} className="ml-2 text-accent-300" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[.14em] text-slate-200">build.log — {L("বিল্ড লগ", "Build logs")}</h2>
          <span className="ml-auto font-mono text-[11px] text-slate-500">{L(`${logs.length}টি লাইন · লাইভ`, `${logs.length} lines · live`)}</span>
        </div>
        <div className="max-h-80 overflow-y-auto bg-navy-950 p-5 font-mono text-xs leading-relaxed text-slate-300 [background-image:radial-gradient(40rem_16rem_at_50%_-10%,rgba(99,102,241,.12),transparent)]">
          {logs.length === 0 && <p className="text-slate-500">{L("এখনো কোনো লগ নেই। বিল্ড জব রিপোর্ট করলেই লগের লাইন এখানে আসবে।", "No logs yet. Log lines appear here as the build job reports them.")}</p>}
          {logs.map((l) => (
            <p key={l.id} className={l.log_level === "error" ? "text-red-400" : l.log_level === "success" ? "text-emerald-400" : l.log_level === "warn" ? "text-amber-300" : ""}>
              <span className="text-slate-500">{new Date(l.created_at).toLocaleTimeString(dateLocale())} </span>{l.message}
            </p>
          ))}
          {!terminal && <p className="mt-1"><span className="term-caret" /></p>}
        </div>
      </div>
    </div>
  );
}
