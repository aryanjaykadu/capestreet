import { rng } from "../tracks/kit";
import { build, buildTree, type Built } from "./ops";
import { Oops, type Node } from "./lang";
import type { Panel } from "./market";

/** Five made-up companies with whole-number prices, small enough to check in your head. The last six days are written by hand, so every idea in the Type school shows up in them. */
interface Co { name: string; sector: number; close: number[]; open: number; high: number; low: number; volume: number; usual: number; value: number; profit: number; shares: number; /** How the longer past leaned, a day. */ lean: number; }
export const SECTOR5 = ["Banks", "Tech"], DAYS5 = 270;
const CO: Co[] = [
  { name: "River Bank", sector: 0, close: [100, 101, 102, 101, 103, 104], open: 102, high: 105, low: 101, volume: 120_000, usual: 125_000, value: 1.1, profit: 0.14, shares: 5e6, lean: 0.0016 },
  { name: "Amber Bank", sector: 0, close: [60, 58, 57, 55, 54, 51], open: 54, high: 55, low: 50, volume: 340_000, usual: 200_000, value: 1.4, profit: 0.04, shares: 2e7, lean: -0.003 },
  { name: "Orbit Labs", sector: 1, close: [200, 204, 199, 203, 207, 230], open: 210, high: 236, low: 209, volume: 900_000, usual: 300_000, value: 0.2, profit: 0.22, shares: 1.2e7, lean: 0.0035 },
  { name: "Coral Labs", sector: 1, close: [80, 80, 81, 80, 80, 80], open: 81, high: 82, low: 79, volume: 45_000, usual: 50_000, value: 0.7, profit: 0.17, shares: 3e6, lean: 0.0002 },
  { name: "Lotus Labs", sector: 1, close: [150, 146, 147, 143, 139, 141], open: 138, high: 142, low: 136, volume: 210_000, usual: 230_000, value: 0.45, profit: 0.11, shares: 8e6, lean: -0.001 },
];
/** Fills in every column of a small market from closing prices and a little noise. */
export function smallMarket(cos: Co[], days: number, seed: string): Panel {
  const N = cos.length, r = rng(seed), F = () => new Float64Array(days * N), f = { open: F(), high: F(), low: F(), close: F(), volume: F(), returns: F(), vwap: F(), cap: F(), value: F(), profit: F() };
  cos.forEach((co, c) => {
    const px = [...co.close]; while (px.length < days + 1) { const now = px[0]; px.unshift(Math.max(5, Math.round(now / (1 + co.lean + (r.n() - 0.5) * 0.03)) + (r.n() < 0.25 ? r.int(-1, 1) : 0))); }
    for (let d = 0; d < days; d++) {
      const k = d * N + c, now = px[d + 1], was = px[d], today = d === days - 1, open = today ? co.open : Math.round(was + (now - was) * r.n()), high = today ? co.high : Math.max(open, now) + r.int(0, 2), low = today ? co.low : Math.max(1, Math.min(open, now) - r.int(0, 2));
      f.open[k] = open; f.high[k] = high; f.low[k] = low; f.close[k] = now; f.returns[k] = now / was - 1; f.vwap[k] = (high + low + 2 * now) / 4; f.volume[k] = today ? co.volume : Math.round((co.usual * (0.85 + r.n() * 0.3)) / 1000) * 1000; f.cap[k] = co.shares * now; f.value[k] = (co.value * co.close.at(-1)!) / now; f.profit[k] = co.profit;
    }
  });
  return { names: cos.map((c) => c.name), sector: cos.map((c) => c.sector), sectors: SECTOR5, days, split: days - 1, fields: f };
}
let made: Panel | null = null;
export const five = () => (made ??= smallMarket(CO, DAYS5, "cape-five"));
/** Today's five for a puzzle: new numbers each date, with nobody on the same price. */
export function fiveOf(seed: string): Panel {
  const r = rng(seed), base = r.mix([40, 60, 80, 100, 120, 150, 200, 240]).slice(0, 5), moves = r.mix([-12, -7, -4, -2, 3, 5, 8, 11]).slice(0, 5), vols = r.mix([30, 80, 140, 260, 420, 700]).slice(0, 5), vals = r.mix([0.2, 0.4, 0.6, 0.9, 1.2, 1.5]).slice(0, 5), prof = r.mix([0.03, 0.08, 0.12, 0.16, 0.21, 0.26]).slice(0, 5);
  return smallMarket(CO.map((c, i) => { const open = base[i] + r.int(-3, 3), now = open + moves[i], up = r.int(1, 6), down = r.int(1, 6), tail = [5, 4, 3, 2, 1].map((k) => Math.max(5, open + r.int(-k, k))); return { ...c, open, high: Math.max(open, now) + up, low: Math.min(open, now) - down, close: [...tail, now], volume: vols[i] * 1000, usual: r.of([60, 120, 200, 300]) * 1000, value: vals[i], profit: prof[i] }; }), 40, seed);
}

const today = (b: Built, p: Panel): number[] => [...b.run(p).slice(-p.names.length)];
/** Today's score for each of the five, or null if the line doesn't run yet. */
export function scores(src: string, p: Panel = five()): number[] | null { try { return today(build(src), p); } catch (e) { if (e instanceof Oops) return null; throw e; } }
export function treeScores(tree: Node, p: Panel = five()): number[] | null { try { return today(buildTree(tree), p); } catch (e) { if (e instanceof Oops) return null; throw e; } }
/** Numbers the way a person would write them down. */
export function neat(v: number): string { if (!Number.isFinite(v)) return "none"; const a = Math.abs(v), s = a >= 1e9 ? `${+(a / 1e9).toFixed(2)}bn` : a >= 1e6 ? `${+(a / 1e6).toFixed(1)}m` : a >= 1000 ? Math.round(a).toLocaleString("en-US") : String(+a.toFixed(a >= 100 ? 1 : a >= 1 ? 2 : 3)); return `${v < 0 && +s !== 0 ? "−" : ""}${s}`; }
