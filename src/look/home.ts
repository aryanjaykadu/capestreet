/** Where the real Cape Street lives. After getting your own domain, put it in VITE_HOME or this note shows there too. */
const REAL = "https://capestreet.vercel.app";
export function isHome(at: Pick<Location, "protocol" | "hostname">, own = ""): boolean {
  if (!/^https?:$/.test(at.protocol)) return true; // the iPhone app
  const h = at.hostname.toLowerCase(), mine = own.toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  return h === "localhost" || h.endsWith(".localhost") || /^(127|10|192\.168)\.[\d.]+$/.test(h) || h === "[::1]" || /^capestreet(-[a-z0-9-]+)?\.vercel\.app$/.test(h) || mine.some((x) => h === x || h.endsWith(`.${x}`));
}
/** A copy put up somewhere else tells its visitors where the real one is. It only shows a note, so a mistake here can't lock anyone out. */
export function markCopies() {
  if (isHome(location, import.meta.env.VITE_HOME as string | undefined)) return;
  const a = document.createElement("a"); a.href = REAL; a.className = "copied"; a.textContent = "This is a copy. Open the real Cape Street."; document.body.append(a);
}
