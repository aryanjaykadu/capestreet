import { okSymbol, reply } from "./_lib/market.js";
import { busy } from "./_lib/http.js";
import { regionNews, symbolNews } from "./_lib/news.js";

/** GET /api/news?region=in or us gives market headlines. GET /api/news?symbol=AAPL gives the ones about one company. */
export async function GET(req: Request) {
  const stop = busy(req, "news", 600); if (stop) return stop;
  const p = new URL(req.url).searchParams, region = p.get("region"), symbol = (p.get("symbol") ?? "").toUpperCase();
  if (region !== "in" && region !== "us" && !okSymbol(symbol)) return reply({ error: "Send a region or a symbol." }, 400);
  try { return reply({ news: await (region === "in" || region === "us" ? regionNews(region) : symbolNews(symbol)) }, 200, 240); } catch { return reply({ error: "The news sources didn't answer." }, 502); }
}
