import { SPANS, closes, okSymbol, reply } from "./_lib/market.js";
import { busy } from "./_lib/http.js";
import { glance, type Period } from "../src/trade/glance.js";

/** GET /api/glance?symbols=TCS.NS,AAPL&range=1y sums up what each price did over a period: 5d, 1mo, 6mo, 1y or 5y. With &full=1, up to five symbols come with every daily close. */
export async function GET(req: Request) {
  const stop = busy(req, "glance", 1500); if (stop) return stop;
  const p = new URL(req.url).searchParams, range = (p.get("range") ?? "1y") as Period, full = p.get("full") === "1";
  const symbols = [...new Set((p.get("symbols") ?? "").toUpperCase().split(",").map((s) => s.trim()).filter(Boolean))], most = full ? 5 : 40;
  if (!symbols.length || symbols.length > most || !symbols.every(okSymbol) || !Object.hasOwn(SPANS, range)) return reply({ error: `Send 1 to ${most} valid symbols and a range of 5d, 1mo, 6mo, 1y or 5y.` }, 400);
  const now = Date.now() / 1000, { got, shaky } = await closes(symbols, range);
  const glances = symbols.flatMap((s) => { const c = got.get(s), g = c && glance(c.days, { symbol: s, currency: c.currency, line: c.line, period: range, now }); return g ? [{ ...g, ...(full ? { line: [], days: c.days } : {}) }] : []; });
  const has = new Set(glances.map((g) => g.symbol)), missing = symbols.filter((s) => !has.has(s));
  if (!glances.length) return reply({ error: shaky ? "The price source didn't answer." : "No prices for those symbols.", range, glances, missing }, shaky ? 502 : 404);
  return reply({ range, glances, missing }, 200, shaky ? 60 : SPANS[range].keep / 1000);
}
