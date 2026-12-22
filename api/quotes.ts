import { chart, okSymbol, parseQuote, reply, type ApiQuote } from "./_lib/market.js";

/** GET /api/quotes?symbols=AAPL,RELIANCE.NS returns the prices it could read and names the ones it couldn't. */
export async function GET(req: Request) {
  const asked = (new URL(req.url).searchParams.get("symbols") ?? "").toUpperCase().split(",").map((s) => s.trim()).filter(Boolean);
  const symbols = [...new Set(asked)];
  if (!symbols.length || symbols.length > 60 || !symbols.every(okSymbol)) return reply({ error: "Send 1 to 60 valid symbols." }, 400);
  const quotes: ApiQuote[] = [], missing: string[] = [], queue = [...symbols];
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const q = await chart(s, "1d", "5m", 15_000).then((r) => r && parseQuote(r), () => null);
      if (q) quotes.push(q); else missing.push(s);
    }
  }));
  if (!quotes.length) return reply({ error: "The price source didn't answer.", quotes, missing }, 502);
  return reply({ quotes, missing }, 200, 15);
}
