import { build, type Grid } from "./ops";
import { cutDays, practiceMarket, type Panel } from "./market";
import { five, neat, scores } from "./five";

/** Two signals are the same when they give the same scores, however they were spelled. */
export type Verdict = "same" | /** Bets the other way round. */ "opposite" | /** Same bets, other numbers. */ "bets" | /** Same order, other gaps. */ "order" | "different";
let part: Panel | null = null;
/** The last 420 days of the practice market. Enough to tell any two signals apart, and quick on a cheap phone. */
export const sample = () => (part ??= cutDays(practiceMarket(), practiceMarket().days - 420, practiceMarket().days));

export function compareGrids(a: Grid, b: Grid, N: number, skip = 0): Verdict {
  const days = a.length / N; let size = 0, seen = 0, both = 0, one = 0; for (let i = skip * N; i < b.length; i++) { const x = Number.isFinite(a[i]), y = Number.isFinite(b[i]); if (y) { size += Math.abs(b[i]); seen++; } if (x && y) both++; else if (x !== y) one++; }
  // A signal that has no opinion where the other one does isn't the same signal.
  if (!both || one > (both + one) * 0.002) return "different"; const tol = Math.max(1e-300, (size / seen) * 1e-7); let same = true, flip = true, bets = true, order = true;
  for (let d = skip; d < days && (same || flip || bets || order); d++) {
    const x: number[] = [], y: number[] = []; for (let c = 0; c < N; c++) { const i = d * N + c; if (Number.isFinite(a[i]) && Number.isFinite(b[i])) { x.push(a[i]); y.push(b[i]); if (Math.abs(a[i] - b[i]) > tol) same = false; } } if (x.length < 2) continue;
    const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length, gx = x.reduce((s, v) => s + Math.abs(v - mx), 0), gy = y.reduce((s, v) => s + Math.abs(v - my), 0), flat = (g: number, m: number) => g <= 1e-9 * Math.max(1e-9, Math.abs(m) * x.length);
    if (flat(gx, mx) !== flat(gy, my)) { bets = false; order = false; flip = false; } else if (!flat(gy, my)) { for (let i = 0; i < x.length; i++) { const u = (x[i] - mx) / gx, v = (y[i] - my) / gy; if (Math.abs(u - v) > 1e-7) bets = false; if (Math.abs(u + v) > 1e-7) flip = false; } const o = y.map((_, i) => i).sort((i, j) => y[i] - y[j]); for (let k = 1; k < o.length; k++) { const dx = x[o[k]] - x[o[k - 1]], dy = y[o[k]] - y[o[k - 1]]; if (dy > tol && dx <= 0) { order = false; break; } } }
  }
  return same ? "same" : bets ? "bets" : flip ? "opposite" : order ? "order" : "different";
}
/** Runs both on the practice market and says how they compare. Throws the usual advice if one of them doesn't run. */
export function compare(src: string, want: string, p: Panel = sample()): Verdict { const a = build(src), b = build(want); return compareGrids(a.run(p), b.run(p), p.names.length, Math.min(p.days - 20, Math.max(a.back, b.back) + 1)); }
export function sameSignal(src: string, want: string): boolean { try { return compare(src, want) === "same"; } catch { return false; } }
const WHY: Record<Exclude<Verdict, "same">, string> = { opposite: "That's the exact opposite. Look at the minus sign, or which one comes first.", bets: "Very close. It would place the same bets, but the numbers aren't the ones asked for.", order: "The order is right, but the numbers aren't the ones asked for.", different: "It runs, but it says something else." };
/** Marks a line against the one it should match, with an example from the five companies. Throws advice if it doesn't run. */
export function mark(src: string, want: string): { ok: boolean; text: string } {
  const v = compare(src, want); if (v === "same") return { ok: true, text: "" }; const a = scores(src), b = scores(want), p = five(), i = a && b ? b.findIndex((x, k) => Math.abs(x - a[k]) > 1e-9 * Math.max(1, Math.abs(x)) && neat(x) !== neat(a[k])) : -1;
  return { ok: false, text: `${WHY[v]}${i >= 0 ? ` For ${p.names[i]}, yours says ${neat(a![i])} and it should be ${neat(b![i])}.` : ""}` };
}
