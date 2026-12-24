import type { Rng } from "../../tracks/kit";
import { clamp } from "../logic";

/** The rules of Bull run. Everything is worked out at the exact moment it happens, so it plays the same at any frame rate. */
export const JUMP = 0.58, SHIFT = 0.16, HIGH = 1.2, HEARTS = 3;
export interface Thing { z: number; lane: number; kind: "bear" | "fee" | "coin"; /** How high a coin floats. */ y: number; }
export interface Lane { q: string; opts: string[]; a: number; why: string; }
export interface Gate extends Lane { z: number; }
export interface Track { things: Thing[]; gates: Gate[]; end: number; /** Strides a second between one gate and the next. */ speed: number[]; coins: number; }

/* ---- Quick questions, short enough to read at a run ---- */
type Ask = [q: string, right: string, wrong1: string, wrong2: string, why: string];
const BANK: Record<string, Ask[]> = {
  "stocks.basics": [
    ["What is a share?", "A slice", "A loan", "A gift card", "A share is a small slice of a company."], ["More buyers than sellers. The price?", "Goes up", "Goes down", "Stops", "Buyers have to offer more to get one."],
    ["You own 1 of 100 shares. Your part?", "1%", "10%", "100%", "One out of a hundred is 1%."], ["Who owns a listed company?", "Shareholders", "The bank", "The staff", "Everyone who holds a share owns a part."],
    ["Profit paid out to owners is a...", "Dividend", "Fee", "Tax", "Some companies share out profit as a dividend."], ["Where do shares change hands?", "An exchange", "A mint", "A court", "An exchange matches buyers with sellers."],
  ],
  "money.tax": [
    ["Tax on a share is mostly on the...", "Profit", "Whole price", "Company", "You already had the rest. Only the gain is new."], ["Price is up, but you haven't sold. Tax?", "Usually none", "All of it", "Double", "In many places the tax waits until you sell."],
  ],
  "risk.drawdown": [
    ["Which fall is easiest to undo?", "10%", "30%", "50%", "A small fall needs a small climb back."], ["You lose everything. Gain to recover?", "Impossible", "100%", "1,000%", "Nothing times anything is still nothing."],
  ],
  "india.markets": [
    ["How many companies are in the Nifty 50?", "50", "500", "5", "The number is in the name."], ["How many companies are in the Sensex?", "30", "50", "100", "The Sensex follows 30 large companies."], ["Which city is Dalal Street in?", "Mumbai", "Delhi", "Chennai", "The Bombay Stock Exchange stands there."],
  ],
  any: [
    ["A rising market is called a...", "Bull", "Bear", "Goat", "Bulls push up. Bears swipe down."], ["A falling market is called a...", "Bear", "Bull", "Fox", "Bears swipe down. Bulls push up."], ["Prices rising over time is...", "Inflation", "Interest", "Insurance", "The same money buys less each year."],
    ["Money you pay for borrowing is...", "Interest", "Profit", "A share", "Interest is the price of using someone's money."], ["Rates go up. Old bonds are worth...", "Less", "More", "The same", "New bonds pay better, so old ones get cheaper."], ["Spreading money around is...", "Diversifying", "Gambling", "Taxing", "One bad pick can't sink the rest."],
    ["Big gains with no risk. That's a...", "Scam", "Bargain", "Bond", "Reward and risk come together. Anyone who says otherwise is lying."], ["Sales minus costs is...", "Profit", "Debt", "Tax", "What's left after paying for everything."], ["Which usually swings the most?", "Shares", "Bonds", "Cash", "Shares can grow most and fall most."],
    ["Someone asks for your PIN. You...", "Say no", "Send it", "Send half", "No real bank asks for a PIN."], ["Best day to start saving?", "Pay day", "Month end", "Next year", "Save first, then spend the rest."], ["What does an index fund hold?", "Many shares", "One share", "Only gold", "It buys a little of every company on a list."],
    ["Right to buy at a set price?", "A call", "A put", "A bond", "A call is a right to buy. A put is a right to sell."], ["Which debt should you attack first?", "Highest rate", "Oldest", "Smallest", "The highest rate grows fastest."],
  ],
};
const usd = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, pct = (v: number) => `${+v.toFixed(2)}%`;
const sum = (q: string, right: number, wrong: number[], show: (v: number) => string, why: string): Ask => { const t = show(right), w = [...new Set([...wrong, right * 1.5, right * 2, right * 0.5].filter((x) => x > 0).map(show))].filter((x) => x !== t); return [q, t, w[0], w[1], why]; };
const share = (r: Rng) => { const n = r.of([5, 10, 20]), p = r.int(2, 9); return sum(`${n} shares at ${usd(p)} each cost?`, n * p, [n + p, (n * p) / 2, n * p * 10], usd, `${n} × ${usd(p)} = ${usd(n * p)}.`); };
const part = (r: Rng, lv: number) => { const x = r.int(2, lv > 10 ? 40 : 12) * 10, k = r.of([10, 20, 50]); return sum(`${k}% of ${usd(x)}?`, (x * k) / 100, [(x * k) / 50, (x * k) / 1000, (x * k) / 200], usd, `${usd(x)} × ${k} ÷ 100 = ${usd((x * k) / 100)}.`); };
const rise = (r: Rng) => { const a = r.of([20, 40, 50, 80, 200]), k = r.of([10, 25, 50]); return sum(`${usd(a)} rises ${k}%. Now it's?`, a + (a * k) / 100, [a + k, a - (a * k) / 100], usd, `${k}% of ${usd(a)} is ${usd((a * k) / 100)}, added on.`); };
const fall = (r: Rng) => { const a = r.of([20, 40, 50, 80, 200]), k = r.of([10, 25, 50]); return sum(`${usd(a)} falls ${k}%. Now it's?`, a - (a * k) / 100, [a - k, a + (a * k) / 100], usd, `${k}% of ${usd(a)} is ${usd((a * k) / 100)}, taken away.`); };
const back = (r: Rng) => { const [k, b] = r.of([[50, 100], [20, 25], [75, 300], [60, 150], [90, 900]]); return sum(`Down ${k}%. Gain to get back?`, b, [k, k / 2], pct, `${usd(100)} becomes ${usd(100 - k)}, and that needs ${b}% to reach ${usd(100)} again.`); };
const tax = (r: Rng) => { const x = r.int(2, 20) * 50, k = r.of([10, 15, 20, 30]); return sum(`${k}% tax on a ${usd(x)} gain?`, (x * k) / 100, [x - (x * k) / 100, (x * k) / 1000], usd, `${usd(x)} × ${k} ÷ 100 = ${usd((x * k) / 100)}.`); };
const keep = (r: Rng) => { const x = r.int(2, 20) * 50, k = r.of([10, 20, 25]); return sum(`Gain ${usd(x)}, tax ${k}%. You keep?`, x - (x * k) / 100, [(x * k) / 100, x], usd, `${usd(x)} minus ${usd((x * k) / 100)} of tax.`); };
const points = (r: Rng) => { const b = r.of([20000, 25000, 40000, 50000]), k = r.of([0.5, 1, 2]); return sum(`${(b * k) / 100} points on ${b.toLocaleString("en-IN")}?`, k, [k * 10, k / 2], pct, `${(b * k) / 100} ÷ ${b.toLocaleString("en-IN")} = ${k}%.`); };
const twice = (r: Rng) => { const k = r.of([4, 6, 8, 9, 12]); return sum(`Years to double at ${k}% a year?`, 72 / k, [100 / k > 20 ? 100 / k : 72 / k + 5, 72 / k / 2], (v) => `About ${Math.round(v)}`, `The rule of 72: 72 ÷ ${k} is ${72 / k}.`); };
const SUMS: Record<string, ((r: Rng, lv: number) => Ask)[]> = { "stocks.basics": [share, rise], "money.tax": [tax, keep], "risk.drawdown": [back, fall], "india.markets": [points, points] };
const ALL = [share, part, rise, fall, back, twice, tax];

/** Three answers for three lanes. The right lane never repeats three times running. */
export function makeLanes(r: Rng, lv: number, n: number, skill = ""): Lane[] {
  const words = r.mix(skill in BANK && skill !== "any" ? BANK[skill] : Object.values(BANK).flat()), sums = SUMS[skill] ?? ALL, out: Lane[] = [];
  for (let i = 0; i < n; i++) {
    let x: Ask | undefined; if (words.length && (i % 2 === 0 || r.n() < 0.2)) x = words.pop();
    for (let k = 0; !x || out.some((o) => o.q === x![0]); k++) x = k < 30 ? r.of(sums)(r, lv) : r.of(ALL)(r, lv);
    let a = r.int(0, 2); if (i > 1 && out[i - 1].a === a && out[i - 2].a === a) a = (a + r.int(1, 2)) % 3;
    const opts = r.mix([x[2], x[3]]); opts.splice(a, 0, x[1]); out.push({ q: x[0], opts, a, why: x[4] });
  }
  return out;
}

/* ---- The road ---- */
export const gapOf = (lv: number) => Math.max(0.56, 1.15 - lv * 0.03);
export const speedOf = (lv: number, k: number, n: number) => (9 + lv * 0.42) * (1 + (0.35 * k) / n);
/** Walks a safe path first, then puts trouble everywhere else, so there's always a way through. */
export function makeTrack(r: Rng, lv: number, brief: boolean, skill?: string): Track {
  const n = brief ? 4 : lv < 11 ? 8 : 10, asks = makeLanes(r, lv, n, skill), speed = Array.from({ length: n + 1 }, (_, k) => speedOf(lv, k, n)), gap = gapOf(lv), rows = lv < 6 ? 3 : lv < 14 ? 4 : 5, things: Thing[] = [], gates: Gate[] = [];
  const add = (z: number, lane: number, kind: Thing["kind"], y = 0) => things.push({ z, lane, kind, y });
  let z = 0, p = 1;
  asks.forEach((q, k) => {
    const v = speed[k]; z += v * (k ? Math.max(0.75, 1.25 - lv * 0.025) : 1.7);
    for (let i = 0; i < rows; i++) {
      if (i) z += v * gap;
      const to = clamp(p + r.of([-1, 0, 1]), 0, 2), rest = [0, 1, 2].filter((l) => l !== to), x = r.n(), two = lv < 3 ? 0 : 0.14 + lv * 0.018; let hop = false;
      if (k && x < 0.17) { [0, 1, 2].forEach((l) => add(z, l, "fee")); hop = true; }
      else if (x < 0.17 + two) { rest.forEach((l) => add(z, l, "bear")); if (lv > 5 && r.n() < 0.35) { add(z, to, "fee"); hop = true; } }
      else if (x < 0.37 + two) { add(z, to, "fee"); hop = true; if (r.n() < 0.6) add(z, r.of(rest), "bear"); }
      else add(z, to === p ? r.of(rest) : p, "bear");
      for (const [s, y] of (hop ? [[-0.15, 0.8], [0, 1.15], [0.15, 0.8]] : [[-0.3, 0.35], [-0.2, 0.35], [-0.1, 0.35]])) add(z + s * v, to, "coin", y);
      p = to;
    }
    z += v * Math.max(1, 1.45 - lv * 0.022); gates.push({ ...q, z }); p = q.a;
  });
  things.sort((a, b) => a.z - b.z);
  return { things, gates, speed, end: z + speed[n] * 1.2, coins: things.filter((t) => t.kind === "coin").length };
}

/* ---- One run ---- */
export interface Run { t: number; z: number; /** Gates passed. */ k: number; /** The next thing on the road. */ i: number; lane: number; from: number; /** When the last lane change began. */ at: number; /** When the last jump began, and one asked for just before landing. */ up: number; next: number; hearts: number; safe: number; right: number; bumps: number; got: Set<number>; picks: number[]; over: "" | "home" | "down"; }
export type Ev = { kind: "coin" | "bump" | "near" | "home" | "down"; i: number } | { kind: "gate"; i: number; ok: boolean };
export const newRun = (): Run => ({ t: 0, z: 0, k: 0, i: 0, lane: 1, from: 1, at: -9, up: -9, next: 0, hearts: HEARTS, safe: 0, right: 0, bumps: 0, got: new Set(), picks: [], over: "" });
export const xAt = (s: Run, t = s.t) => { const u = clamp((t - s.at) / SHIFT); return s.from + (s.lane - s.from) * (1 - (1 - u) ** 3); };
export const yAt = (s: Run, t = s.t) => { const u = (t - (s.next && t >= s.next ? s.next : s.up)) / JUMP; return u > 0 && u < 1 ? 4 * HIGH * u * (1 - u) : 0; };
export function shift(s: Run, d: number): boolean { const to = clamp(s.lane + d, 0, 2); if (to === s.lane || s.over) return false; s.from = xAt(s); s.lane = to; s.at = s.t; return true; }
/** A jump pressed a moment too early still happens on landing. */
export function leap(s: Run): boolean {
  if (s.over) return false; if (s.next && s.t >= s.next) { s.up = s.next; s.next = 0; }
  const land = s.up + JUMP; if (s.t >= land) { s.up = s.t; return true; } if (land - s.t < 0.16) { s.next = land; return true; } return false;
}
export function step(T: Track, s: Run, dt: number): Ev[] {
  const out: Ev[] = []; let left = dt;
  while (left > 0 && !s.over) {
    const v = T.speed[s.k], th = T.things[s.i], g = T.gates[s.k], a = th ? th.z : Infinity, b = g ? g.z : T.end, need = (Math.min(a, b) - s.z) / v;
    if (need > left) { s.z += v * left; s.t += left; break; }
    s.z = Math.min(a, b); s.t += need; left -= need;
    if (a <= b) {
      const i = s.i++, off = Math.abs(xAt(s) - th.lane), y = yAt(s);
      if (th.kind === "coin") { if (off < 0.6 && Math.abs(y - th.y) < 0.62) { s.got.add(i); out.push({ kind: "coin", i }); } }
      else if (off < 0.5 && (th.kind === "bear" || y < 0.42)) { if (s.t >= s.safe) { s.hearts--; s.bumps++; s.safe = s.t + 0.9; out.push({ kind: "bump", i }); if (!s.hearts) { s.over = "down"; out.push({ kind: "down", i }); } } }
      else if (th.kind === "bear" && Math.abs(xAt(s, s.t - 0.2) - th.lane) < 0.5) out.push({ kind: "near", i });
    } else if (g) { const pick = Math.round(xAt(s)), ok = pick === g.a; s.picks.push(pick); if (ok) s.right++; out.push({ kind: "gate", i: s.k, ok }); s.k++; }
    else { s.over = "home"; out.push({ kind: "home", i: 0 }); }
  }
  return out;
}
/** Answers count most. Coins and a clean run make up the rest. */
export const runScore = (T: Track, s: Run) => clamp(0.7 * (s.right / T.gates.length) + 0.15 * clamp(s.got.size / (T.coins * 0.75)) + 0.15 * (s.over === "down" ? 0 : clamp(1 - s.bumps / HEARTS)));
