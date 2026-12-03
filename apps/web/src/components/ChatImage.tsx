import { useEffect, useState } from "react";
import { getSupportImageUrl } from "../lib/data";
import { L } from "../lib/lang";

/** A chat image inside a support thread: the file lives in the private
 *  support-images bucket, so it is shown through a short-lived signed URL. */
export default function ChatImage({ path }: { path: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    void getSupportImageUrl(path).then((u) => { if (live && u) setUrl(u); });
    return () => { live = false; };
  }, [path]);
  if (!url) return <p className="mt-1 text-[11px] text-slate-400">{L("ছবি লোড হচ্ছে…", "Loading image…")}</p>;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt={L("চ্যাটের ছবি", "Chat image")} className="mt-1 max-h-44 rounded-xl border border-slate-200 object-contain dark:border-white/10" />
    </a>
  );
}
