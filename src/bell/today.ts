import type { PriceBar, Quote } from "../trade/feed";
import { listing, short } from "../trade/symbols";
import { change, money } from "../trade/format";
import { rng } from "../tracks/kit";

/** The Bell: today's real market, turned into a lesson that didn't exist yesterday. Every number on it is fetched or worked out here. */
export type Home = "india" | "us";
const POOL: Record<Home, { index: [string, string]; shares: string[] }> = {
  india: { index: ["^NSEI", "Nifty 50"], shares: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "SBIN.NS", "ITC.NS", "BHARTIARTL.NS", "TITAN.NS", "MARUTI.NS", "TATASTEEL.NS", "ETERNAL.NS", "SUNPHARMA.NS", "ADANIENT.NS", "LT.NS", "INDIGO.NS", "PAYTM.NS", "HAL.NS"] },
  us: { index: ["^GSPC", "S&P 500"], shares: ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "TSLA", "NFLX", "JPM", "V", "DIS", "KO", "NKE", "WMT", "MCD", "AMD", "UBER", "SBUX"] },
};
const ALSO: Record<Home, string[]> = { india: ["USDINR=X", "GC=F"], us: ["GC=F", "CL=F"] };
/** Which symbols today's bell needs. Shares you hold come first, then a different few each day. */
export function bellSymbols(home: Home, day: number, held: string[] = []): string[] { const r = rng(`bell:${home}:${day}`), p = POOL[home]; return [p.index[0], ...new Set([...held.filter((s) => (home === "india" ? s.endsWith(".NS") : !s.includes("."))).slice(0, 3), ...r.mix(p.shares)])].slice(0, 9).concat(ALSO[home]); }
export const indexOf = (home: Home) => POOL[home].index;

export interface Mover { s: string; name: string; ch: number; spark: number[]; price: string; }
export interface Bell {
  day: string; when: string; open: boolean; name: string; ch: number; level: string; spark: number[]; prev: number; thousand: string; sign: string;
  /** How today compares with the past year. */ rare?: { bigger: number; of: number; bins: number[]; at: number; edge: number; band: [number, number] };
  movers: Mover[]; top: number; yours: { q: string; opts: string[]; a: number; why: string }; also: { name: string; ch: number; price: string }[];
  word: { term: string; body: string; skill: string };
}
const nameOf = (s: string) => listing(s)?.n ?? short(s);
/** "so far today", "today" or the weekday, depending on when the last trade happened. */
export function whenOf(at: number, open: boolean, now: number) { const d = new Date(at); return d.toDateString() === new Date(now).toDateString() ? (open ? "so far today" : "today") : now - at < 6 * 86_400_000 ? `on ${d.toLocaleDateString("en-GB", { weekday: "long" })}` : `on ${d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`; }

/** How often the past year had a day at least as big as this one, up or down. */
export function rarity(bars: PriceBar[], ch: number) {
  const moves = bars.slice(1).map((b, i) => (b.c / bars[i].c - 1) * 100).filter((x) => Number.isFinite(x) && Math.abs(x) < 25); if (moves.length < 120) return undefined;
  const size = Math.abs(ch), bigger = moves.filter((x) => Math.abs(x) >= size).length, edge = Math.max(2, Math.min(5, Math.ceil(Math.max(size, [...moves].map(Math.abs).sort((a, b) => a - b)[Math.floor(moves.length * 0.98)]) * 2) / 2)), n = 21, bins = Array<number>(n).fill(0), at = (x: number) => Math.max(0, Math.min(n - 1, Math.floor(((x + edge) / (2 * edge)) * n))); for (const x of moves) bins[at(x)]++;
  // Close enough counts: within a tenth of the year either way.
  return { bigger, of: moves.length, bins, at: at(ch), edge, band: [Math.max(0, bigger - moves.length * 0.1), bigger + moves.length * 0.1] as [number, number] };
}

/** Real events point at different ideas. Nothing here says why prices moved, because nobody can prove that. */
function wordFor(ch: number, rare: Bell["rare"], also: Bell["also"], movers: Mover[], home: Home): Bell["word"] {
  const spread = movers.length ? Math.max(...movers.map((m) => m.ch)) - Math.min(...movers.map((m) => m.ch)) : 0, cur = also.find((x) => /dollar/i.test(x.name));
  if (rare && rare.bigger / rare.of < 0.08) return { term: "Volatility", body: `Days this big are rare: ${rare.bigger} of the last ${rare.of}. Volatility measures how wide the usual range is, so you know a strange day when you see one.`, skill: "risk.var" };
  if (home === "india" && cur && Math.abs(cur.ch) >= 0.35) return { term: "Exchange rate", body: `The dollar moved ${change(cur.ch)} against the rupee. When a rupee buys fewer dollars, anything bought from abroad, like oil, costs more.`, skill: "economy.fx" };
  if (spread > 4) return { term: "Diversify", body: `The best and worst of these shares were ${spread.toFixed(1)} points apart on the same day. Owning many means no single one decides how you do.`, skill: "money.index" };
  if (Math.abs(ch) < 0.25) return { term: "Noise", body: "Most days, prices wobble and it means very little. Checking every hour mostly shows you the wobble.", skill: "money.behave" };
  return ch > 0 ? { term: "Compounding", body: "A gain on top of yesterday's gain grows on itself. It's slow every day and enormous over thirty years.", skill: "money.compound" } : { term: "Drawdown", body: "The drop from the highest point so far. After losing 10%, you need a gain of 11.1% just to get back.", skill: "risk.drawdown" };
}

export function ring(home: Home, quotes: Quote[], bars: PriceBar[], day: number, now = Date.now()): Bell | null {
  const by = new Map(quotes.filter((q) => q.price > 0 && q.prevClose > 0 && !q.split).map((q) => [q.symbol, q])), [sym, name] = POOL[home].index, ix = by.get(sym); if (!ix) return null;
  const pct = (q: Quote) => (q.price / q.prevClose - 1) * 100, r = rng(`bell:${home}:${day}:cards`), extra = new Set(ALSO[home]), movers = [...by.values()].filter((q) => q.symbol !== sym && !extra.has(q.symbol) && Math.abs(pct(q)) < 40).map((q): Mover => ({ s: q.symbol, name: nameOf(q.symbol), ch: pct(q), spark: q.spark ?? [], price: money(q.price, q.currency) })); if (movers.length < 4) return null;
  // Four shares where one clearly moved the most, so the answer is never a coin toss.
  const big = [...movers].sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch)), lead = big[0], rest = big.slice(1).filter((m) => Math.abs(lead.ch) - Math.abs(m.ch) >= 0.15), four = r.mix([lead, ...r.mix(rest.length >= 3 ? rest : big.slice(1)).slice(0, 3)]);
  const own = by.get(four.find((m) => m !== lead && Math.abs(m.ch) > 0.05)?.s ?? lead.s)!, n = r.of([5, 10, 20, 25]), gain = n * (own.price - own.prevClose), text = (v: number) => `${v < 0 ? "−" : "+"}${money(Math.abs(v), own.currency)}`, right = text(gain), wrong = [...new Set([text(-gain), text(gain / n), text(gain * 10), text(gain * 1.5)])].filter((x) => x !== right), opts = r.mix([right, ...wrong.slice(0, 3)]);
  const ch = pct(ix), rare = rarity(bars, ch), sign = home === "india" ? "₹" : "$", also = ALSO[home].flatMap((s) => { const q = by.get(s); return q ? [{ name: s === "USDINR=X" ? "The dollar" : nameOf(s).replace(/,.*$/, ""), ch: pct(q), price: money(q.price, q.currency) }] : []; });
  return { day: new Date(now).toLocaleDateString("en-CA"), when: whenOf(ix.at, ix.open !== false, now), open: ix.open !== false, name, ch, level: money(ix.price, ix.currency, true), spark: ix.spark ?? [], prev: ix.prevClose, sign, thousand: `${sign}${(1000 * (1 + ch / 100)).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`, rare, movers: four, top: four.indexOf(lead),
    yours: { q: `You held ${n} shares of ${nameOf(own.symbol)} since the last close. It went from ${money(own.prevClose, own.currency)} to ${money(own.price, own.currency)}. What did that do to you?`, opts, a: opts.indexOf(right), why: `${n} × (${money(own.price, own.currency)} − ${money(own.prevClose, own.currency)}) = ${right}. It's only real once you sell.` }, also, word: wordFor(ch, rare, also, four, home) };
}
