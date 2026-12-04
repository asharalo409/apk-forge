/* APK Forge — live preview service worker.
   Serves a built app's web files under /preview/<buildId>/... straight from
   Cache Storage (filled by the Preview page from the preview ZIP), so the
   app runs inside APK Forge without installing the APK. Requests outside
   /preview/ are never touched. Absolute asset paths in the app's HTML/CSS
   ("/assets/...") are rewritten into the preview prefix on the fly. */

/* The SAME worker also carries the PWA app cache (audit 5.6): one scope
   can only have one registration, so app caching lives here rather than in
   a second worker that would replace this one. App caches are named
   "apkforge-app-*"; preview caches are "app-preview-*" and are never
   touched by the app-cache cleanup. */
/* v2 (2026-12-04): v1 stored EVERY page's HTML under the "/" key, so the
   offline shell for the home page became whichever page was visited last
   (users landed on Tools instead of Home). v2 caches each page under its
   own URL; bumping the name makes activate delete the poisoned v1 cache. */
const APP_CACHE = "apkforge-app-v2";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icon.svg"])).catch(() => undefined).then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("apkforge-app-") && k !== APP_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* Build-finished system notifications (audit 3.3): tapping one focuses the
   app (or opens it) on the build's console page. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("navigate" in w) { void w.navigate(target); return w.focus(); }
      }
      return self.clients.openWindow(target);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const match = url.pathname.match(/^\/preview\/([A-Za-z0-9-]+)\/(.*)$/);
  if (match) {
    event.respondWith(servePreview(match[1], decodeURIComponent(match[2])));
    return;
  }
  // ---- PWA app cache (everything below never touches /preview/<id>/...) ----
  if (event.request.method !== "GET") return;
  if (url.pathname.startsWith("/assets/")) {
    // Hashed build assets: cache-first (immutable by name).
    event.respondWith(
      caches.match(event.request).then((hit) => hit || fetch(event.request).then((res) => {
        const copy = res.clone();
        void caches.open(APP_CACHE).then((c) => c.put(event.request, copy));
        return res;
      })),
    );
    return;
  }
  if (event.request.mode === "navigate") {
    // Pages: network-first so new deploys land at once; each page is cached
    // under its OWN URL and the offline fallback serves that page (or the
    // home shell) — never some other page stored under "/".
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          void caches.open(APP_CACHE).then((c) => c.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request).then((hit) => hit || caches.match("/"))),
    );
  }
});

async function servePreview(id, path) {
  const cacheName = await findCache(id);
  if (!cacheName) return new Response("Preview is not loaded yet.", { status: 404 });
  const cache = await caches.open(cacheName);
  let key = path === "" ? "index.html" : path;
  let res = await cache.match("/__preview__/" + key);
  if (!res && !/\.[A-Za-z0-9]{1,8}$/.test(key)) {
    // SPA route — fall back to the app's index.html.
    key = "index.html";
    res = await cache.match("/__preview__/index.html");
  }
  if (!res) return new Response("Preview file not found: " + key, { status: 404 });
  if (key.endsWith(".html")) return rewriteHtml(id, res);
  if (key.endsWith(".css")) return rewriteCss(id, res);
  return res;
}

async function findCache(id) {
  const names = await caches.keys();
  return names.find((n) => n.startsWith("app-preview-" + id)) || null;
}

async function rewriteHtml(id, res) {
  let html = await res.text();
  const prefix = "/preview/" + id + "/";
  html = html
    .replace(/(src|href)="\/(?!preview\/)/g, "$1=\"" + prefix)
    .replace(/(src|href)='\/(?!preview\/)/g, "$1='" + prefix)
    .replace(/url\(\s*"\/(?!preview\/)/g, "url(\"" + prefix)
    .replace(/url\(\s*'\/(?!preview\/)/g, "url('" + prefix)
    .replace(/url\(\s*\/(?!preview\/)/g, "url(" + prefix);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function rewriteCss(id, res) {
  let css = await res.text();
  const prefix = "/preview/" + id + "/";
  css = css
    .replace(/url\(\s*"\/(?!preview\/)/g, "url(\"" + prefix)
    .replace(/url\(\s*'\/(?!preview\/)/g, "url('" + prefix)
    .replace(/url\(\s*\/(?!preview\/)/g, "url(" + prefix);
  return new Response(css, { headers: { "Content-Type": "text/css; charset=utf-8" } });
}
