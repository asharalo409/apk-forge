/* APK Forge — live preview service worker.
   Serves a built app's web files under /preview/<buildId>/... straight from
   Cache Storage (filled by the Preview page from the preview ZIP), so the
   app runs inside APK Forge without installing the APK. Requests outside
   /preview/ are never touched. Absolute asset paths in the app's HTML/CSS
   ("/assets/...") are rewritten into the preview prefix on the fly. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const match = url.pathname.match(/^\/preview\/([A-Za-z0-9-]+)\/(.*)$/);
  if (!match) return;
  event.respondWith(servePreview(match[1], decodeURIComponent(match[2])));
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
