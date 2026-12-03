import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, LifeBuoy, Loader2, MessagesSquare, Reply, Send, Trash2, X } from "lucide-react";
import ChatImage from "../components/ChatImage";
import { useAuth } from "../lib/auth";
import { addSupportReply, deleteSupportReply, fetchMySupportMessages, fetchSupportReplies, markSupportRead, sendSupportMessage } from "../lib/data";
import Ticks from "../components/Ticks";
import type { SupportMessage, SupportReply } from "../lib/types";
import { formatDate } from "../lib/types";
import { PageHeader, SetupBanner } from "../components/ui";
import { L } from "../lib/lang";

/**
 * Help page: wherever a user gets stuck, they can write to the admin
 * directly from here and attach one screenshot. The message lands in the
 * admin dashboard inbox, rings the admin's notification bell, and (once
 * the support-notify function is configured) also arrives by email.
 * Guests can send too — sign-in problems are help requests as well.
 */
export default function Help() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.display_name || "");
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [mine, setMine] = useState<SupportMessage[]>([]);
  const [threads, setThreads] = useState<Record<string, SupportReply[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [chatBusy, setChatBusy] = useState("");

  useEffect(() => {
    if (!user) { setMine([]); setThreads({}); return; }
    void (async () => {
      const list = await fetchMySupportMessages(user.id);
      setMine(list);
      setThreads(await fetchSupportReplies(list.map((m) => m.id)));
      void markSupportRead(list.map((m) => m.id), "user");
    })();
  }, [user, sent]);

  const [chatImgs, setChatImgs] = useState<Record<string, { file: File; preview: string }>>({});

  function pickChatImage(m: SupportMessage, f: File | null) {
    if (!f) { setChatImgs((prev) => { const n = { ...prev }; delete n[m.id]; return n; }); return; }
    if (!f.type.startsWith("image/") || f.size > 5 * 1024 * 1024) return;
    setChatImgs((prev) => ({ ...prev, [m.id]: { file: f, preview: URL.createObjectURL(f) } }));
  }

  async function sendFollowUp(m: SupportMessage) {
    const text = (drafts[m.id] ?? "").trim();
    const img = chatImgs[m.id]?.file ?? null;
    if (!user || (text.length < 2 && !img) || chatBusy) return;
    setChatBusy(m.id);
    const r = await addSupportReply({ messageId: m.id, senderId: user.id, isAdmin: false, body: text, image: img });
    setChatBusy("");
    if (r) {
      setThreads((prev) => ({ ...prev, [m.id]: [...(prev[m.id] ?? []), r] }));
      setDrafts((prev) => ({ ...prev, [m.id]: "" }));
      pickChatImage(m, null);
    }
  }

  async function removeMine(m: SupportMessage, r: SupportReply) {
    if (await deleteSupportReply(r.id)) {
      setThreads((prev) => ({ ...prev, [m.id]: (prev[m.id] ?? []).filter((x) => x.id !== r.id) }));
    }
  }

  function pickImage(f: File | null) {
    setError("");
    if (!f) { setImage(null); setPreview(""); return; }
    if (!f.type.startsWith("image/")) { setError(L("শুধু ছবি (স্ক্রিনশট) দেওয়া যাবে।", "Only an image (screenshot) can be attached.")); return; }
    if (f.size > 5 * 1024 * 1024) { setError(L("ছবিটা ৫ MB-এর বেশি বড় — ছোট স্ক্রিনশট দিন।", "The image is over 5 MB — please use a smaller screenshot.")); return; }
    setImage(f);
    setPreview(URL.createObjectURL(f));
  }

  async function submit() {
    setError("");
    if (!user && !name.trim()) { setError(L("আপনার নামটা লিখুন, যাতে অ্যাডমিন চিনতে পারেন।", "Please write your name so the admin knows who you are.")); return; }
    if (message.trim().length < 5) { setError(L("সমস্যাটা একটু বিস্তারিত লিখুন (কমপক্ষে কয়েকটা শব্দ)।", "Please describe the problem in a few words.")); return; }
    setBusy(true);
    try {
      await sendSupportMessage({
        userId: user?.id ?? null,
        name: name.trim() || profile?.display_name || user?.email || "",
        message: message.trim(),
        image,
      });
      setSent(true);
      setMessage("");
      pickImage(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : L("পাঠানো যায়নি, আবার চেষ্টা করুন।", "Could not send, please try again."));
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        title={L("সাহায্য", "Help & Support")}
        sub={L("কোথাও আটকে গেলে এখান থেকে সরাসরি অ্যাডমিনকে লিখুন — স্ক্রিনশটও জুড়ে দিতে পারবেন। বার্তা অ্যাডমিনের ড্যাশবোর্ডে আর ইমেইলে পৌঁছে যাবে।", "Stuck somewhere? Write to the admin directly from here — you can attach a screenshot too. The message reaches the admin's dashboard and email.")}
      />
      <div className="mt-6"><SetupBanner /></div>

      {sent ? (
        <div className="card mt-6 p-6 text-center">
          <CheckCircle2 size={40} className="mx-auto text-emerald-500" />
          <p className="mt-3 font-display text-lg font-bold">{L("বার্তা পৌঁছেছে!", "Message sent!")}</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {L("ধন্যবাদ! অ্যাডমিন আপনার বার্তা পেয়েছেন — ড্যাশবোর্ডে আর ইমেইলে। সমাধান হলে তিনি ব্যবস্থা নেবেন। আরেকটা সমস্যা থাকলে আবার লিখতে পারেন।", "Thank you! The admin has received your message — in the dashboard and by email. If you have another problem, you can write again.")}
          </p>
          <button className="btn-ghost mt-4 !px-4 !py-2 text-xs" onClick={() => setSent(false)}>
            {L("আরেকটা বার্তা লিখুন", "Write another message")}
          </button>
        </div>
      ) : (
        <div className="card mt-6 p-5 sm:p-6">
          <p className="flex items-center gap-2.5 font-display text-sm font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-glow"><LifeBuoy size={17} /></span>
            {L("অ্যাডমিনকে বার্তা পাঠান", "Message the admin")}
          </p>

          {!user && (
            <div className="mt-4">
              <label className="label" htmlFor="help-name">{L("আপনার নাম", "Your name")}</label>
              <input id="help-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L("যেমন: মো. রফিকুল ইসলাম", "e.g. Md. Rafiqul Islam")} />
            </div>
          )}

          <div className="mt-4">
            <label className="label" htmlFor="help-msg">{L("কোথায় আটকেছেন? কী হয়েছে?", "Where are you stuck? What happened?")}</label>
            <textarea id="help-msg" className="input min-h-[110px]" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000}
              placeholder={L("যেমন: ZIP আপলোডের পর বিল্ড শুরু হচ্ছে না, ৫ মিনিট ধরে একই জায়গায় আটকে আছে…", "e.g. After uploading the ZIP the build never starts, it has been stuck for 5 minutes…")} />
          </div>

          <div className="mt-4">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0] ?? null)} />
            {preview ? (
              <div className="relative w-fit">
                <img src={preview} alt={L("স্ক্রিনশট", "Screenshot")} className="max-h-44 rounded-xl border border-slate-200 object-contain dark:border-white/10" />
                <button className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow" onClick={() => pickImage(null)} aria-label={L("ছবি সরান", "Remove image")}>
                  <X size={13} />
                </button>
              </div>
            ) : (
              <button className="btn-ghost !px-3.5 !py-2 text-xs" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={15} /> {L("স্ক্রিনশট জুড়ুন (ঐচ্ছিক)", "Attach a screenshot (optional)")}
              </button>
            )}
            <p className="mt-1.5 text-[11px] text-slate-400">{L("স্ক্রিনশট দিলে সমস্যাটা বুঝতে আর সমাধান করতে অনেক সুবিধা হয়। সর্বোচ্চ ৫ MB।", "A screenshot makes the problem much easier to understand and fix. Max 5 MB.")}</p>
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">{error}</p>}

          <button className="btn-primary mt-5 w-full !py-3 text-sm" disabled={busy} onClick={() => void submit()}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {L("বার্তা পাঠান", "Send message")}
          </button>
          {!user && (
            <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">{L("অতিথি হিসেবে পাঠালে অ্যাডমিন বার্তা পাবেন, তবে উত্তর এই পেজে দেখা যাবে না। উত্তর পেতে সাইন ইন করে পাঠান।", "As a guest the admin receives your message, but the reply cannot be shown here. Sign in before sending to see the reply on this page.")}</p>
          )}
        </div>
      )}

      {user && mine.length > 0 && (
        <div className="card mt-6 p-5 sm:p-6">
          <p className="flex items-center gap-2.5 font-display text-sm font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-accent-600 text-white shadow-glow"><MessagesSquare size={17} /></span>
            {L("আমার বার্তা ও অ্যাডমিনের সঙ্গে চ্যাট", "My messages & chat with the admin")}
          </p>
          <ul className="mt-4 space-y-3">
            {mine.map((m) => (
              <li key={m.id} className="rounded-2xl border border-slate-200/80 p-3.5 dark:border-white/[.06]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                  <span className="text-slate-400">{formatDate(m.created_at)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${m.status === "open" ? "bg-amber-500/15 text-amber-600 dark:text-amber-300" : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"}`}>
                    {m.status === "open" ? L("উত্তরের অপেক্ষায়", "Awaiting reply") : L("সমাধান হয়েছে", "Resolved")}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{m.message}</p>
                <p className="mt-1 text-[10px] font-semibold text-slate-400">
                  {m.admin_last_read_at && m.admin_last_read_at >= m.created_at
                    ? <>{L("অ্যাডমিন দেখেছেন", "Seen by the admin")}<Ticks seen /></>
                    : <>{L("পাঠানো হয়েছে", "Sent")}<Ticks seen={false} /></>}
                </p>
                {(threads[m.id] ?? []).length > 0 ? (
                  <div className="mt-2.5 space-y-1.5">
                    {(threads[m.id] ?? []).map((r) => (
                      <div key={r.id} className={`group flex items-start gap-1.5 ${!r.is_admin ? "flex-row-reverse" : ""}`}>
                        <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${r.is_admin ? "rounded-bl-md bg-slate-500/[.07] dark:bg-white/[.06]" : "rounded-br-md bg-accent-500/12 dark:bg-accent-500/15"}`}>
                          <p className="text-[10px] font-bold text-slate-400">{r.is_admin ? L("অ্যাডমিন", "Admin") : L("আপনি", "You")} · {formatDate(r.created_at)}{!r.is_admin && <Ticks seen={Boolean(m.admin_last_read_at && m.admin_last_read_at >= r.created_at)} />}</p>
                          {r.body && <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{r.body}</p>}
                          {r.image_path && <ChatImage path={r.image_path} />}
                        </div>
                        {!r.is_admin && (
                          <button className="mt-1 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:!text-red-500 dark:text-slate-600" onClick={() => void removeMine(m, r)} aria-label={L("এই কথাটি মুছুন", "Delete this message")}>
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-slate-400">{L("অ্যাডমিন এখনো উত্তর দেননি — দিলে এখানেই চ্যাট শুরু হবে।", "The admin has not replied yet — the chat will start right here.")}</p>
                )}
                {chatImgs[m.id] && (
                  <div className="relative mt-2.5 w-fit">
                    <img src={chatImgs[m.id].preview} alt={L("ছবি", "Image")} className="max-h-28 rounded-xl border border-slate-200 object-contain dark:border-white/10" />
                    <button className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow" onClick={() => pickChatImage(m, null)} aria-label={L("ছবি সরান", "Remove image")}><X size={13} /></button>
                  </div>
                )}
                <div className="mt-2.5 flex items-end gap-2">
                  <label className="btn-ghost shrink-0 cursor-pointer !px-2.5 !py-2 text-[11px]" aria-label={L("ছবি জুড়ুন", "Attach image")}>
                    <ImagePlus size={14} />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { pickChatImage(m, e.target.files?.[0] ?? null); e.target.value = ""; }} />
                  </label>
                  <textarea
                    className="input min-h-[38px] flex-1 !py-2 text-[13px]"
                    rows={1}
                    maxLength={2000}
                    value={drafts[m.id] ?? ""}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    placeholder={L("আরও কিছু বলুন…", "Say more…")}
                  />
                  <button className="btn-primary shrink-0 !px-3.5 !py-2 text-[11px]" disabled={chatBusy === m.id || ((drafts[m.id] ?? "").trim().length < 2 && !chatImgs[m.id])} onClick={() => void sendFollowUp(m)}>
                    {chatBusy === m.id ? <Loader2 size={13} className="animate-spin" /> : <Reply size={13} />} {L("পাঠান", "Send")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
