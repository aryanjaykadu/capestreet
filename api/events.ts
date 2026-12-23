import { findEvents, okSymbol, reply } from "./_lib/market.js";

/** GET /api/events?symbol=TCS.NS lists the past year's dividends and share splits. */
export async function GET(req: Request) {
  const symbol = (new URL(req.url).searchParams.get("symbol") ?? "").toUpperCase();
  if (!okSymbol(symbol)) return reply({ error: "Unknown symbol." }, 400);
  try { return reply({ events: await findEvents(symbol) }, 200, 3600); } catch { return reply({ error: "The price source didn't answer." }, 502); }
}
