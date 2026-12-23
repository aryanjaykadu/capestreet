import type { Rng } from "../tracks/kit";
import { SENSEX, SP500 } from "./history";

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mean = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);
/** 1 when a guess is within `free` of the truth, falling to 0 at `gone`. Both are fractions of the truth. */
export const near = (guess: number, truth: number, free: number, gone: number) => clamp(1 - (Math.abs(guess - truth) / Math.max(1e-9, Math.abs(truth)) - free) / (gone - free));
export const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r.n())) * Math.cos(2 * Math.PI * r.n());
export const cdf = (x: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp((-x * x) / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };

/* ---- Order book ---- */
export interface Rung { price: number; size: number; }
export interface Ticket { side: "buy" | "sell"; qty: number; limit?: number; }
/** Which rungs an order should take, best price first, stopping at its limit. */
export function route(rungs: Rung[], t: Ticket): { taken: number[]; avg: number; left: number } {
  const taken = rungs.map(() => 0); let left = t.qty, cost = 0;
  for (let i = 0; i < rungs.length && left > 0; i++) {
    if (t.limit !== undefined && (t.side === "buy" ? rungs[i].price > t.limit + 1e-9 : rungs[i].price < t.limit - 1e-9)) break;
    const n = Math.min(left, rungs[i].size); taken[i] = n; left -= n; cost += n * rungs[i].price;
  }
  return { taken, avg: left === t.qty ? 0 : cost / (t.qty - left), left };
}
export function makeBook(r: Rng, lv: number): { asks: Rung[]; bids: Rung[]; ticket: Ticket } {
  const mid = r.int(40, 240) + r.int(1, 9) / 10, tick = r.of([0.01, 0.02, 0.05]), side = r.of(["buy", "sell"] as const);
  const rungs = (d: 1 | -1) => Array.from({ length: 4 }, (_, i) => ({ price: +(mid + d * tick * (i + 1)).toFixed(2), size: r.int(2, 9) * 10 }));
  const asks = rungs(1), bids = rungs(-1), mine = side === "buy" ? asks : bids, deep = lv > 12 ? 3 : 2;
  const upTo = mine.slice(0, deep).reduce((n, x) => n + x.size, 0), qty = Math.max(mine[0].size + 10, upTo - r.int(1, 3) * 10);
  const limited = lv > 5 && r.n() < 0.5;
  return { asks, bids, ticket: { side, qty, ...(limited ? { limit: mine[deep - 2].price } : {}) } };
}

/* ---- Candles ---- */
export interface Day { tape: number[]; o: number; h: number; l: number; c: number; }
export function makeDay(r: Rng): Day {
  const pull = r.of([-26, -14, 0, 0, 14, 26]), spike = r.of([0, 0, 1, -1]), n = 48, tape = [50 + r.int(-10, 10)];
  for (let i = 1; i < n; i++) { const t = i / n; tape.push(tape[i - 1] + pull / n + gauss(r) * 2.1 + spike * 26 * (Math.sin(Math.PI * t) - Math.sin(Math.PI * (t - 1 / n)))); }
  const lo = Math.min(...tape), hi = Math.max(...tape), k = Math.min(1, 78 / (hi - lo)), fit = tape.map((v) => +(50 + (v - (lo + hi) / 2) * k).toFixed(1));
  return { tape: fit, o: fit[0], h: Math.max(...fit), l: Math.min(...fit), c: fit[n - 1] };
}
export function candleName({ o, h, l, c }: Omit<Day, "tape">): string {
  const all = Math.max(1, h - l), body = Math.abs(c - o) / all, top = (h - Math.max(o, c)) / all, low = (Math.min(o, c) - l) / all;
  if (body < 0.12) return "That's close to a doji: buyers and sellers finished level.";
  if (body < 0.4 && low > 0.5) return "That's a hammer shape: sellers pushed it down, buyers dragged it back.";
  if (body < 0.4 && top > 0.5) return "That's a shooting star shape: buyers ran it up, then lost the day.";
  if (body > 0.8) return "That's nearly a marubozu: one side ran the whole day.";
  return c > o ? "It closed above the open, so the body is green." : "It closed below the open, so the body is red.";
}

/* ---- Trade plans ---- */
export interface Bar { o: number; h: number; l: number; c: number; }
export function makeBars(r: Rng, n: number, start: number, drift: number, vol: number): Bar[] {
  const out: Bar[] = []; let p = start;
  for (let i = 0; i < n; i++) { const o = p, c = Math.max(2, o * (1 + drift + gauss(r) * vol)), h = Math.max(o, c) * (1 + Math.abs(gauss(r)) * vol * 0.6), l = Math.min(o, c) * (1 - Math.abs(gauss(r)) * vol * 0.6); out.push({ o, h, l, c }); p = c; }
  return out;
}
export const atr = (b: Bar[]) => mean(b.slice(-14).map((x) => x.h - x.l));
export interface Plan { entry: number; stop: number; target: number; shares: number; account: number; atr: number; short: boolean; }
/** Judges the plan, never the luck: size of the loss, reward against risk, and room for normal noise. */
export function judgePlan(p: Plan) {
  const per = Math.abs(p.entry - p.stop), risk = (per * p.shares) / p.account, rr = Math.abs(p.target - p.entry) / Math.max(1e-9, per), room = per / p.atr;
  const size = risk <= 0.0105 ? (risk >= 0.004 ? 1 : 0.6) : risk <= 0.02 ? 0.5 : 0, reward = rr >= 1.95 ? 1 : rr >= 1.45 ? 0.75 : rr >= 1 ? 0.35 : 0, space = room >= 1 ? 1 : room >= 0.7 ? 0.6 : 0;
  return { risk, rr, room, score: size * 0.45 + reward * 0.3 + space * 0.25, size, reward, space };
}
export function runPlan(p: Plan, next: Bar[]): { at: number; exit: number; why: "stop" | "target" | "time" } {
  for (let i = 0; i < next.length; i++) {
    const b = next[i], stopped = p.short ? b.h >= p.stop : b.l <= p.stop, won = p.short ? b.l <= p.target : b.h >= p.target;
    if (stopped) return { at: i, exit: p.short ? Math.max(p.stop, b.o) : Math.min(p.stop, b.o), why: "stop" };
    if (won) return { at: i, exit: p.target, why: "target" };
  }
  return { at: next.length - 1, exit: next[next.length - 1].c, why: "time" };
}

/* ---- Beat the market, on real history ---- */
export function makeEra(r: Rng, years: number) {
  const src = r.of([{ name: "the S&P 500, the 500 biggest US companies", short: "S&P 500", h: SP500 }, { name: "the Sensex, 30 of India's biggest companies", short: "Sensex", h: SENSEX }]);
  const n = years * 12 + 1, i = r.int(0, src.h.at.length - n), [y, m] = src.h.from.split("-").map(Number), k = m - 1 + i;
  return { ...src, at: src.h.at.slice(i, i + n), year: y + Math.floor(k / 12), month: k % 12 };
}
/** What 1 becomes when you only earn the months you were in for. `held[i]` covers the move from month i to i + 1. */
export function timed(at: number[], held: boolean[]) {
  let you = 1, hold = 1; const line = [1], base = [1], missed: number[] = [];
  for (let i = 1; i < at.length; i++) { const g = at[i] / at[i - 1]; hold *= g; if (held[i - 1]) you *= g; else missed.push(g); line.push(you); base.push(hold); }
  return { you, hold, line, base, bestMissed: missed.length ? Math.max(...missed) - 1 : 0, worstMissed: missed.length ? Math.min(...missed) - 1 : 0 };
}

/* ---- Option payoffs. One share per leg, stock at 100, premiums obey put-call parity. ---- */
export type LegKind = "buy call" | "sell call" | "buy put" | "sell put" | "buy stock" | "sell stock";
export interface Leg { kind: LegKind; k: number; }
export const CALL: Record<number, number> = { 90: 12, 100: 6, 110: 2 }, PUT: Record<number, number> = { 90: 2, 100: 6, 110: 12 };
export function pay(l: Leg, s: number) {
  switch (l.kind) {
    case "buy call": return Math.max(0, s - l.k) - CALL[l.k]; case "sell call": return CALL[l.k] - Math.max(0, s - l.k);
    case "buy put": return Math.max(0, l.k - s) - PUT[l.k]; case "sell put": return PUT[l.k] - Math.max(0, l.k - s);
    case "buy stock": return s - 100; case "sell stock": return 100 - s;
  }
}
export const payoff = (legs: Leg[], s: number) => legs.reduce((n, l) => n + pay(l, s), 0);
export const PRICES = Array.from({ length: 41 }, (_, i) => 70 + i * 1.5);
export const matches = (a: Leg[], b: Leg[]) => PRICES.every((s) => Math.abs(payoff(a, s) - payoff(b, s)) < 0.6);
const L = (kind: LegKind, k = 100): Leg => ({ kind, k });
export interface Shape { name: string; legs: Leg[]; clue: string; note: string; lv: number; tags: string[]; }
export const SHAPES: Shape[] = [
  { name: "Long call", legs: [L("buy call")], lv: 1, tags: ["calls", "risk"], clue: "Gains without limit if it rises. Loses a fixed amount if it doesn't.", note: "A long call risks only its $6 premium. It breaks even at $106." },
  { name: "Long put", legs: [L("buy put")], lv: 1, tags: ["puts", "hedge"], clue: "Pays when the stock falls. Small, fixed cost.", note: "A long put is insurance. It costs $6 and pays once the stock is below $94." },
  { name: "Short put", legs: [L("sell put")], lv: 3, tags: ["puts", "risk"], clue: "Collect a little now. Carry the pain of a crash.", note: "A short put keeps the $6 only if the stock holds up. Below $94 it loses money, and it can lose a lot." },
  { name: "Short call", legs: [L("sell call")], lv: 4, tags: ["calls", "risk"], clue: "Collect a little now. Lose more the higher it goes.", note: "A naked short call has no limit to its loss, because a stock has no ceiling." },
  { name: "Covered call", legs: [L("buy stock"), L("sell call", 110)], lv: 6, tags: ["calls", "spreads", "hedge"], clue: "Own the stock. Give up the gains above $110 for cash today.", note: "A covered call turns upside you may never see into income. You still carry the fall." },
  { name: "Protective put", legs: [L("buy stock"), L("buy put", 90)], lv: 6, tags: ["puts", "hedge"], clue: "Own the stock, with a floor under it.", note: "A protective put caps the loss at $12: $10 down to the strike, plus the $2 premium." },
  { name: "Bull call spread", legs: [L("buy call"), L("sell call", 110)], lv: 8, tags: ["spreads", "calls"], clue: "A cheaper bet on a modest rise. Capped both ways.", note: "Selling the 110 call pays for part of the 100 call. Most you lose is $4, most you make is $6." },
  { name: "Bear put spread", legs: [L("buy put"), L("sell put", 90)], lv: 9, tags: ["spreads", "puts"], clue: "A cheaper bet on a modest fall. Capped both ways.", note: "The mirror image of the bull call spread: lose $4 at most, make $6 at most." },
  { name: "Straddle", legs: [L("buy call"), L("buy put")], lv: 10, tags: ["iv", "spreads", "greeks"], clue: "You don't care which way, as long as it moves a lot.", note: "A straddle costs $12, so the stock has to move more than $12 either way before you profit." },
  { name: "Synthetic stock", legs: [L("buy call"), L("sell put")], lv: 11, tags: ["parity", "pricing", "value"], clue: "Behaves exactly like owning the share, without buying it.", note: "Long call plus short put at one strike equals the stock. That's put-call parity in a picture." },
  { name: "Strangle", legs: [L("buy call", 110), L("buy put", 90)], lv: 12, tags: ["iv", "spreads"], clue: "Cheaper than a straddle. Needs a bigger move.", note: "Only $4 at risk, but the stock must leave the $86 to $114 zone before it pays." },
  { name: "Collar", legs: [L("buy stock"), L("buy put", 90), L("sell call", 110)], lv: 14, tags: ["hedge", "parity"], clue: "Own the stock between a floor and a ceiling, at no extra cost.", note: "The call you sell pays for the put you buy. Your result stays between −$10 and +$10." },
  { name: "Butterfly", legs: [L("buy call", 90), L("sell call"), L("sell call"), L("buy call", 110)], lv: 16, tags: ["spreads", "pricing", "iv"], clue: "Best if the stock finishes exactly at $100. Tiny cost.", note: "A butterfly costs $2 and pays $8 if the stock pins the middle strike." },
];

/* ---- Bonds ---- */
export function bond(coupon: number, years: number, y: number) { let p = 0; for (let i = 1; i <= years; i++) p += coupon / (1 + y / 100) ** i; return p + 100 / (1 + y / 100) ** years; }
export function duration(coupon: number, years: number, y: number) { let w = 0; for (let i = 1; i <= years; i++) w += (i * (coupon + (i === years ? 100 : 0))) / (1 + y / 100) ** i; return w / bond(coupon, years, y) / (1 + y / 100); }

/* ---- Valuation: ten years of cash flow, then a steady 3% ---- */
export function dcf(cash: number, growth: number, rate: number) {
  const bars: number[] = []; let c = cash;
  for (let i = 1; i <= 10; i++) { c *= 1 + growth / 100; bars.push(c / (1 + rate / 100) ** i); }
  const end = (c * 1.03) / ((rate - 3) / 100) / (1 + rate / 100) ** 10;
  return { bars, end, total: bars.reduce((a, b) => a + b, 0) + end };
}

/* ---- Money over time ---- */
export type PileMode = "grow" | "monthly" | "melt" | "fee" | "debt" | "recover";
export interface PileRound { mode: PileMode; ask: string; from: number; years: number; path: number[]; max: number; note: string; floor?: boolean; }
const cash = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export function makePile(r: Rng, lv: number, mode: PileMode): PileRound {
  const hard = lv / 20;
  if (mode === "grow") { const from = r.of([1000, 2000, 5000]), g = r.int(6, 12), years = r.int(10, 20 + Math.round(20 * hard), 5), path = Array.from({ length: years + 1 }, (_, i) => from * (1 + g / 100) ** i); return { mode, from, years, path, max: from * r.of([2, 2.4]) * Math.max(2, path[years] / from), ask: `${cash(from)} earns ${g}% a year for ${years} years. How tall does the pile get?`, note: `${cash(path[years])}. At ${g}% money doubles about every ${(72 / g).toFixed(0)} years, so that's ${(Math.log2(path[years] / from)).toFixed(1)} doublings.` }; }
  if (mode === "monthly") { const add = r.of([100, 200, 300]), g = r.int(7, 11), years = r.int(15, 35, 5), path = [0]; for (let i = 1; i <= years; i++) path.push(path[i - 1] * (1 + g / 100) + add * 12 * (1 + g / 200)); const put = add * 12 * years; return { mode, from: 0, years, path, max: path[years] * r.of([1.5, 1.9, 2.3]), ask: `You invest ${cash(add)} every month at ${g}% for ${years} years. How big is the pile?`, note: `${cash(path[years])}. You only put in ${cash(put)}. The other ${cash(path[years] - put)} is growth.` }; }
  if (mode === "melt") { const from = r.of([100, 500, 1000]), g = r.int(3, 9), years = r.int(10, 30, 5), path = Array.from({ length: years + 1 }, (_, i) => from / (1 + g / 100) ** i); return { mode, from, years, path, max: from * 1.08, ask: `${cash(from)} sits in a drawer. Prices rise ${g}% a year. What will it buy after ${years} years?`, note: `About ${cash(path[years])} worth of today's goods. The note still says ${cash(from)}.` }; }
  if (mode === "fee") { const from = r.of([10000, 20000, 50000]), g = 8, fee = r.of([1, 1.5, 2]), years = r.int(20, 40, 5), free = from * 1.08 ** years, path = Array.from({ length: years + 1 }, (_, i) => from * (1 + (g - fee) / 100) ** i); return { mode, from, years, path, max: free * 1.12, ask: `${cash(from)} would grow to ${cash(free)} in ${years} years at 8%. A fund takes ${fee}% a year. What's left for you?`, note: `${cash(path[years])}. That small fee ate ${cash(free - path[years])}, or ${Math.round((1 - path[years] / free) * 100)}% of the ending pile.` }; }
  if (mode === "debt") { const from = r.of([1000, 2000, 3000]), g = r.of([18, 24, 30, 36]), years = r.int(3, 6), path = Array.from({ length: years + 1 }, (_, i) => from * (1 + g / 1200) ** (i * 12)); return { mode, from, years, path, max: path[years] * r.of([1.4, 1.8]), ask: `A ${cash(from)} card balance at ${g}% is left alone for ${years} years. How much is owed?`, note: `${cash(path[years])}. Card interest is added every month, so ${g}% a year really costs ${(((1 + g / 1200) ** 12 - 1) * 100).toFixed(1)}%.` }; }
  const lost = r.of([20, 30, 40, 50, 60]), need = (lost / (100 - lost)) * 100; return { mode, from: 0, years: 1, path: [0, need], max: Math.max(120, need * 1.5), ask: `Your account falls ${lost}%. What gain, in percent, gets you back to even?`, note: `${Math.round(need)}%. You're climbing from a smaller base, so losses always need a bigger gain to undo.` };
}

/* ---- Pouring money through layers ---- */
export interface Layer { name: string; cap: number; rate?: number; }
export const pour = (layers: Layer[], total: number) => { let left = total; return layers.map((l) => { const n = Math.min(left, l.cap); left -= n; return n; }); };
export function makePour(r: Rng, mode: "tax" | "claims"): { total: number; layers: Layer[]; ask: string; note: string } {
  if (mode === "tax") {
    const layers = [{ name: "First slice", cap: 20, rate: 0 }, { name: "Second slice", cap: 30, rate: 10 }, { name: "Third slice", cap: 40, rate: 20 }, { name: "Top slice", cap: 60, rate: 30 }], total = r.int(35, 130, 5), got = pour(layers, total), tax = got.reduce((n, v, i) => n + (v * layers[i].rate) / 100, 0), top = got.reduce((k, v, i) => (v > 0 ? i : k), 0);
    return { total, layers, ask: `You earn $${total}k. Pour it into the tax bands, lowest first.`, note: `Tax is $${tax.toFixed(1)}k, or ${((tax / total) * 100).toFixed(0)}% overall. Only the last slice pays ${layers[top].rate}%, so a raise never makes you take home less.` };
  }
  const layers = [{ name: "Secured loan", cap: r.int(20, 50, 10) }, { name: "Senior bonds", cap: r.int(20, 50, 10) }, { name: "Junior bonds", cap: r.int(20, 40, 10) }, { name: "Shareholders", cap: 60 }], owed = layers.slice(0, 3).reduce((n, l) => n + l.cap, 0), total = r.int(25, Math.min(owed + 20, 140), 5), got = pour(layers, total);
  const last = got.reduce((k, v, i) => (v > 0 ? i : k), 0), cut = got[last] / layers[last].cap;
  return { total, layers, ask: `A bankrupt company's assets sell for $${total}m. Pay everyone in the right order.`, note: `The money ran out at ${layers[last].name.toLowerCase()}, who get ${Math.round(cut * 100)}% back. ${last < 3 ? "Shareholders get nothing. They're always last in line." : "Lenders are whole, so owners keep what's left."}` };
}

/* ---- Clearing debts ---- */
export interface Debt { name: string; owed: number; rate: number; }
/** One quarter: interest builds, minimums go out, then the extra goes where you say and spills over. */
export function payQuarter(debts: Debt[], extra: number, first: number): { debts: Debt[]; interest: number } {
  let interest = 0, left = extra;
  const next = debts.map((d) => { const i = (d.owed * d.rate) / 400; interest += i; const owed = d.owed + i, min = Math.min(owed, 60); return { ...d, owed: owed - min }; });
  const order = [first, ...next.map((_, i) => i).filter((i) => i !== first).sort((a, b) => next[b].rate - next[a].rate)];
  for (const i of order) { const n = Math.min(left, next[i].owed); next[i] = { ...next[i], owed: next[i].owed - n }; left -= n; }
  return { debts: next, interest };
}
export function clearAll(debts: Debt[], extra: number, pick: (d: Debt[]) => number) {
  let d = debts, interest = 0, n = 0; while (d.some((x) => x.owed > 0.5) && n < 80) { const s = payQuarter(d, extra, pick(d)); d = s.debts; interest += s.interest; n++; } return { interest, quarters: n };
}
const live = (d: Debt[]) => d.map((x, i) => ({ ...x, i })).filter((x) => x.owed > 0.5);
export const avalanche = (d: Debt[]) => live(d).sort((a, b) => b.rate - a.rate)[0]?.i ?? 0;
export const snowball = (d: Debt[]) => live(d).sort((a, b) => a.owed - b.owed)[0]?.i ?? 0;

/* ---- A small economy. Rates act slowly, which is the whole difficulty. ---- */
export interface Econ { inflation: number; jobs: number; gap: number; rate: number; }
export function quarter(e: Econ, rate: number, shock: { price: number; demand: number }): Econ {
  const real = (e.rate + rate) / 2 - e.inflation, gap = 0.72 * e.gap - 0.34 * (real - 0.75) + shock.demand;
  const inflation = clamp(e.inflation + 0.3 * gap + shock.price - 0.06 * (e.inflation - 2), -3, 18);
  return { inflation, gap, rate, jobs: clamp(4.6 - 0.55 * gap, 2.2, 16) };
}
export const econScore = (e: Econ) => clamp(1.12 - Math.abs(e.inflation - 2) / 4.5 - Math.max(0, e.jobs - 5) / 7);

/* ---- Betting ---- */
export const kelly = (p: number, odds: number) => Math.max(0, p - (1 - p) / odds);

/* ---- Falling balls. n rows of pegs, chance p of going right. ---- */
export function binom(n: number, p: number) { const out = [(1 - p) ** n]; for (let k = 1; k <= n; k++) out.push((out[k - 1] * (n - k + 1) * p) / (k * (1 - p))); return out; }
export const expect = (probs: number[], f: (k: number) => number) => probs.reduce((n, q, k) => n + q * f(k), 0);

/* ---- Clouds of points with an exact correlation ---- */
export function cloud(r: Rng, n: number, rho: number): [number, number][] {
  const x = Array.from({ length: n }, () => gauss(r)), z = Array.from({ length: n }, () => gauss(r)), std = (v: number[]) => { const m = mean(v), s = Math.sqrt(mean(v.map((a) => (a - m) ** 2))); return v.map((a) => (a - m) / s); };
  const a = std(x), c = std(z), b = mean(a.map((v, i) => v * c[i])), e = std(c.map((v, i) => v - b * a[i]));
  return a.map((v, i) => [v, rho * v + Math.sqrt(1 - rho * rho) * e[i]]);
}
export const corr = (p: [number, number][]) => { const mx = mean(p.map((q) => q[0])), my = mean(p.map((q) => q[1])); let a = 0, b = 0, c = 0; for (const [x, y] of p) { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; } return a / Math.sqrt(b * c); };

/* ---- Screening: how many of the flagged are real ---- */
export const flagged = (n: number, base: number, hit: number, alarm: number) => { const bad = Math.round(n * base), real = Math.round(bad * hit), fake = Math.round((n - bad) * alarm); return { bad, real, fake, share: real / Math.max(1, real + fake) }; };

/** Share of pairs in the right order. */
export function order(given: number[]) { let ok = 0, n = 0; for (let i = 0; i < given.length; i++) for (let j = i + 1; j < given.length; j++) { n++; if (given[i] >= given[j]) ok++; } return n ? ok / n : 1; }
