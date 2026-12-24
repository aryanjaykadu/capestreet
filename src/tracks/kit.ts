import { CURVES, type Candle, type CurveId, type Exercise, type Hue } from "../data/course";

/** Small seeded generator, so a level is the same every time unless it's asked for a new seed. */
export interface Rng { n: () => number; int: (a: number, b: number, step?: number) => number; of: <T>(x: readonly T[]) => T; mix: <T>(x: readonly T[]) => T[]; co: () => string; }
export function rng(key: string): Rng {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  const n = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  n(); n();
  const of = <T,>(x: readonly T[]) => x[Math.floor(n() * x.length)];
  return {
    n, of,
    int: (a, b, step = 1) => { const k = Math.floor((b - a) / step + 1e-9); return +(a + Math.floor(n() * (k + 1)) * step).toFixed(6); },
    mix: (x) => { const a = [...x]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(n() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    co: () => of(["Nimbus Air", "Otter Foods", "Kestrel Labs", "Larkspur Energy", "Pinecone Robotics", "Tidal Media", "Juniper Rail", "Mosaic Health", "Copperline", "Halo Bikes"]),
  };
}

export type Gen = (r: Rng, lv: number) => Exercise;
export interface SkillDef {
  id: string; name: string; line: string; real?: string;
  teach: [title: string, big: string, body: string][];
  terms: [term: string, meaning: string][];
  myths: [card: string, legit: 0 | 1, why: string][];
  facts: Gen[]; gens: Gen[];
}
export interface TrackDef { id: string; name: string; line: string; hue: Hue; icon: string; skills: SkillDef[]; }

/* Numbers */
export interface Fmt { pre?: string; post?: string; d: number; }
export const USD: Fmt = { pre: "$", d: 0 }, USD2: Fmt = { pre: "$", d: 2 }, PCT: Fmt = { post: "%", d: 0 }, PCT1: Fmt = { post: "%", d: 1 }, PCT2: Fmt = { post: "%", d: 2 },
  X1: Fmt = { post: "x", d: 1 }, X2: Fmt = { post: "x", d: 2 }, N0: Fmt = { d: 0 }, N1: Fmt = { d: 1 }, N2: Fmt = { d: 2 }, N3: Fmt = { d: 3 },
  YRS: Fmt = { post: "years", d: 0 }, YRS1: Fmt = { post: "years", d: 1 }, SH: Fmt = { post: "shares", d: 0 }, BPS: Fmt = { post: "bps", d: 0 }, MO: Fmt = { post: "months", d: 0 };
/** Formatters are kept: calling toLocaleString each time builds a new one and dominated the time to make a level. */
const formats = new Map<string, Intl.NumberFormat>();
const commas = (v: number, d: number, fixed: boolean, loc = "en-US") => {
  const key = `${d}${fixed}${loc}`;
  let f = formats.get(key);
  if (!f) formats.set(key, (f = new Intl.NumberFormat(loc, { minimumFractionDigits: fixed ? d : 0, maximumFractionDigits: d })));
  return f.format(Math.abs(v));
};
export const show = (v: number, f: Fmt) => { const x = +v.toFixed(f.d); return `${x < 0 ? "−" : ""}${f.pre ?? ""}${commas(x, f.d, true, f.pre === "₹" ? "en-IN" : undefined)}${f.post ? (f.post.length > 1 ? " " : "") + f.post : ""}`; };
/** Plain number for explanations: rounds to d places and drops trailing zeros. */
export const nn = (v: number, d = 2) => { const x = +v.toFixed(d); return `${x < 0 ? "−" : ""}${commas(x, d, false)}`; };
export const m = (v: number, d = 2) => { const x = +v.toFixed(d), whole = Number.isInteger(x); return `${x < 0 ? "−" : ""}$${commas(x, whole ? 0 : d, !whole)}`; };
/** Rupees, with Indian commas: ₹1,50,000. */
export const RS: Fmt = { pre: "₹", d: 0 }, RS2: Fmt = { pre: "₹", d: 2 };
export const rs = (v: number, d = 2) => { const x = +v.toFixed(d), whole = Number.isInteger(x); return `${x < 0 ? "−" : ""}₹${commas(x, whole ? 0 : d, !whole, "en-IN")}`; };
export const pc = (v: number, d = 2) => `${nn(v, d)}%`;

const HINT = (f: Fmt) => (f.d === 0 ? (f.pre === "$" ? "Nearest dollar." : f.pre === "₹" ? "Nearest rupee." : "Nearest whole number.") : f.d === 1 ? "One decimal." : `${["", "", "Two", "Three"][f.d]} decimals.`);
/** A numeric question. `wrong` holds the answers real beginner mistakes lead to. */
export function ask(r: Rng, lv: number, q: string, a: number, wrong: number[], f: Fmt, why: string, mode?: "num" | "pick"): Exercise {
  const right = +a.toFixed(f.d), unit = 10 ** -f.d, exact = Math.abs(right - a) < 1e-7;
  const typed = mode ? mode === "num" : r.n() < Math.min(0.5, 0.08 + lv * 0.025) && lv > 5;
  if (typed && right > 0 && String(right).length <= 8) return { t: "num", q: exact ? q : `${q} ${HINT(f)}`, a: right, tol: exact ? unit * 0.05 : Math.max(unit * 1.01, right * 0.003), pre: f.pre, post: f.post, why };
  const out: number[] = [], apart = Math.max(unit * 0.9, exact ? 0 : Math.abs(right) * 0.012);
  const add = (v: number) => { const x = +v.toFixed(f.d); if (out.length < 3 && Number.isFinite(x) && [right, ...out].every((y) => Math.abs(y - x) > apart)) out.push(x); };
  wrong.forEach(add);
  for (const k of r.mix([0.5, 2, 1.25, 0.8, 1.5, 0.7])) add(right * k);
  for (let i = 1; out.length < 3; i++) add(right + i * Math.max(unit, Math.abs(right) * 0.1));
  const opts = r.mix([right, ...out]);
  return { t: "pick", q, opts: opts.map((v) => show(v, f)), a: opts.indexOf(right), why };
}

/* Hand-written questions */
export const pk = (q: string, right: string, wrong: string[], why: string): Gen => (r) => { const opts = r.mix([right, ...wrong]); return { t: "pick", q, opts, a: opts.indexOf(right), why }; };
export const bd = (q: string, lead: string, a: string[], extra: string[], why: string): Gen => (r) => {
  let tiles = r.mix([...a, ...extra]);
  while (a.every((x, i) => tiles[i] === x)) tiles = [...tiles.slice(1), tiles[0]];
  return { t: "build", q, lead, tiles, a, why };
};
/** Slide along one of the real curves until it shows a target value. */
export const sl = (curve: CurveId, min: number, max: number, step: number, from: number, to: number, q: (y: string) => string, why: (x: string, y: string) => string): Gen => (r) => {
  const c = CURVES[curve], a = r.int(from, to, step), y = c.y(c.f(a));
  let tol = step;
  for (let k = 1; k <= 3; k++) if ([a - k * step, a + k * step].some((x) => x >= min && x <= max && c.y(c.f(x)) === y)) tol = Math.max(tol, k * step);
  return { t: "slide", q: q(y), curve, min, max, step, start: Math.abs(a - min) > tol ? min : max, a, tol, why: why(c.x(a), y) };
};
export const slides = {
  inflation: sl("inflation", 0, 40, 1, 6, 32, (y) => `At 5% inflation, slide to the year when $100 buys only about ${y} worth.`, (x, y) => `${x}. $100 ÷ 1.05 for each year leaves about ${y} of buying power.`),
  compound: sl("compound", 0, 30, 1, 6, 28, (y) => `$1,000 grows 10% a year. Slide to the year it reaches about ${y}.`, (x, y) => `${x}. $1,000 × 1.10, once for each year, gives about ${y}.`),
  diversify: sl("diversify", 1, 30, 1, 2, 6, (y) => `Each stock wobbles 40% a year and they move together a bit. Slide to the number of stocks that brings the wobble down to ${y}.`, (x, y) => `${x} gets you to ${y}. The first few stocks do most of the work.`),
  drawdown: sl("drawdown", 5, 90, 5, 20, 80, (y) => `Slide to the loss that needs a ${y} gain just to break even.`, (x, y) => `${x} and you need ${y}. The gain is measured from a smaller pile.`),
  leverage: sl("leverage", 1, 5, 0.5, 1.5, 4.5, (y) => `The market drops 20%. Slide to the leverage that leaves you with ${y} of your $100.`, (x, y) => `At ${x}, a 20% drop is multiplied, so ${y} is left.`),
  present: sl("present", 0, 20, 1, 2, 16, (y) => `Slide to the discount rate that makes $100 in ten years worth about ${y} today.`, (x, y) => `At a ${x}, $100 ÷ (1 + rate) ten times over is about ${y}.`),
  bond: sl("bond", 0, 12, 0.5, 1, 11, (y) => `A 10-year bond pays a 5% coupon on $100. Slide to the yield that prices it near ${y}.`, (x, y) => `At a ${x}, the price is about ${y}. Yields up, prices down.`),
  call: sl("call", 30, 90, 1, 53, 82, (y) => `You paid $5 for a $50 call. Slide to the share price at expiry that makes your profit ${y}.`, (x, y) => `${x}. The call is worth the price minus $50, then take off the $5 you paid: ${y}.`),
  put: sl("put", 10, 70, 1, 18, 47, (y) => `You paid $5 for a $50 put. Slide to the share price at expiry that makes your profit ${y}.`, (x, y) => `${x}. The put is worth $50 minus the price, then take off the $5 you paid: ${y}.`),
  bell: sl("bell", 0.25, 3, 0.25, 0.5, 2, (y) => `On a normal bell curve, slide to the range that holds about ${y} of the days.`, (x, y) => `${x} covers about ${y}. One, two and three standard deviations hold roughly 68%, 95% and 99.7%.`),
  kelly: sl("kelly", 0, 60, 5, 20, 20, () => "You win 60% of even-money bets. Slide to the bet size that grows your money fastest.", () => "Kelly says 2 × 60% − 100% = 20%. Bet more and growth falls again."),
};

/* Candles */
const body = (c: Candle) => c[3] - c[0], span = (c: Candle) => c[1] - c[2];
function candles(r: Rng, n = 6): Candle[] {
  let p = r.int(20, 90);
  return Array.from({ length: n }, () => {
    const o = p, c = Math.max(4, +(o + (r.n() - 0.5) * o * 0.12).toFixed(1)), pad = () => +(o * (0.004 + r.n() * 0.025)).toFixed(1);
    p = c;
    return [o, +(Math.max(o, c) + pad()).toFixed(1), +Math.max(1, Math.min(o, c) - pad()).toFixed(1), c] as Candle;
  });
}
const top = (cs: Candle[], score: (c: Candle) => number, lead = 1.25): number | null => { const s = cs.map(score), i = s.indexOf(Math.max(...s)), next = Math.max(...s.filter((_, j) => j !== i)); return s[i] > 0 && s[i] > next * lead ? i : null; };
const tap = (q: string, score: (c: Candle) => number, why: (c: Candle, i: number) => string): Gen => (r) => { for (;;) { const cs = candles(r), a = top(cs, score); if (a !== null) return { t: "tap", q, candles: cs, a, why: why(cs[a], a) }; } };
export const taps = {
  up: tap("Tap the day with the biggest rise from open to close.", (c) => body(c), (c, i) => `Candle ${i + 1} opened at ${m(c[0])} and closed at ${m(c[3])}, up ${m(body(c))}.`),
  down: tap("Tap the day with the biggest fall from open to close.", (c) => -body(c), (c, i) => `Candle ${i + 1} opened at ${m(c[0])} and closed at ${m(c[3])}, down ${m(-body(c))}.`),
  range: tap("Tap the day that travelled furthest between its high and its low.", span, (c, i) => `Candle ${i + 1} ran from ${m(c[2])} to ${m(c[1])}. The wicks show the full range.`),
  gapless: tap("Tap the day that reached the highest price.", (c) => c[1] ** 24, (c, i) => `Candle ${i + 1}'s upper wick tops out at ${m(c[1])}. The high is the tip of the wick, not the body.`),
  stop: ((r) => {
    for (;;) {
      const cs = candles(r, 7), level = Math.floor(Math.min(...cs.slice(0, 3).map((c) => c[2]))) - r.int(0, 2), a = cs.findIndex((c) => c[2] <= level);
      if (a > 2 && level > 2) return { t: "tap", q: `You hold shares with a stop at $${level}. Tap the first day the stop triggers.`, candles: cs, level, a, why: `Candle ${a + 1} dipped to ${m(cs[a][2])}, at or below $${level}. A stop reacts to the low, not the close.` };
    }
  }) as Gen,
};
