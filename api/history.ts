import { RANGES, chart, evenOut, okSymbol, parseBars, reply, type RangeId } from "./_lib/market.js";
import { busy } from "./_lib/http.js";

/** GET /api/history?symbol=NVDA&range=1y */
export async function GET(req: Request) {
  const stop = busy(req, "history", 1500); if (stop) return stop;
  const p = new URL(req.url).searchParams;
  const symbol = (p.get("symbol") ?? "").toUpperCase(), range = (p.get("range") ?? "1y") as RangeId;
  if (!okSymbol(symbol) || !Object.hasOwn(RANGES, range)) return reply({ error: "Unknown symbol or range." }, 400);
  try {
    const r = await chart(symbol, range, RANGES[range], range === "1d" || range === "5d" ? 30_000 : 600_000);
    if (!r) return reply({ error: "No history for that symbol." }, 404);
    return reply({ symbol, range, currency: r.meta.currency ?? "USD", bars: evenOut(parseBars(r), r.events?.splits) }, 200, range === "1d" || range === "5d" ? 30 : 900);
  } catch { return reply({ error: "The price source didn't answer." }, 502); }
}
