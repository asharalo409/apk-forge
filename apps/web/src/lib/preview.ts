import JSZip from "jszip";

/** Previews of OTHER people's apps run on this separate origin (a second
 *  Vercel project from the same repo): it holds no user session, so their
 *  code cannot touch the viewer's APK Forge account, yet the preview
 *  service worker works there exactly like on the main origin. Sandboxed
 *  (opaque-origin) iframes on the main origin escape service-worker
 *  interception entirely — that is why other people's previews showed
 *  Vercel's own 404 (2026-12-03). */
export const PREVIEW_ORIGIN = "https://apk-forge-preview.vercel.app";

/* Live preview preparation: download the build's preview ZIP (the compiled
   web app), unzip it in the browser and store every file in Cache Storage,
   where the preview service worker serves it under /preview/<buildId>/.
   Cached per build + size, so reopening a preview is instant. */

const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  mp4: "video/mp4",
  webm: "video/webm",
  txt: "text/plain; charset=utf-8",
  wasm: "application/wasm",
};

function mimeFor(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return MIME[ext] ?? "application/octet-stream";
}

export async function preparePreview(
  buildId: string,
  size: number | null,
  zipUrl: string,
  onStage: (stage: "download" | "unzip" | "store") => void,
): Promise<string> {
  if (!("serviceWorker" in navigator) || !("caches" in window)) {
    throw new Error("unsupported");
  }
  await navigator.serviceWorker.register("/preview-sw.js");
  await navigator.serviceWorker.ready;
  // First visit in a fresh browser/account: the worker can be ACTIVE yet
  // not yet CONTROLLING this page — an iframe navigation then escapes to
  // the network and Vercel answers its own 404 (seen 2026-12-03 when the
  // owner tested from his second account). Wait for control to arrive.
  if (!navigator.serviceWorker.controller) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 3000);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
    });
  }

  const cacheName = `app-preview-${buildId}-${size ?? 0}`;
  const cache = await caches.open(cacheName);
  const already = await cache.match("/__preview__/index.html");
  if (!already) {
    onStage("download");
    const res = await fetch(zipUrl);
    if (!res.ok) throw new Error("download");
    const blob = await res.blob();
    onStage("unzip");
    const zip = await JSZip.loadAsync(blob);
    onStage("store");
    const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
    for (const name of names) {
      const clean = name.replace(/^\/+/, "");
      const data = await zip.files[name].async("blob");
      await cache.put(
        "/__preview__/" + clean,
        new Response(data, { headers: { "Content-Type": mimeFor(clean) } }),
      );
    }
    if (!(await cache.match("/__preview__/index.html"))) throw new Error("noindex");
  }
  return `/preview/${buildId}/index.html`;
}
