import { getHistory, getQuotes, isCrypto } from "../trade/feed";
import { useGame } from "../store";
import { endPrice, settleCall, utcDay, waiting, type Call } from "./engine";

let busy = false;
/** Looks up real prices for calls that should have settled by now. Returns the ones that did. */
export async function settleAll(now = Date.now()): Promise<Call[]> {
  const open = useGame.getState().calls.filter((c) => waiting(c) && (c.due ? c.due <= now : c.after ? utcDay(now) > c.day! : now - c.at > 1_800_000));
  if (!open.length || busy) return [];
  busy = true;
  try {
    const shares = open.filter((c) => !isCrypto(c.sym)), quotes = shares.length ? await getQuotes(shares.map((c) => c.sym)) : [];
    const out = await Promise.all(open.map(async (c) => {
      const near = c.due && now - c.due < 4 * 86_400_000, bars = await getHistory(c.sym, c.due ? (near ? "5d" : "1mo") : "6mo");
      return settleCall(c, endPrice(c, bars, quotes.find((q) => q.symbol === c.sym)), now);
    }));
    const done = out.filter((c) => !waiting(c));
    if (done.length) useGame.getState().closeCalls(done);
    return done.filter((c) => c.score !== undefined);
  } finally { busy = false; }
}
