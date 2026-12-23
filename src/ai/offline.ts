/** Every file name a built script mentions. Big AI workers are left out: they are saved when they are first used. */
export const assetsIn = (code: string) => [...new Set([...code.matchAll(/(?:assets|["'`]\.)\/([\w.-]+\.(?:js|css|woff2))/g)].map((m) => `assets/${m[1]}`))].filter((a) => !/worker/i.test(a));

/** Saves the tabs you haven't opened yet, so all of them work without a connection. */
async function stock() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const cache = await caches.open("cs-assets-1"), seen = new Set<string>();
  let next = [...document.querySelectorAll<HTMLElement>("script[src^='/assets/'], link[href^='/assets/']")].map((e) => (e.getAttribute("src") ?? e.getAttribute("href"))!.slice(1));
  while (next.length) {
    const found: string[] = [];
    for (const a of next) {
      if (seen.has(a)) continue;
      seen.add(a);
      const url = `/${a}`;
      let res = await cache.match(url);
      if (!res) { res = await fetch(url); if (!res.ok || res.headers.get("content-type")?.includes("text/html")) continue; await cache.put(url, res.clone()); }
      if (/\.(js|css)$/.test(a)) found.push(...assetsIn(await res.text()));
    }
    next = found.filter((a) => !seen.has(a));
  }
  const pages = await caches.open("cs-pages-1"), home = await fetch("/");
  if (home.ok) await pages.put("/", home);
}

/** Turns on offline support. Call it in production only. */
export function registerOffline() {
  if (!("serviceWorker" in navigator)) return;
  const go = () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
    .then(() => { setTimeout(() => void stock().catch(() => {}), 4000); }).catch((e) => console.warn("offline", e));
  if (document.readyState === "complete") void go(); else addEventListener("load", go, { once: true });
}
