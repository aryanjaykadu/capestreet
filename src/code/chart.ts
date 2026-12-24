import type { Pic } from "./run";
/** Works out where everything in a learner's chart goes. The drawing itself is in Pics.tsx. */
export const WIDE = 340, TALL = 170, PAD = { l: 8, r: 8, t: 22, b: 22 };
export interface Spot { x: number; y: number; v: number; }
export interface Plan { /** Unbroken runs of points, for each line. Gaps split them. */ runs: Spot[][][]; bars: { x: number; y: number; w: number; h: number; v: number; line: number; i: number }[]; /** Height of zero, when it's in the picture. */ zero: number | null; high: Spot | null; low: Spot | null; }
export const short = (v: number) => { const a = Math.abs(v), s = a >= 1e6 ? `${+(a / 1e6).toFixed(1)}M` : a >= 1000 ? Math.round(a).toLocaleString("en-US") : String(+a.toFixed(a < 1 ? 3 : a < 100 ? 2 : 1)); return `${v < 0 && s !== "0" ? "−" : ""}${s}`; };
export function plan(p: Pick<Pic, "kind" | "lines">): Plan {
  const all = p.lines.flat().filter((v): v is number => v !== null && Number.isFinite(v)); if (!all.length) return { runs: [], bars: [], zero: null, high: null, low: null };
  const bars = p.kind === "bars"; let lo = Math.min(...all), hi = Math.max(...all); if (bars) { lo = Math.min(0, lo); hi = Math.max(0, hi); } if (lo === hi) { lo -= 1; hi += 1; }
  const n = Math.max(...p.lines.map((l) => l.length)), w = WIDE - PAD.l - PAD.r, y = (v: number) => PAD.t + ((hi - v) / (hi - lo)) * (TALL - PAD.t - PAD.b), slot = w / n, x = (i: number) => (bars ? PAD.l + slot * (i + 0.5) : n < 2 ? WIDE / 2 : PAD.l + (w * i) / (n - 1));
  const spots = p.lines.map((l) => l.map((v, i) => (v === null || !Number.isFinite(v) ? null : { x: x(i), y: y(v), v }))), flat = spots.flat().filter((s) => s !== null), zero = lo <= 0 && hi >= 0 ? y(0) : null, one = (slot * 0.76) / p.lines.length;
  return { runs: bars ? [] : spots.map((l) => { const out: Spot[][] = []; let run: Spot[] = []; for (const s of [...l, null]) { if (s) run.push(s); else if (run.length) { out.push(run); run = []; } } return out; }), bars: bars ? spots.flatMap((l, k) => l.flatMap((s, i) => (s ? [{ x: s.x - slot * 0.38 + k * one, w: Math.max(1, one - 1), y: Math.min(s.y, y(0)), h: Math.max(1.5, Math.abs(s.y - y(0))), v: s.v, line: k, i }] : []))) : [], zero, high: flat.reduce((a, b) => (b.v > a.v ? b : a)), low: flat.reduce((a, b) => (b.v < a.v ? b : a)) };
}
