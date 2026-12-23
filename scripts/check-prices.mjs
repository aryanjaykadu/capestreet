// Asks the live site for every listed share, fund, index, currency and commodity, and fails if any has no price or an old one.
// GitHub runs this every weekday, so a company that changes its symbol is noticed the same day.
import { createServer } from "vite";
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error", cacheDir: "node_modules/.vite-scripts", optimizeDeps: { noDiscovery: true, include: [] } }), { LISTINGS } = await vite.ssrLoadModule("/src/trade/symbols.ts"); await vite.close();
const all = [...new Set(LISTINGS.map((l) => l.s))].filter((s) => !/-USD$/.test(s)), got = new Map(), site = process.env.SITE ?? "https://capestreet.vercel.app";
for (let i = 0; i < all.length; i += 100) { const r = await fetch(`${site}/api/quotes?symbols=${encodeURIComponent(all.slice(i, i + 100).join(","))}`); if (!r.ok) throw new Error(`The site answered ${r.status}`); for (const q of (await r.json()).quotes) got.set(q.symbol, q); }
const gone = all.filter((s) => !got.has(s)), old = all.filter((s) => got.has(s) && Date.now() - got.get(s).at > 6 * 864e5);
console.log(`${got.size} of ${all.length} have a price.`); if (gone.length) console.log("No price:", gone.join(", ")); if (old.length) console.log("Older than six days:", old.join(", ")); process.exit(gone.length + old.length ? 1 : 0);
