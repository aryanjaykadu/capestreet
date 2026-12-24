/** One made-up company, one price, and everyone's own buying and selling is the only thing that moves it.
 *  Every phone works out the same market from the same few numbers, so nobody has to send prices around. That only holds while the sums use + − × ÷, which every browser does identically. */

/** How somebody trades, as five numbers from 0 to 100. A Shadow is nothing more than this. */
export interface Habit { /** Buys because it's already going up. */ chase: number; /** How long they let a winner run before taking it. */ hold: number; /** How small a fall makes them sell. */ panic: number; /** Does what the crowd is doing. */ herd: number; /** How soon they jump in. */ quick: number; }
export const KEYS = ["chase", "hold", "panic", "herd", "quick"] as const;
export const WORTH = 100, PURSE = 1000, LOT = 250, TICK_MS = 700, SEATS = 30;
/** The closing bell rings somewhere between these two. Nobody is told when. */
export const EARLIEST = 66, LATEST = 118;
export interface Trader { habit: Habit; cash: number; shares: number; }
export interface Tick { price: number; /** Coins spent and taken out in this tick, by everyone. */ bought: number; sold: number; /** How many people did it. */ buyers: number; sellers: number; /** How many of the computer's traders hold shares. */ holders: number; }
export interface Market { seed: number; people: number; crowd: Trader[]; ticks: Tick[]; peak: number; }
/** What the real people did in one tick, added up. */
export interface Flow { b: number; s: number; nb: number; ns: number; }
export const CALM: Flow = { b: 0, s: 0, nb: 0, ns: 0 };

/** The same three numbers always give the same answer, from 0 up to 1. */
export function dice(seed: number, a: number, b: number): number {
  let h = (seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);
const whole = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), 0, 100) : null);
/** Reads a habit somebody sent. Anything odd is refused. */
export function readHabit(v: unknown): Habit | null { if (!Array.isArray(v) || v.length !== 5) return null; const n = v.map(whole); return n.some((x) => x === null) ? null : (Object.fromEntries(KEYS.map((k, i) => [k, n[i]])) as unknown as Habit); }
export const packHabit = (h: Habit) => KEYS.map((k) => Math.round(h[k]));

/** The usual kinds of people in a market, for the seats nobody has taken. */
const KINDS: Habit[] = [
  { chase: 85, hold: 70, panic: 55, herd: 80, quick: 40 }, { chase: 60, hold: 45, panic: 75, herd: 60, quick: 55 }, { chase: 20, hold: 20, panic: 35, herd: 10, quick: 70 },
  { chase: 95, hold: 95, panic: 25, herd: 70, quick: 20 }, { chase: 45, hold: 30, panic: 60, herd: 45, quick: 30 }, { chase: 70, hold: 60, panic: 85, herd: 90, quick: 15 },
];
export function strangers(seed: number, n: number): Habit[] { return Array.from({ length: n }, (_, i) => { const k = KINDS[Math.floor(dice(seed, 900, i) * KINDS.length)]; return Object.fromEntries(KEYS.map((key, j) => [key, clamp(Math.round(k[key] + (dice(seed, 901 + j, i) - 0.5) * 30), 0, 100)])) as unknown as Habit; }); }

/** Things people get excited about. None of them changes what the company is worth, and each one says so. */
export const RUMOURS: [string, string][] = [
  ["A film star was seen holding shares", "Sales didn't change."], ["\"This one can't fall,\" says a man on a scooter", "He owns some."], ["Your cousin doubled his money", "He hasn't sold yet."],
  ["The company adds \"AI\" to its name", "It still makes buckets."], ["Everyone in the group chat is in", "Then who's left to buy?"], ["A video about it gets a million views", "Profit is the same as last year."],
];
/** When each rumour lands, and which one it is. */
export function rumours(seed: number): { at: number; i: number }[] { const first = Math.floor(dice(seed, 700, 0) * RUMOURS.length); return [0, 1, 2].map((k) => ({ at: 8 + k * 22 + Math.floor(dice(seed, 701, k) * 9), i: (first + k * (dice(seed, 702, 0) < 0.5 ? 1 : 5)) % RUMOURS.length })); }

export function openMarket(seed: number, people: number, habits: Habit[]): Market {
  return { seed, people, crowd: habits.map((habit) => ({ habit, cash: PURSE, shares: 0 })), ticks: [{ price: WORTH, bought: 0, sold: 0, buyers: 0, sellers: 0, holders: 0 }], peak: WORTH };
}
/** People hear about it at different times. The last ones in are the ones who keep a bubble going. Your own Shadow is there from the start. */
export const ME = 77;
const arrives = (seed: number, who: number, h: Habit) => (who === ME ? 2 : 1 + Math.floor(dice(seed, 800, who) * (78 - h.quick * 0.55)));
/** Some nights a small order moves the price a lot. */
export const wild = (seed: number) => 1.15 + dice(seed, 810, 0) * 1.75;
/** Nobody remembers a high for ever. This is the highest of the last twenty seconds or so. */
function peakOf(t: Tick[]): number { let x = 0; for (let i = Math.max(0, t.length - 28); i < t.length; i++) if (t[i].price > x) x = t[i].price; return x; }
/** And some nights people will believe anything. */
const mania = (seed: number) => 0.7 + dice(seed, 811, 0) * 1.1;
/** What one trader does now: coins to spend, or coins' worth to sell as a minus. */
export function decide(m: Pick<Market, "seed" | "ticks">, t: Trader, who: number, hype: number): number {
  const n = m.ticks.length; if (n < arrives(m.seed, who, t.habit)) return 0;
  const now = m.ticks[n - 1], p = now.price, was = m.ticks[Math.max(0, n - 7)].price, rise = (p - was) / was, fall = (peakOf(m.ticks) - p) / peakOf(m.ticks), times = p / WORTH, h = t.habit, r = dice(m.seed, n, who), held = t.shares * p;
  const crowd = (now.buyers - now.sellers) / Math.max(4, now.buyers + now.sellers + 3);
  if (held > 1) {
    // A fall from the top scares some people early and some late. Herd followers go when they see others running.
    const nerve = 0.05 + (100 - h.panic) * 0.0035, scared = fall > nerve && rise < 0 ? 0.16 + h.panic * 0.0035 + clamp(-crowd, 0, 1) * h.herd * 0.004 : 0;
    if (r < scared) return -held;
    // When a price stops rising, the reason most people bought it is gone.
    if (times > 1.3 && rise < 0.015 && r > 0.955 - (100 - h.hold) * 0.0006) return -Math.min(held, held > LOT * 1.6 ? held / 2 : held);
    const enough = 1.18 + h.hold * 0.026 * mania(m.seed); if (times > enough && r < 0.14 + (times - enough) * 0.12) return -Math.min(held, held > LOT * 1.6 ? held / 2 : held);
  }
  if (t.cash > 20) {
    if (times < 0.82 && r > 0.8 + h.panic * 0.0012) return Math.min(t.cash, LOT);
    const wary = times > 1.6 + h.hold * 0.03 * mania(m.seed) ? 0.15 : 1, want = (0.03 + h.quick * 0.0006 + h.chase * 0.011 * clamp(rise * 2.2, 0, 1) + h.herd * 0.0022 * clamp(crowd, 0, 1) + hype * (h.herd + h.chase) * 0.0007) * wary * (rise < -0.04 ? 0.12 : 1);
    if (r > 1 - want) return Math.min(t.cash, h.chase > 65 && rise > 0.06 ? LOT * 2 : LOT);
  }
  return 0;
}
/** Moves the market on by one tick. The same flow always gives the same price. */
export function step(m: Market, f: Flow): Tick {
  const n = m.ticks.length, p = m.ticks[n - 1].price, hype = rumours(m.seed).some((x) => n >= x.at && n < x.at + 9) ? 1 : 0; let bought = f.b, sold = f.s, buyers = f.nb, sellers = f.ns, holders = 0;
  const moves = m.crowd.map((t, i) => decide(m, t, i, hype));
  for (const v of moves) if (v > 0) { bought += v; buyers++; } else if (v < 0) { sold -= v; sellers++; }
  const push = clamp(((bought - sold) / ((m.people + m.crowd.length) * PURSE)) * wild(m.seed), -0.15, 0.11), price = clamp(Math.round(p * (1 + push) * 100) / 100, 4, 2000), sale = (v: number) => (-v / p) * price;
  // Orders go through at the price they cause. Without that, the crowd as a whole would make money out of nothing.
  m.crowd.forEach((t, i) => { const v = moves[i]; if (v > 0) { t.cash -= v; t.shares += v / price; } else if (v < 0) { t.cash += sale(v); t.shares = Math.max(0, t.shares + v / p); } if (t.shares * price > 1) holders++; });
  const t = { price, bought, sold, buyers, sellers, holders };
  m.ticks.push(t); if (price > m.peak) m.peak = price; return t;
}
/** Builds a market again from the start, for someone who joins late or missed something. */
export function rebuild(seed: number, people: number, habits: Habit[], flows: Flow[]): Market { const m = openMarket(seed, people, habits); for (const f of flows) step(m, f); return m; }
/** When the bell rings, every share is worth what the company is worth. Whatever was paid above that is gone. */
export const settle = (t: { cash: number; shares: number }) => Math.round(t.cash + t.shares * WORTH);
/** Buying costs a little more than the price on screen, and selling gives a little less. Real markets do this too. */
export const COST = 0.012;
export const priceFor = (p: number, v: number) => p * (v > 0 ? 1 + COST : 1 - COST);
/** Trades by `v` coins' worth at the price on screen. */
export const trade = (t: { cash: number; shares: number }, v: number, p: number) => (v > 0 ? { cash: t.cash - v, shares: t.shares + v / priceFor(p, v) } : { cash: t.cash - v * (1 - COST), shares: Math.max(0, t.shares + v / p) });
export const bellAt = (r: number) => EARLIEST + Math.floor(r * (LATEST - EARLIEST + 1));
/** Reads the numbers a room sent for one tick. */
export function readFlow(v: unknown, people: number): Flow | null { if (!Array.isArray(v) || v.length !== 4 || !v.every((x) => typeof x === "number" && Number.isFinite(x) && x >= 0)) return null; const most = people * 40_000, [b, s, nb, ns] = (v as number[]).map(Math.round); return { b: Math.min(b, most), s: Math.min(s, most), nb: Math.min(nb, people), ns: Math.min(ns, people) }; }
