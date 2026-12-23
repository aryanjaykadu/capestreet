import type { PriceBar, Quote } from "../trade/feed";

/** The Call: say how likely a real price move is, then let real prices settle it. */
export interface Call {
  id: string; sym: string; name: string; cur: string;
  /** The price when the call was made, and when that was. */
  base: number; at: number;
  /** How likely they said "higher" was, 0.01 to 0.99. */
  p: number;
  /** Crypto settles at this moment. */
  due?: number;
  /** Shares and indexes settle at a close: on this UTC day, or the first one after it. */
  day?: number; after?: boolean;
  /** How often it rose on a day over the past year. */
  rate?: number;
  end?: number; score?: number; void?: true;
}
const DAY = 86_400_000, HOUR = 3_600_000;
export const utcDay = (t: number) => Math.floor(t / DAY);

const POOL = [
  [["BTC-USD", "Bitcoin"], ["ETH-USD", "Ethereum"], ["SOL-USD", "Solana"]],
  [["^GSPC", "The S&P 500"], ["^NSEI", "The Nifty 50"], ["^IXIC", "The Nasdaq"]],
  [["NVDA", "Nvidia"], ["RELIANCE.NS", "Reliance"], ["AAPL", "Apple"], ["TSLA", "Tesla"], ["TCS.NS", "TCS"]],
] as const;
/** One coin, one index and one share each day, the same for everyone. */
export const todaysThree = (day: number) => POOL.map((g) => { const [sym, name] = g[day % g.length]; return { sym, name }; });

export function makeCall(sym: string, name: string, q: Quote, p: number, now: number): Call {
  const base = { id: `${utcDay(now)}:${sym}`, sym, name, cur: q.currency, base: q.price, at: now, p: Math.min(0.99, Math.max(0.01, p)) };
  // While a market is open the call settles at today's close. Once it has shut, at the next one.
  return sym.endsWith("-USD") ? { ...base, due: now + DAY } : { ...base, day: utcDay(q.at), after: q.open === false };
}

/** 100 is certain and right, 0 is certain and wrong, and always saying 50% scores 75. It's one minus the Brier score. */
export const scoreOf = (p: number, up: boolean) => Math.round(100 * (1 - (p - (up ? 1 : 0)) ** 2));
export const COIN = 75;

/** The settling price, or null while it isn't known yet. */
export function endPrice(c: Call, bars: PriceBar[], q: Quote | undefined): number | null {
  if (c.due) {
    const step = bars.length > 1 ? Math.min(...bars.slice(1, 40).map((b, i) => b.t - bars[i].t)) * 1000 : HOUR;
    const b = bars.find((x) => x.t * 1000 >= c.due!);
    // A gap this long means the price at the right moment was never seen.
    return b && b.t * 1000 - c.due <= step * 2 ? b.o : null;
  }
  const hits = (d: number) => (c.after ? d > c.day! : d >= c.day!), b = bars.find((x) => hits(utcDay(x.t * 1000)));
  if (q && q.open === false && hits(utcDay(q.at)) && (!b || utcDay(b.t * 1000) === utcDay(q.at))) return q.price;
  return b && bars.some((x) => utcDay(x.t * 1000) > utcDay(b.t * 1000)) ? b.c : null;
}
export function settleCall(c: Call, end: number | null, now: number): Call {
  if (c.end !== undefined || c.void) return c;
  if (end !== null) return { ...c, end, score: scoreOf(c.p, end > c.base) };
  return now - c.at > 30 * DAY ? { ...c, void: true } : c;
}
export const waiting = (c: Call) => c.end === undefined && !c.void;

/** Share of days that closed higher than the day before. */
export function upRate(bars: PriceBar[]): number | undefined {
  if (bars.length < 60) return undefined;
  return bars.slice(1).filter((b, i) => b.c > bars[i].c).length / (bars.length - 1);
}

export function record(calls: Call[]) {
  const done = calls.filter((c) => c.score !== undefined), n = done.length, mean = (f: (c: Call) => number) => (n ? done.reduce((t, c) => t + f(c), 0) / n : 0);
  const leaned = done.filter((c) => Math.abs(c.p - 0.5) >= 0.05), hits = leaned.filter((c) => c.end! > c.base === c.p > 0.5).length;
  return { n, score: Math.round(mean((c) => c.score!)), /** How sure they were on average, against how often they were right. */ sure: leaned.length ? leaned.reduce((t, c) => t + Math.max(c.p, 1 - c.p), 0) / leaned.length : 0, hit: leaned.length ? hits / leaned.length : 0, leaned: leaned.length };
}
export function reading(r: ReturnType<typeof record>): string {
  const left = 5 - r.n;
  if (left > 0) return `${left} more settled ${left === 1 ? "call" : "calls"} and your record starts to mean something.`;
  const gap = r.sure - r.hit, pc = (v: number) => `${Math.round(v * 100)}%`;
  if (r.leaned >= 4 && gap > 0.1) return `You're ${pc(r.sure)} sure on average and right ${pc(r.hit)} of the time. Slide closer to the middle.`;
  if (r.score > COIN) return r.n < 50 ? "You're beating the coin. It takes about 50 calls to rule out luck." : "You're beating the coin, and by now it probably isn't luck.";
  return "A coin that always says 50% is level with you or ahead. One-day moves are that hard to call.";
}
export const feel = (p: number) => { const s = Math.max(p, 1 - p), way = p >= 0.5 ? "higher" : "lower"; return s < 0.53 ? "Could go either way" : s < 0.65 ? `Leaning ${way}` : s < 0.8 ? `Probably ${way}` : s < 0.93 ? `Very likely ${way}` : `Almost certainly ${way}`; };
/** When a call will settle, in plain words. */
export function settles(c: Pick<Call, "due" | "after" | "day">, now: number): string {
  if (c.due) { const h = Math.round((c.due - now) / HOUR); return h > 1 ? `in ${h} hours` : c.due > now ? "within the hour" : "as soon as the price is in"; }
  if (utcDay(now) > c.day! + 4) return "as soon as the price is in";
  return c.after ? "at the next close" : utcDay(now) === c.day ? "at today's close" : "as soon as the close is in";
}
