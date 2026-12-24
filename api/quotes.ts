import { okSymbol, reply, sparkQuotes } from "./_lib/market.js";
import { busy } from "./_lib/http.js";

/** GET /api/quotes?symbols=AAPL,RELIANCE.NS returns the prices it could read and names the ones it couldn't. */
export async function GET(req: Request) {
  const stop = busy(req, "quotes", 3000); if (stop) return stop;
  const asked = (new URL(req.url).searchParams.get("symbols") ?? "").toUpperCase().split(",").map((s) => s.trim()).filter(Boolean);
  const symbols = [...new Set(asked)];
  if (!symbols.length || symbols.length > 240 || !symbols.every(okSymbol)) return reply({ error: "Send 1 to 240 valid symbols." }, 400);
  const quotes = await sparkQuotes(symbols), got = new Set(quotes.map((q) => q.symbol)), missing = symbols.filter((s) => !got.has(s));
  if (!quotes.length) return reply({ error: "The price source didn't answer.", quotes, missing }, 502);
  return reply({ quotes, missing }, 200, 12);
}
