import { findHits, reply } from "./_lib/market.js";
import { busy } from "./_lib/http.js";

/** GET /api/search?q=tata finds shares, funds, indexes and currencies on any exchange. */
export async function GET(req: Request) {
  const stop = busy(req, "search", 1500); if (stop) return stop;
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
  if (q.length < 2) return reply({ error: "Send at least two letters." }, 400);
  try { return reply({ hits: await findHits(q) }, 200, 3600); } catch { return reply({ error: "The search source didn't answer." }, 502); }
}
