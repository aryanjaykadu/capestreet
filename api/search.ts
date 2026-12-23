import { findHits, reply } from "./_lib/market.js";

/** GET /api/search?q=tata finds shares, funds, indexes and currencies on any exchange. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
  if (q.length < 2) return reply({ error: "Send at least two letters." }, 400);
  try { return reply({ hits: await findHits(q) }, 200, 3600); } catch { return reply({ error: "The search source didn't answer." }, 502); }
}
