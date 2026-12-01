import { useEffect, useRef, useState } from "react";
import { Ban, CheckCircle2, Download, Loader2, TerminalSquare, XCircle } from "lucide-react";
import { cancelBuild, fetchBuild, fetchBuildLogs, getApkDownloadUrl } from "../lib/data";
import { BUILD_STAGES, isTerminal, type Build, type BuildLog, type Page } from "../lib/types";
import { EmptyState, StatusBadge } from "../components/ui";

const STAGE_ORDER = BUILD_STAGES.map((s) => s.key);

function stageState(build: Build, stageKey: string): "done" | "active" | "todo" | "failed" {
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

export default function Console({ buildId, onNavigate }: { buildId: string | null; onNavigate: (p: Page) => void }) {
  const [build, setBuild] = useState<Build | null>(null);
  const [logs, setLogs] = useState<BuildLog[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!buildId) return;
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
        <EmptyState title="No build selected" hint="Start a build from the Builder, or pick one from your Download Center." />
        <div className="mt-4 text-center"><button className="btn-primary" onClick={() => onNavigate("builder")}>Go to Builder</button></div>
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <EmptyState title="Build not found" hint="This build does not exist, or it belongs to a different account." />
      </div>
    );
  }
  if (!build) {
    return <div className="flex items-center justify-center gap-2 py-24 text-slate-400"><Loader2 className="animate-spin" /> Loading build...</div>;
  }

  const terminal = isTerminal(build.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{build.app_name || "Android App"}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{build.package_name} · {build.build_type} · v{build.version_name} ({build.version_code})</p>
        </div>
        <StatusBadge status={build.status} />
      </div>

      {/* Progress */}
      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Build progress</span>
          <span className="font-display font-bold text-accent-500">{build.progress}%</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <div className={`h-full rounded-full transition-all duration-700 ${build.status === "failed" || build.status === "unsupported" ? "bg-red-500" : "bg-gradient-to-r from-accent-500 to-violet-500"}`} style={{ width: `${build.progress}%` }} />
        </div>
        <ol className="mt-6 grid gap-2 sm:grid-cols-2">
          {BUILD_STAGES.map((s) => {
            const st = stageState(build, s.key);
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
            Your build is in the queue. It starts when the free build runner picks it up. This page updates automatically — you can keep it open.
          </p>
        )}
        {(build.status === "failed" || build.status === "unsupported") && build.error_message && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
            <XCircle size={17} className="mt-0.5 shrink-0" /> <span>{build.error_message}</span>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          {!terminal && (
            <button className="btn-ghost" disabled={cancelling}
              onClick={async () => { setCancelling(true); try { await cancelBuild(build.id); } finally { setCancelling(false); } }}>
              <Ban size={16} /> Cancel build
            </button>
          )}
          {build.status === "completed" && build.apk_file_path && (
            <button className="btn-primary" onClick={async () => {
              const url = await getApkDownloadUrl(build.apk_file_path!);
              if (url) window.open(url, "_blank");
            }}>
              <Download size={17} /> Download APK
            </button>
          )}
          {terminal && <button className="btn-ghost" onClick={() => onNavigate("builder")}>Build another project</button>}
        </div>
      </div>

      {/* Logs */}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-white/10">
          <TerminalSquare size={17} className="text-accent-500" />
          <h2 className="font-display text-sm font-semibold">Build logs</h2>
          <span className="ml-auto text-xs text-slate-400">{logs.length} lines · live from the build job</span>
        </div>
        <div className="max-h-80 overflow-y-auto bg-navy-950 p-5 font-mono text-xs leading-relaxed text-slate-300 [background-image:radial-gradient(40rem_16rem_at_50%_-10%,rgba(99,102,241,.12),transparent)]">
          {logs.length === 0 && <p className="text-slate-500">No logs yet. Log lines appear here as the build job reports them.</p>}
          {logs.map((l) => (
            <p key={l.id} className={l.log_level === "error" ? "text-red-400" : l.log_level === "success" ? "text-emerald-400" : l.log_level === "warn" ? "text-amber-300" : ""}>
              <span className="text-slate-500">{new Date(l.created_at).toLocaleTimeString("en-GB")} </span>{l.message}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
