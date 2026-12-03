import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Crown, Download, Globe, Loader2, Lock, MonitorSmartphone, Smartphone, Star, Trash2 } from "lucide-react";
import { deleteMyReview, fetchPublicBuilds, fetchReviews, getApkDownloadUrl, submitBuildReport, upsertReview } from "../lib/data";
import { formatBytes, formatDate, type BuildReview, type Page, type PublicBuild } from "../lib/types";
import { Flag } from "lucide-react";
import { EmptyState, PageHeader, SetupBanner } from "../components/ui";
import { BuildListSkeleton } from "../components/skeletons";
import { L } from "../lib/lang";

/**
 * Public gallery: builds whose owners chose to share them. Anyone — even
 * logged-out visitors — can browse who built what, how many public builds
 * each builder has shared, and read every build's reviews. Downloading and
 * writing reviews need a signed-in account. Private builds never appear.
 */

function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-px">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"} />
      ))}
    </span>
  );
}

function StarsInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <span className="inline-flex items-center gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" aria-label={`${i} ★`}
          onMouseEnter={() => setHover(i)} onClick={() => onChange(i)}
          className="p-0.5 transition hover:scale-125">
          <Star size={21} className={i <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"} />
        </button>
      ))}
    </span>
  );
}

function ReviewBox({ build, reviews, signedIn, userId, onNavigate, onChanged }: {
  build: PublicBuild;
  reviews: BuildReview[];
  signedIn: boolean;
  userId: string | null;
  onNavigate: (p: Page) => void;
  onChanged: () => void;
}) {
  const mine = reviews.find((r) => r.user_id === userId) ?? null;
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => { setRating(mine?.rating ?? 0); setComment(mine?.comment ?? ""); }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    if (!userId || rating < 1) { setMsg(L("আগে তারা (★) বেছে নিন।", "Pick a star rating first.")); return; }
    setBusy(true);
    const res = await upsertReview(build.id, userId, rating, comment.trim().slice(0, 500));
    setBusy(false);
    if (res.ok) { setMsg(L("রিভিউ দেওয়া হয়েছে, ধন্যবাদ!", "Review saved, thank you!")); onChanged(); }
    else setMsg(L(`রিভিউ দেওয়া যায়নি: ${res.error ?? ""}`, `Could not save the review: ${res.error ?? ""}`));
  }

  async function remove() {
    if (!userId) return;
    setBusy(true);
    const ok = await deleteMyReview(build.id, userId);
    setBusy(false);
    if (ok) { setRating(0); setComment(""); setMsg(L("আপনার রিভিউ মোছা হয়েছে।", "Your review was deleted.")); onChanged(); }
  }

  return (
    <div className="mt-2.5 rounded-xl bg-slate-500/5 p-3">
      {reviews.length === 0 ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{L("এখনো কোনো রিভিউ নেই — প্রথম রিভিউটা আপনিই দিন!", "No reviews yet — be the first to review!")}</p>
      ) : (
        <ul className="space-y-2.5">
          {reviews.slice(0, 20).map((r) => (
            <li key={r.id} className="flex gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-500 text-[11px] font-bold text-white">
                {(r.reviewer_name || "?").slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-[11px]">
                  <strong className="text-slate-700 dark:text-slate-200">{r.reviewer_name}</strong>
                  <Stars value={r.rating} size={11} />
                  <span className="text-slate-400">{formatDate(r.created_at)}</span>
                </p>
                {r.comment && <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{r.comment}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 border-t border-slate-500/10 pt-3">
        {signedIn ? (
          <>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{mine ? L("আপনার রিভিউ (বদলাতে পারেন)", "Your review (you can update it)") : L("আপনার রিভিউ দিন", "Write your review")}</p>
            <div className="mt-1.5"><StarsInput value={rating} onChange={setRating} /></div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder={L("অ্যাপটা কেমন লাগলো? (ঐচ্ছিক)", "How was the app? (optional)")}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none transition focus:border-accent-400 focus:ring-2 focus:ring-accent-500/20 dark:border-white/10 dark:bg-white/[.04]"
            />
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button className="btn-primary !px-3 !py-1.5 text-[11px]" disabled={busy} onClick={() => void submit()}>
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Star size={13} />} {mine ? L("রিভিউ আপডেট করুন", "Update review") : L("রিভিউ দিন", "Post review")}
              </button>
              {mine && (
                <button className="btn-ghost !px-2.5 !py-1.5 text-[11px]" disabled={busy} onClick={() => void remove()} aria-label={L("আমার রিভিউ মুছুন", "Delete my review")}>
                  <Trash2 size={13} /> {L("মুছুন", "Delete")}
                </button>
              )}
              {msg && <span className="text-[11px] text-slate-500 dark:text-slate-400">{msg}</span>}
            </div>
          </>
        ) : (
          <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("auth")}>
            <Lock size={13} /> {L("রিভিউ লিখতে সাইন ইন করুন", "Sign in to write a review")}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Gallery({ signedIn, userId, onNavigate }: { signedIn: boolean; userId: string | null; onNavigate: (p: Page, id?: string) => void }) {
  const [builds, setBuilds] = useState<PublicBuild[]>([]);
  const [reviews, setReviews] = useState<BuildReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [openId, setOpenId] = useState("");

  useEffect(() => {
    fetchPublicBuilds().then(setBuilds).catch(() => setBuilds([])).finally(() => setLoading(false));
  }, []);

  const buildIds = useMemo(() => builds.map((b) => b.id).join(","), [builds]);
  useEffect(() => {
    if (!buildIds) return;
    fetchReviews(buildIds.split(",")).then(setReviews).catch(() => setReviews([]));
  }, [buildIds]);

  const reviewsByBuild = useMemo(() => {
    const map = new Map<string, BuildReview[]>();
    for (const r of reviews) {
      const arr = map.get(r.build_id) ?? [];
      arr.push(r);
      map.set(r.build_id, arr);
    }
    return map;
  }, [reviews]);

  function refreshReviews() {
    if (!buildIds) return;
    fetchReviews(buildIds.split(",")).then(setReviews).catch(() => undefined);
  }

  const topBuilders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of builds) counts.set(b.builder_name, (counts.get(b.builder_name) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [builds]);

  async function download(b: PublicBuild) {
    if (!b.apk_file_path) return;
    setBusyId(b.id);
    const url = await getApkDownloadUrl(b.apk_file_path);
    setBusyId("");
    if (url) window.open(url, "_blank");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        title={L("পাবলিক গ্যালারি", "Public Gallery")}
        sub={L("লগইন ছাড়াই সবাই দেখতে পারবে — কে কী বানিয়েছে, কে কয়টা শেয়ার করেছে, আর প্রতিটা অ্যাপের রিভিউ। ডাউনলোড আর রিভিউ লিখতে সাইন ইন লাগবে। প্রাইভেট বিল্ড এখানে কখনো দেখায় না।", "Everyone can browse without signing in — who built what, how many builds each person shared, and every app's reviews. Downloading and writing reviews need a signed-in account. Private builds never appear here.")}
      />
      <div className="mt-6"><SetupBanner /></div>

      {loading ? (
        <BuildListSkeleton rows={3} />
      ) : builds.length === 0 ? (
        <EmptyState
          title={L("এখনো কোনো পাবলিক বিল্ড নেই", "No public builds yet")}
          hint={L("কেউ তার বিল্ড পাবলিক করলে এখানে দেখা যাবে। নিজের বিল্ড শেয়ার করতে ডাউনলোড পেজে গিয়ে পাবলিক সুইচটা চালু করুন।", "When someone makes a build public it will appear here. To share yours, open the Downloads page and turn on its public switch.")}
        />
      ) : (
        <>
          {topBuilders.length > 0 && (
            <div className="card mt-6 p-3.5 sm:p-4">
              <p className="flex items-center gap-2 font-display text-[13px] font-semibold">
                <Crown size={15} className="text-amber-500" /> {L("কে কয়টা পাবলিক বিল্ড শেয়ার করেছেন", "Who shared how many public builds")}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topBuilders.map(([name, count]) => (
                  <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-accent-500/10 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {name} · <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 space-y-2.5 reveal-list">
            {builds.map((b) => {
              const rs = reviewsByBuild.get(b.id) ?? [];
              const avg = rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
              const open = openId === b.id;
              return (
                <div key={b.id} className="card card-hover p-3.5 sm:p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500 text-white"><Smartphone size={18} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-semibold leading-tight">{b.app_name || L("Android অ্যাপ", "Android App")}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {L("বানিয়েছেন", "Built by")} <strong className="text-slate-600 dark:text-slate-300">{b.builder_name}</strong> · {formatDate(b.created_at)}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                      <Globe size={11} /> {L("পাবলিক", "Public")}
                    </span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>APK · {formatBytes(b.apk_size)}</span>
                    {b.aab_file_path && (<><span aria-hidden>·</span><span>AAB · {formatBytes(b.aab_size)}</span></>)}
                    <span aria-hidden>·</span>
                    <span>v{b.version_name} ({b.version_code}) · {b.build_type}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {signedIn ? (
                      <button className="btn-primary !px-3 !py-1.5 text-[11px]" disabled={busyId === b.id} onClick={() => void download(b)}>
                        {busyId === b.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} {L("APK ডাউনলোড", "Download APK")}
                      </button>
                    ) : (
                      <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("auth")}>
                        <Lock size={13} /> {L("ডাউনলোড করতে সাইন ইন করুন", "Sign in to download")}
                      </button>
                    )}
                    {b.preview_file_path && (
                      <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => onNavigate("preview", b.id)}>
                        <MonitorSmartphone size={13} /> {L("প্রিভিউ", "Preview")}
                      </button>
                    )}
                    <button className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => setOpenId(open ? "" : b.id)} aria-expanded={open}>
                      {rs.length > 0 ? <><Stars value={avg} /> <span>{avg.toFixed(1)} · {rs.length}{L("টি রিভিউ", " reviews")}</span></> : <span>{L("রিভিউ", "Reviews")}</span>}
                      <ChevronDown size={13} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  {open && (
                    <ReviewBox build={b} reviews={rs} signedIn={signedIn} userId={userId} onNavigate={onNavigate} onChanged={refreshReviews} />
                  )}
                  <ReportBuild build={b} signedIn={signedIn} onNavigate={onNavigate} />
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const REPORT_REASONS: { key: string; bn: string; en: string }[] = [
  { key: "malware", bn: "ম্যালওয়্যার / ক্ষতিকর", en: "Malware / harmful" },
  { key: "inappropriate", bn: "অনুপযুক্ত কনটেন্ট", en: "Inappropriate content" },
  { key: "copied", bn: "অন্যের কাজ কপি করা", en: "Copied from someone else" },
  { key: "other", bn: "অন্য কিছু", en: "Something else" },
];

function ReportBuild({ build, signedIn, onNavigate }: { build: PublicBuild; signedIn: boolean; onNavigate: (p: Page) => void }) {
  const [openForm, setOpenForm] = useState(false);
  const [reason, setReason] = useState("malware");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  if (sent) {
    return <p className="mt-2.5 text-[11px] text-emerald-600 dark:text-emerald-300">{L("রিপোর্ট পাঠানো হয়েছে — অ্যাডমিন দেখে ব্যবস্থা নেবেন। ধন্যবাদ!", "Report sent — the admin will review it. Thank you!")}</p>;
  }
  return (
    <div className="mt-2.5">
      {!openForm ? (
        <button type="button" className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-red-500"
          onClick={() => { if (!signedIn) { onNavigate("auth"); return; } setOpenForm(true); }}>
          <Flag size={12} /> {L("রিপোর্ট করুন", "Report")}
        </button>
      ) : (
        <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[.04]">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{L("এই বিল্ডে সমস্যা কী?", "What's wrong with this build?")}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {REPORT_REASONS.map((r) => (
              <button key={r.key} type="button" onClick={() => setReason(r.key)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${reason === r.key ? "bg-accent-500 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-white/[.06] dark:text-slate-300 dark:ring-white/10"}`}>
                {L(r.bn, r.en)}
              </button>
            ))}
          </div>
          {err && <p className="mt-2 text-[11px] text-red-500">{err}</p>}
          <div className="mt-2.5 flex gap-2">
            <button type="button" className="btn-primary !px-3 !py-1.5 text-[11px]" disabled={busy}
              onClick={() => { setBusy(true); setErr(""); void submitBuildReport(build.id, reason).then((ok) => { setBusy(false); if (ok) setSent(true); else setErr(L("রিপোর্ট পাঠানো যায়নি — আবার চেষ্টা করুন।", "Could not send the report — please try again.")); }); }}>
              {busy ? L("পাঠানো হচ্ছে…", "Sending…") : L("রিপোর্ট পাঠান", "Send report")}
            </button>
            <button type="button" className="btn-ghost !px-3 !py-1.5 text-[11px]" onClick={() => setOpenForm(false)}>{L("বাতিল", "Cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
