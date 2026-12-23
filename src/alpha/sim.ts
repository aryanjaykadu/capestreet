import type { Grid } from "./ops";
import type { Panel } from "./market";

/** Trades a signal: each evening it buys the high scores and bets against the low ones, equal money each way, then waits a day to see what happened. */
export interface Stats { sharpe: number; ret: number; vol: number; dd: number; turn: number; win: number; fitness: number; margin: number; days: number; }
export interface Report { all: Stats; train: Stats; exam: Stats; curve: number[]; daily: number[]; top: number; long: [string, number][]; short: [string, number][]; empty: boolean; }
export const COST = 0.0005, YEAR = 252;
const stats = (d: number[], turn: number[]): Stats => { const n = d.length, m = n ? d.reduce((a, b) => a + b, 0) / n : 0, s = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1)); let v = 1, hi = 1, dd = 0; for (const x of d) { v *= 1 + x; hi = Math.max(hi, v); dd = Math.max(dd, 1 - v / hi); } const ret = m * YEAR, sharpe = s ? (m / s) * Math.sqrt(YEAR) : 0, t = turn.length ? turn.reduce((a, b) => a + b, 0) / turn.length : 0, act = d.filter((x) => x !== 0); return { sharpe, ret, vol: s * Math.sqrt(YEAR), dd, turn: t, win: act.length ? act.filter((x) => x > 0).length / act.length : 0, fitness: sharpe * Math.sqrt(Math.abs(ret) / Math.max(t, 0.125)), margin: t ? (m / t) * 1e4 : 0, days: n }; };

export function simulate(p: Panel, x: Grid, cost = COST): Report {
  const N = p.names.length, w = new Float64Array(N), daily: number[] = [], turn: number[] = [], curve = [1]; let top = 0, began = false, start = 0, last = new Float64Array(N);
  for (let d = 0; d < p.days - 1; d++) {
    let sum = 0, n = 0; for (let c = 0; c < N; c++) { const v = x[d * N + c]; if (Number.isFinite(v)) { sum += v; n++; } } const m = n ? sum / n : 0, next = new Float64Array(N); let gross = 0; if (n >= 5) for (let c = 0; c < N; c++) { const v = x[d * N + c]; if (Number.isFinite(v)) { next[c] = v - m; gross += Math.abs(next[c]); } }
    if (gross > 1e-12) { for (let c = 0; c < N; c++) next[c] /= gross; if (!began) { began = true; start = d; } } else next.fill(0);
    let traded = 0, r = 0; for (let c = 0; c < N; c++) { traded += Math.abs(next[c] - w[c]); const q = p.fields.returns[(d + 1) * N + c]; r += next[c] * (Number.isFinite(q) ? q : 0); if (began) top = Math.max(top, Math.abs(next[c])); w[c] = next[c]; } last = next; const net = r - traded * cost; daily.push(net); turn.push(traded); curve.push(curve[curve.length - 1] * (1 + net));
  }
  const cut = (a: number, b: number) => stats(daily.slice(a, b), turn.slice(Math.min(a + 1, b), b)), from = Math.min(start, p.split - 60), order = [...last].map((v, i) => [p.names[i], v] as [string, number]).sort((a, b) => b[1] - a[1]);
  return { all: cut(from, daily.length), train: cut(from, p.split - 1), exam: cut(p.split - 1, daily.length), curve, daily, top, long: order.slice(0, 4), short: order.slice(-4).reverse(), empty: !began };
}
export function correlation(a: number[], b: number[]): number { const n = Math.min(a.length, b.length), x = a.slice(-n), y = b.slice(-n), mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n; let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { p += (x[i] - mx) * (y[i] - my); q += (x[i] - mx) ** 2; r += (y[i] - my) ** 2; } return q && r ? p / Math.sqrt(q * r) : 0; }

export interface Check { id: string; ok: boolean; label: string; fix: string; }
/** The same kind of bar a real research team sets before a signal gets money. */
export function checks(r: Report, back: number, others: number[][] = []): Check[] {
  const t = r.train, same = Math.max(0, ...others.map((o) => correlation(o, r.daily)));
  return [
    { id: "sharpe", ok: t.sharpe >= 1.25, label: `Sharpe ${t.sharpe.toFixed(2)}, needs 1.25`, fix: t.sharpe < -0.6 ? "It loses steadily, so the opposite might work. Put a minus in front." : "The gains are small next to the wobble. Smooth it, or combine two ideas." },
    { id: "turn", ok: t.turn >= 0.01 && t.turn <= 0.7, label: `Trades ${Math.round(t.turn * 100)}% a day, limit 70%`, fix: t.turn > 0.7 ? "It trades so much that costs eat it. Wrap it in decay(…, 5) or use longer windows." : "It never changes its mind. Use something that moves." },
    { id: "fit", ok: t.fitness >= 1, label: `Fitness ${t.fitness.toFixed(2)}, needs 1`, fix: "Fitness rewards profit for each trade made. Trade less for the same gain." },
    { id: "one", ok: r.top <= 0.1, label: `Biggest bet ${(r.top * 100).toFixed(1)}%, limit 10%`, fix: "One company has too much of the money. Try rank(…)." },
    { id: "exam", ok: r.exam.sharpe >= Math.max(0.5, t.sharpe * 0.3), label: `Unseen year Sharpe ${r.exam.sharpe.toFixed(2)}`, fix: "It worked in the years you practised on and faded in the one you didn't. That's overfitting, or a crowded idea." },
    ...(others.length ? [{ id: "new", ok: same < 0.7, label: `${Math.round(same * 100)}% like one you already have`, fix: "It's nearly a copy. A new idea is worth more than a polished old one." }] : []),
    ...(back > 260 ? [{ id: "back", ok: false, label: `Needs ${back} days of history`, fix: "Use shorter windows." }] : []),
  ];
}
