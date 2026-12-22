/* Cape Street offline support.
   Pages always come from the network first, so a new release shows up on the next load.
   Built files have a hash in their name and never change, so they can be served from this device. */
const PAGES = "cs-pages-1", ASSETS = "cs-assets-1", TOOLS = "cs-tools-1";
const KEEP = [PAGES, ASSETS, TOOLS];
const ASSET_LIMIT = 220;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("cs-") && !KEEP.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

const put = async (name, req, res) => { const c = await caches.open(name); await c.put(req, res); return c; };

/** Network first, with a short wait on bad connections, then the last page that worked. */
async function page(req) {
  try {
    const res = await fetch(req, { signal: AbortSignal.timeout(6000) });
    if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) await put(PAGES, "/", res.clone());
    return res;
  } catch {
    return (await caches.match("/", { cacheName: PAGES })) || Response.error();
  }
}
async function hashed(req) {
  const hit = await caches.match(req, { cacheName: ASSETS });
  if (hit) return hit;
  const res = await fetch(req);
  // A missing file on a single-page host can come back as HTML. Never store that as code.
  if (res.ok && !(res.headers.get("content-type") || "").includes("text/html")) {
    const c = await put(ASSETS, req, res.clone()), keys = await c.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - ASSET_LIMIT))) await c.delete(k);
  }
  return res;
}
async function fresh(req) {
  try { const res = await fetch(req); if (res.ok) await put(ASSETS, req, res.clone()); return res; }
  catch { return (await caches.match(req, { cacheName: ASSETS })) || Response.error(); }
}
/** Versioned runtime files for the face, meaning and language models. */
async function tool(req) {
  const hit = await caches.match(req.url, { cacheName: TOOLS });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.status === 200) await put(TOOLS, req.url, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== "GET" || req.headers.has("range")) return;
  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/api/")) return;
    if (req.mode === "navigate") return e.respondWith(page(req));
    return e.respondWith(url.pathname.startsWith("/assets/") ? hashed(req) : fresh(req));
  }
  if ((url.hostname === "cdn.jsdelivr.net" && /@\d+\.\d+/.test(url.pathname)) || (url.hostname === "storage.googleapis.com" && url.pathname.startsWith("/mediapipe-models/"))) e.respondWith(tool(req));
});
