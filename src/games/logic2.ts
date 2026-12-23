import { nn, type Rng } from "../tracks/kit";
import { IDEAS } from "../tracks";
import { clamp } from "./logic";

/* The rules behind the action games. No React here, so every one can be tested. */

/* ---- Cape run: quick sums at flying speed ---- */
export interface Sum { q: string; right: string; wrong: string; }
const pct = (v: number) => `${nn(v, 2)}%`, cash = (v: number, s = "$") => `${s}${v.toLocaleString(s === "₹" ? "en-IN" : "en-US", { maximumFractionDigits: 2 })}`;
export function makeSum(r: Rng, lv: number, tag: string): Sum {
  const kinds: Record<string, (() => Sum)[]> = {
    tax: [() => { const x = r.int(2, 40) * 1000, k = r.of([5, 10, 15, 20, 30]); return { q: `${k}% tax on ${cash(x, "₹")}`, right: cash((x * k) / 100, "₹"), wrong: cash((x * k) / 100 * r.of([0.5, 2, 10, 0.1]), "₹") }; }],
    markets: [() => { const b = r.int(8, 32) * 1000, k = r.of([0.25, 0.5, 1, 1.5, 2, 3]); return { q: `${nn((b * k) / 100)} points on ${b.toLocaleString("en-IN")}`, right: pct(k), wrong: pct(k * r.of([10, 0.5, 2])) }; }],
    unit: [() => { const c = r.int(2, 20) * 10, k = r.int(2, 6); return { q: `LTV ${cash(c * k)}, CAC ${cash(c)}`, right: `${k}x`, wrong: `${k + r.of([-1, 1, 2])}x` }; }],
    runway: [() => { const b = r.int(2, 25) * 10, n = r.int(3, 24); return { q: `${cash(b * n)}k cash, ${cash(b)}k burn`, right: `${n} months`, wrong: `${n + r.of([-2, 2, 5, 10])} months` }; }],
  };
  const any: (() => Sum)[] = [
    () => { const x = r.int(2, lv > 10 ? 48 : 20) * 10, k = r.of([5, 10, 20, 25, 50]); return { q: `${k}% of ${cash(x)}`, right: cash((x * k) / 100), wrong: cash((x * k) / 100 * r.of([2, 0.5, 10])) }; },
    () => { const a = r.of([20, 40, 50, 80, 100, 200]), k = r.of([10, 20, 25, 50]); return { q: `${cash(a)} rises ${k}%`, right: cash(a * (1 + k / 100)), wrong: cash(a + k === a * (1 + k / 100) ? a + k * 2 : a + k) }; },
    () => { const a = r.of([40, 50, 80, 100, 200]), k = r.of([10, 25, 50]); return { q: `${cash(a)} falls ${k}%`, right: cash(a * (1 - k / 100)), wrong: cash(a - k === a * (1 - k / 100) ? a - k * 1.5 : Math.max(1, a - k)) }; },
    () => { const k = r.of([2, 3, 4, 6, 8, 9, 12]); return { q: `Years to double at ${k}%`, right: `${72 / k}`, wrong: `${72 / k + r.of([-3, 4, 6, 10])}` }; },
    () => { const [k, b] = r.of([[50, 100], [20, 25], [10, 11.1], [75, 300], [25, 33.3]]); return { q: `Down ${k}%. Gain to recover?`, right: pct(b), wrong: pct(k) }; },
  ];
  const s = r.of(kinds[tag] ?? any)(); return s.right === s.wrong ? { ...s, wrong: s.right.replace(/\d/, (d) => `${(+d % 9) + 1}`) } : s;
}
/** Which opening is right for each gate, never more than twice the same way running. */
export const makeGates = (r: Rng, lv: number, tag: string, n: number) => { const out: (Sum & { top: boolean })[] = []; for (let i = 0; i < n; i++) { let s = makeSum(r, lv, tag); for (let k = 0; k < 8 && out.some((o) => o.q === s.q); k++) s = makeSum(r, lv, tag); let top = r.n() < 0.5; if (i > 1 && out[i - 1].top === top && out[i - 2].top === top) top = !top; out.push({ ...s, top }); } return out; };

/* ---- Whack the fee, and slice the spending ---- */
export const WHACK: Record<string, { ask: string; bad: string[]; good: string[] }> = {
  fees: { ask: "Whack every sneaky fee. Leave the good stuff alone.", bad: ["Exit load", "Seller's cut", "Account fee", "1.8% yearly fee", "Transfer fee", "Paper bill fee", "Hidden markup", "Inactivity fee"], good: ["Interest for you", "Dividend", "Refund", "Bonus units", "Free transfer"] },
  pay: { ask: "Whack the scams. Leave the real ones.", bad: ["Enter PIN to receive", "You won ₹5 lakh", "KYC expires today", "Police video call", "Scan to get paid", "Share the OTP", "Lend your account"], good: ["Salary credited", "Your bill is paid", "Statement ready", "Call 1930 for help", "UPI limit set"] },
  defi: { ask: "Whack the traps. Leave the normal parts.", bad: ["Send 1, get 2 back", "Share your 12 words", "9,000% yield", "Approve unlimited", "Locked withdrawals", "Unknown airdrop"], good: ["Network fee", "Test payment", "Hardware wallet", "Audit report", "Backup copy"] },
  anchor: { ask: "Whack the pressure tricks. Leave the facts.", bad: ["Only 2 left!", "Was $199", "Ends tonight!", "70% off (of what?)", "37 people viewing", "Free* gift"], good: ["Price per kilo", "2 year warranty", "Return in 30 days", "Weight 400 g", "Total with tax"] },
};
export const SPEND = { wants: ["Taxi for 1 km", "4th streaming app", "Phone upgrade", "Impulse shoes", "Gym you skip", "Late delivery fee", "Game skins", "Designer mug", "Daily fancy coffee", "Express shipping"], needs: ["Rent", "Medicine", "Power bill", "Groceries", "Health cover", "School fees", "Bus pass", "Loan payment"] };
/** Right hits minus wrong ones, out of everything that should have been hit. */
export const hitScore = (hits: number, wrong: number, total: number) => clamp((hits - wrong * 1.2) / Math.max(1, total));

/* ---- Pairs ---- */
export function makePairs(r: Rng, n: number, skill?: string, track?: string) {
  const near = IDEAS.filter((i) => i.skillId === skill), wide = IDEAS.filter((i) => !track || i.skillId.startsWith(`${track}.`)), pool = near.length ? near : wide.length ? wide : IDEAS;
  const pick = r.mix(pool.filter((i) => i.meaning.length <= 58)).slice(0, n);
  return r.mix(pick.flatMap((i, k) => [{ k, text: i.term, term: true }, { k, text: i.meaning, term: false }]));
}
export const pairScore = (turns: number, pairs: number) => clamp(1.15 - (turns - pairs) / (pairs * 2.4));

/* ---- Double up: the doubling game ---- */
export type Grid = (number | 0)[];
export const N = 4;
const lineAt = (dir: number, i: number) => Array.from({ length: N }, (_, k) => (dir === 0 ? i * N + k : dir === 1 ? i * N + (N - 1 - k) : dir === 2 ? k * N + i : (N - 1 - k) * N + i));
/** Slides everything one way (0 left, 1 right, 2 up, 3 down). Equal neighbours merge once, into double. */
export function slide(g: Grid, dir: number): { grid: Grid; moved: boolean; merged: number[] } {
  const grid = [...g], merged: number[] = [];
  for (let i = 0; i < N; i++) {
    const at = lineAt(dir, i), row = at.map((k) => g[k]).filter(Boolean), out: number[] = [];
    for (let k = 0; k < row.length; k++) if (row[k] === row[k + 1]) { out.push(row[k] * 2); merged.push(at[out.length - 1]); k++; } else out.push(row[k]);
    at.forEach((k, j) => { grid[k] = out[j] ?? 0; });
  }
  return { grid, moved: grid.some((v, k) => v !== g[k]), merged };
}
export const drop = (g: Grid, r: Rng): Grid => { const free = g.flatMap((v, i) => (v ? [] : [i])); if (!free.length) return g; const out = [...g]; out[r.of(free)] = r.n() < 0.88 ? 1 : 2; return out; };
export const stuck = (g: Grid) => [0, 1, 2, 3].every((d) => !slide(g, d).moved);
export const doublings = (best: number) => Math.round(Math.log2(Math.max(1, best)));

/* ---- Leverage tower ---- */
/** Each block you stack borrows another times your money. Bad stacking weakens the whole thing. */
export const cushion = (blocks: number, grip: number) => (blocks < 1 ? 100 : (100 / blocks) * grip);
export const tallest = (fall: number) => Math.max(1, Math.ceil(100 / fall) - 1);
export const towerScore = (blocks: number, grip: number, fall: number) => (blocks < 1 ? 0 : cushion(blocks, grip) > fall ? clamp(0.25 + 0.75 * (blocks / tallest(fall))) : 0.1);

/* ---- Ride the bubble ---- */
/** How high it gets before it pops. Half of them never reach double. */
export const popAt = (r: Rng) => Math.min(12, Math.max(1.02, (1 / (1 - r.n() * 0.985)) ** 0.92));
export const steady = (pops: number[], at: number) => pops.reduce((n, p) => n + (p > at ? at : 0), 0) / pops.length;
export const bestSteady = (pops: number[]) => Math.max(...[1.2, 1.4, 1.6, 1.8, 2, 2.5, 3].map((a) => steady(pops, a)));
export const bubbleScore = (sold: number[], pops: number[]) => { const mine = sold.reduce((a, b) => a + b, 0) / Math.max(1, sold.length), safe = sold.filter((s) => s > 0).length / Math.max(1, sold.length); return clamp(0.5 * safe + 0.55 * (mine / Math.max(0.6, bestSteady(pops)))); };

/* ---- Buy on the beat ---- */
export function makeTune(r: Rng, n: number) { let p = 50; const out: number[] = []; for (let i = 0; i < n; i++) { p = clamp(p + (r.n() - 0.5) * 26 + (50 - p) * 0.12, 18, 88); out.push(Math.round(p)); } if (Math.max(...out) - Math.min(...out) < 20) out[Math.floor(n / 2)] = Math.max(18, Math.min(...out) - 22); return out; }
/** The same money each time, so the average cost is the harmonic mean. */
export const averageCost = (prices: number[], bought: boolean[]) => { const p = prices.filter((_, i) => bought[i]); return p.length ? p.length / p.reduce((s, x) => s + 1 / x, 0) : 0; };
export const beatMark = (off: number) => (off < 0.09 ? 1 : off < 0.18 ? 0.7 : off < 0.28 ? 0.35 : 0);

/* ---- Mine a block ---- */
/** A small, real one-way mixer. Not for security, but it behaves like the big ones: one change scrambles everything. */
export function hash(s: string): string {
  let a = 0x9e3779b9, b = 0x85ebca6b;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) ^ (b >>> 13); b = Math.imul(b + c, 0xc2b2ae35) ^ (a >>> 16); }
  a = Math.imul(a ^ (a >>> 15), 0x85ebca6b); b = Math.imul(b ^ (b >>> 13), 0xc2b2ae35); a ^= b >>> 16; b ^= a >>> 15;
  return ((a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0")).slice(0, 12);
}
export interface Block { from: string; to: string; amount: number; prev: string; nonce: number; }
export const hashOf = (b: Block) => hash(`${b.from}>${b.to}:${b.amount}|${b.prev}|${b.nonce}`);
export const mined = (h: string, zeros: number) => h.startsWith("0".repeat(zeros));
export const mine = (b: Block, zeros: number): Block => { let n = b.nonce; for (;;) { const t = { ...b, nonce: n }; if (mined(hashOf(t), zeros)) return t; n++; } };
/** After editing block `k`, it and everything after it stop fitting. */
export const brokenBy = (k: number, blocks: number) => Array.from({ length: blocks }, (_, i) => i >= k);

/* ---- Cook the books ---- */
export interface Line { name: string; v: number; total?: boolean; }
/** A statement whose inputs are checked and whose totals are worked out. One total has been changed. */
export function makeStatement(r: Rng, lv: number): { title: string; lines: Line[]; a: number; truth: number; how: string } {
  const kind = r.of(["profit", "cash", "balance"] as const), big = lv > 8 ? 1 : 10, R = (a: number, b: number) => r.int(a, b) * big;
  let lines: Line[], how: string[];
  if (kind === "profit") {
    const s = R(60, 95), c = R(20, 34), g = s - c, o = R(6, 14), op = g - o, i = R(1, 4), t = R(2, 5);
    lines = [{ name: "Sales", v: s }, { name: "Cost of goods", v: -c }, { name: "Gross profit", v: g, total: true }, { name: "Running costs", v: -o }, { name: "Operating profit", v: op, total: true }, { name: "Interest", v: -i }, { name: "Tax", v: -t }, { name: "Net profit", v: op - i - t, total: true }];
    how = [`${s} − ${c} = ${g}`, `${g} − ${o} = ${op}`, `${op} − ${i} − ${t} = ${op - i - t}`];
  } else if (kind === "cash") {
    const p = R(20, 40), d = R(3, 9), u = R(4, 12), op = p + d - u, e = R(5, 12), a = R(10, 30);
    lines = [{ name: "Net profit", v: p }, { name: "Depreciation added back", v: d }, { name: "Unpaid customer bills", v: -u }, { name: "Operating cash", v: op, total: true }, { name: "New equipment", v: -e }, { name: "Free cash flow", v: op - e, total: true }, { name: "Cash at the start", v: a }, { name: "Cash at the end", v: a + op - e, total: true }];
    how = [`${p} + ${d} − ${u} = ${op}`, `${op} − ${e} = ${op - e}`, `${a} + ${op - e} = ${a + op - e}`];
  } else {
    const c = R(10, 30), s = R(10, 25), b = R(20, 50), tot = c + s + b, l = R(8, 20), n = R(6, 15);
    lines = [{ name: "Cash", v: c }, { name: "Stock", v: s }, { name: "Buildings", v: b }, { name: "Total assets", v: tot, total: true }, { name: "Loans", v: l }, { name: "Unpaid bills", v: n }, { name: "Total debts", v: l + n, total: true }, { name: "Owners' share", v: tot - l - n, total: true }];
    how = [`${c} + ${s} + ${b} = ${tot}`, `${l} + ${n} = ${l + n}`, `${tot} − ${l + n} = ${tot - l - n}`];
  }
  const totals = lines.flatMap((l, i) => (l.total ? [i] : [])), k = r.int(0, 2), a = totals[k], truth = lines[a].v, off = (lv > 8 ? r.of([1, 2, 3, 10, -2, -1, -10]) : r.of([10, 20, 30, 100, -20])) * 1;
  return { title: { profit: "Income statement", cash: "Cash flow", balance: "Balance sheet" }[kind], lines: lines.map((l, i) => (i === a ? { ...l, v: truth + off } : l)), a, truth, how: how[k] };
}
/** What a total should be: the run of lines it adds up, using true totals along the way. */
export function recompute(s: { title: string; lines: Line[]; a: number; truth: number }, i: number): number {
  const v = s.lines.map((l, k) => (k === s.a ? s.truth : l.v));
  if (s.title === "Income statement") return i === 2 ? v[0] + v[1] : i === 4 ? v[2] + v[3] : v[4] + v[5] + v[6];
  if (s.title === "Cash flow") return i === 3 ? v[0] + v[1] + v[2] : i === 5 ? v[3] + v[4] : v[6] + v[5];
  return i === 3 ? v[0] + v[1] + v[2] : i === 6 ? v[4] + v[5] : v[3] - v[6];
}
/** The totals recomputed from the checked inputs. Used by the tests to prove there is exactly one lie. */
export const lies = (s: ReturnType<typeof makeStatement>) => s.lines.flatMap((l, i) => (l.total && recompute(s, i) !== l.v ? [i] : []));

/* ---- Draw the line ---- */
export interface Slope { pts: number[]; a: number; b: number; side: 1 | -1; hold: boolean; after: number[]; }
/** Prices that keep touching one straight line. `side` 1 means the line is a floor, -1 a ceiling. */
export function makeSlope(r: Rng, lv: number): Slope {
  const n = 34, side = r.of([1, -1] as const), a = side > 0 ? r.int(20, 42) : r.int(58, 80), b = ((r.n() - 0.35) * 34 * side) / n, noise = 9 + lv * 0.35, pts: number[] = [], touch = r.mix([r.int(2, 5), r.int(10, 14), r.int(19, 23), r.int(28, 31)]).slice(0, lv > 12 ? 3 : 4);
  for (let i = 0; i < n; i++) { const d = Math.min(...touch.map((t) => Math.abs(t - i))); pts.push(clamp(a + b * i + side * (d === 0 ? 0 : 3 + Math.min(1, d / 3) * noise * (0.55 + r.n() * 0.6)), 3, 97)); }
  const hold = r.n() < 0.62, after = Array.from({ length: 8 }, (_, i) => { const base = a + b * (n + i); return clamp(hold ? base + side * (2 + Math.abs(i - 1) * 2.6 + r.n() * 3) : base - side * (i < 1 ? -2 : i * 2.7 + r.n() * 3), 2, 98); });
  return { pts, a, b, side, hold, after };
}
/** How far apart two lines are across the chart, from 1 (the same) down to 0. */
export const lineScore = (s: Pick<Slope, "a" | "b">, y0: number, y1: number, n = 33) => { const off = (Math.abs(s.a - y0) + Math.abs(s.a + s.b * n - y1)) / 2; return clamp(1.12 - off / 13); };

/* ---- Cut the pie ---- */
export interface Slice { ask: string; a: number; note: string; who: string; }
export function makeSlice(r: Rng, lv: number, tag: string): Slice {
  const m = (v: number) => `$${nn(v, 1)}m`, all: Record<string, () => Slice> = {
    value: () => { const pre = r.int(3, 18), i = r.int(1, 6), a = (100 * i) / (pre + i); return { ask: `An investor puts ${m(i)} into a company worth ${m(pre)} before the deal. Cut their slice.`, a, who: "Investor", note: `${i} ÷ (${pre} + ${i}) = ${nn(a, 1)}%. Always divide by the value after the money lands.` }; },
    dilute: () => { const o = r.int(8, 16) * 5, s = r.of([10, 15, 20, 25]), a = (o * (100 - s)) / 100; return { ask: `You own ${o}%. A new round sells ${s}% of the company. Cut what you own now.`, a, who: "You", note: `${o}% × ${nn(1 - s / 100)} = ${nn(a, 1)}%. Everyone shrinks by the same fraction.` }; },
    terms: () => { const i = r.int(2, 8), s = r.of([20, 25, 30]), x = i + r.int(2, 24), take = Math.max(i, (x * s) / 100), a = (100 * take) / x; return { ask: `An investor put in ${m(i)} for ${s}%, and gets their money back first. The company sells for ${m(x)}. Cut the part they take.`, a, who: "Investor", note: take === i ? `Their ${s}% would be ${m((x * s) / 100)}, so they take their ${m(i)} back instead. That's ${nn(a, 1)}% of the sale.` : `Their ${s}% is worth ${m((x * s) / 100)}, more than the ${m(i)} they put in. They take the share.` }; },
  };
  const f = all[tag] ?? all[r.of(lv > 6 ? ["value", "dilute", "terms"] : ["value", "dilute"])];
  return f();
}
