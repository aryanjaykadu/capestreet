/* Cape Street offline support.
   Pages always come from the network first, so a new release shows up on the next load.
   Built files have a hash in their name and never change, so they can be served from this device. */
importScripts("/widgets/worker.js");
const PAGES = "cs-pages-1", ASSETS = "cs-assets-1", TOOLS = "cs-tools-1";
const KEEP = [PAGES, ASSETS, TOOLS, DESK];
const ASSET_LIMIT = 220;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("cs-") && !KEEP.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

/** Keeps a copy for later. A full disk must never stop a page that did load, so a failed copy is only skipped. */
const put = async (name, req, res) => { try { const c = await caches.open(name); await c.put(req, res); return c; } catch { return null; } };
const isPage = (res) => (res.headers.get("content-type") || "").includes("text/html");

/** Network first, with a short wait on bad connections, then the last page that worked. */
async function page(req) {
  try {
    const res = await fetch(req, { signal: AbortSignal.timeout(6000) });
    if (res.ok && isPage(res)) await put(PAGES, "/", res.clone());
    return res;
  } catch {
    return (await caches.match("/", { cacheName: PAGES, ignoreVary: true })) || Response.error();
  }
}
async function hashed(req) {
  const hit = await caches.match(req, { cacheName: ASSETS, ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  // A missing file on a single-page host can come back as HTML. Never store that as code.
  if (res.ok && !isPage(res)) {
    const c = await put(ASSETS, req, res.clone()), keys = c ? await c.keys() : [];
    for (const k of keys.slice(0, Math.max(0, keys.length - ASSET_LIMIT))) await c.delete(k);
  }
  return res;
}
async function fresh(req) {
  try { const res = await fetch(req); if (res.ok) await put(ASSETS, req, res.clone()); return res; }
  catch { return (await caches.match(req, { cacheName: ASSETS, ignoreVary: true })) || Response.error(); }
}
/** Versioned runtime files for the face, meaning and language models. */
async function tool(req) {
  const hit = await caches.match(req.url, { cacheName: TOOLS, ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200 && !isPage(res)) await put(TOOLS, req.url, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== "GET" || req.headers.has("range")) return;
  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/api/")) return;
    if (req.mode === "navigate") return e.respondWith(page(req));
    if (url.pathname.startsWith("/judge/")) return e.respondWith(tool(req));
    return e.respondWith(url.pathname.startsWith("/assets/") ? hashed(req) : fresh(req));
  }
  if ((url.hostname === "cdn.jsdelivr.net" && /@\d+\.\d+/.test(url.pathname)) || (url.hostname === "storage.googleapis.com" && url.pathname.startsWith("/mediapipe-models/"))) e.respondWith(tool(req));
});
