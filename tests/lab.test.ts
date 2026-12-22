import { describe, expect, it } from "vitest";
import * as m from "../src/lab/math";

const mk = { spot: 100, T: 1, r: 0.05, vol: 0.2 };
const bar = (o: number, c = o, i = 0): m.Bar => ({ t: 1_700_000_000 + i * 86_400, o, h: Math.max(o, c), l: Math.min(o, c), c });

describe("options", () => {
  it("matches the textbook Black-Scholes case", () => {
    expect(m.blackScholes("call", 100, 100, 1, 0.05, 0.2).price).toBeCloseTo(10.4506, 4);
    expect(m.blackScholes("put", 100, 100, 1, 0.05, 0.2).price).toBeCloseTo(5.5735, 4);
  });
  it("respects put-call parity", () => {
    for (const [S, K, T, r, v] of [[100, 90, 0.5, 0.03, 0.35], [42, 60, 2, 0.01, 0.6], [250, 250, 0.02, 0.05, 0.15]])
      expect(m.blackScholes("call", S, K, T, r, v).price - m.blackScholes("put", S, K, T, r, v).price).toBeCloseTo(S - K * Math.exp(-r * T), 8);
  });
  it("has Greeks that agree with finite differences", () => {
    for (const kind of ["call", "put"] as const) {
      const f = (S = 105, T = 0.4, r = 0.04, v = 0.3) => m.blackScholes(kind, S, 100, T, r, v).price, g = m.blackScholes(kind, 105, 100, 0.4, 0.04, 0.3), h = 1e-3;
      expect(g.delta).toBeCloseTo((f(105 + h) - f(105 - h)) / (2 * h), 5);
      expect(g.gamma).toBeCloseTo((f(105 + 0.05) - 2 * f() + f(105 - 0.05)) / 0.05 ** 2, 4);
      expect(g.theta).toBeCloseTo((f(105, 0.4 - h) - f(105, 0.4 + h)) / (2 * h) / 365, 5);
      expect(g.vega).toBeCloseTo((f(105, 0.4, 0.04, 0.3 + h) - f(105, 0.4, 0.04, 0.3 - h)) / (2 * h) / 100, 5);
      expect(g.rho).toBeCloseTo((f(105, 0.4, 0.04 + h) - f(105, 0.4, 0.04 - h)) / (2 * h) / 100, 5);
    }
  });
  it("finds breakevens, limits and odds of a long call and a vertical", () => {
    const call = m.profile([{ kind: "call", side: 1, strike: 100, qty: 1 }], mk);
    expect(call.breakevens).toHaveLength(1);
    expect(call.breakevens[0]).toBeCloseTo(110.4506, 3);
    expect(call.maxGain).toBe(Infinity); expect(call.maxLoss).toBeCloseTo(-10.4506, 3);
    expect(call.pop).toBeCloseTo(1 - m.probBelow(110.4506, mk), 4);
    const v = m.profile([{ kind: "call", side: 1, strike: 100, qty: 1 }, { kind: "call", side: -1, strike: 110, qty: 1 }], mk);
    expect(v.maxGain - v.maxLoss).toBeCloseTo(10, 8); expect(v.breakevens[0]).toBeCloseTo(100 + v.cost, 8);
  });
  it("gives an iron condor two breakevens and a naked call unlimited loss", () => {
    const c = m.profile([{ kind: "put", side: 1, strike: 80, qty: 1 }, { kind: "put", side: -1, strike: 90, qty: 1 }, { kind: "call", side: -1, strike: 110, qty: 1 }, { kind: "call", side: 1, strike: 120, qty: 1 }], mk);
    expect(c.breakevens).toHaveLength(2); expect(c.maxGain).toBeCloseTo(-c.cost, 8); expect(c.maxLoss).toBeCloseTo(-10 - c.cost, 8);
    expect(m.profile([{ kind: "call", side: -1, strike: 100, qty: 1 }], mk).maxLoss).toBe(-Infinity);
    const cc = m.profile([{ kind: "stock", side: 1, strike: 0, qty: 1 }, { kind: "call", side: -1, strike: 110, qty: 1 }], mk);
    expect(cc.breakevens[0]).toBeCloseTo(cc.cost, 8); expect(cc.maxGain).toBeCloseTo(110 - cc.cost, 8);
  });
  it("puts the right share of the bell curve in the tails", () => { expect(m.normCdf(1.96)).toBeCloseTo(0.9750021, 6); expect(m.normCdf(-1)).toBeCloseTo(0.1586553, 6); });
});

describe("statistics", () => {
  it("measures drawdown, CAGR and Sharpe", () => {
    expect(m.maxDrawdown([100, 120, 60, 90, 130])).toBeCloseTo(-0.5);
    expect(m.cagr([100, 110, 121], 1)).toBeCloseTo(0.1);
    const r = [0.01, -0.005, 0.02, 0.003];
    expect(m.sharpe(r)).toBeCloseTo((0.007 / Math.sqrt((0.003 ** 2 + 0.012 ** 2 + 0.013 ** 2 + 0.004 ** 2) / 3)) * Math.sqrt(252), 8);
  });
  it("matches Wilder's RSI on the classic worked example", () => {
    const x = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.0];
    expect(m.rsi(x, 14)[14]).toBeCloseTo(70.46, 1); expect(m.rsi(x, 14)[15]).toBeCloseTo(66.25, 1);
    expect(m.rsi([1, 2, 3, 4], 2)[3]).toBe(100);
  });
  it("draws normals with the right moments", () => {
    const g = m.gauss(m.rng(7)), a = Array.from({ length: 40_000 }, g);
    expect(m.mean(a)).toBeCloseTo(0, 1); expect(m.stdev(a)).toBeCloseTo(1, 1);
  });
});

describe("backtester", () => {
  const g = m.gauss(m.rng(3)); let p = 100;
  const bars = Array.from({ length: 600 }, (_, i) => { const o = p; p *= Math.exp(0.0004 + 0.012 * g()); return { ...bar(o, p, i), h: Math.max(o, p) * 1.003, l: Math.min(o, p) * 0.997 }; });
  it("never looks ahead: changing the future leaves the past alone", () => {
    const cut = 400, other = bars.map((b, i) => (i > cut ? { ...b, o: b.o * 3, h: b.h * 3, l: b.l * 3, c: b.c * 3 } : b));
    for (const s of ["hold", "sma", "rsi", "momentum", "breakout"] as const) {
      const q = m.grid(s, false).at(-1)!, a = m.signals(bars, s, q), b = m.signals(other, s, q);
      expect(b.slice(0, cut + 1)).toEqual(a.slice(0, cut + 1));
      expect(m.simulate(other, b, 5).equity.slice(0, cut + 1)).toEqual(m.simulate(bars, a, 5).equity.slice(0, cut + 1));
    }
  });
  it("trades at the next open, not at the signal's close", () => {
    const b = [bar(10, 10, 0), bar(20, 40, 1), bar(50, 50, 2)];
    const r = m.simulate(b, [1, 0, 0], 0, 100);
    expect(r.equity).toEqual([100, 200, 250]); expect(r.trades).toEqual([{ in: 1, out: 2, ret: 1.5, open: false }]);
  });
  it("knows weekly, trading-day and every-day bars", () => { const n = (d: number) => Array.from({ length: 100 }, (_, i) => ({ t: i * 86_400 * d })); expect([7, 1.45, 1].map((d) => m.barsPerYear(n(d)))).toEqual([52, 252, 365]); });
  it("charges costs both ways", () => { const b = [bar(10, 10, 0), bar(10, 10, 1), bar(10, 10, 2)]; expect(m.simulate(b, [1, 0, 0], 100, 100).equity[2]).toBeCloseTo(98.01); });
  it("chooses settings on the training slice only", () => {
    const a = m.bestParams(bars, "sma", 5, 420), b = m.bestParams(bars.map((x, i) => (i >= 420 ? bar(1, 1, i) : x)), "sma", 5, 420);
    expect(a).toEqual(b);
  });
});

describe("betting and market making", () => {
  it("sizes bets with Kelly", () => {
    expect(m.kelly(0.6, 1)).toBeCloseTo(0.2); expect(m.kelly(0.4, 2)).toBeCloseTo(0.1); expect(m.kelly(0.4, 1)).toBe(0);
    for (const f of [0.1, 0.19, 0.21, 0.4]) expect(m.growth(0.2, 0.6, 1)).toBeGreaterThan(m.growth(f, 0.6, 1));
  });
  it("splits market making P&L into parts that add up", () => {
    const r = m.rng(5); let s = m.newMaker(100);
    for (let i = 0; i < 500; i++) { s = m.makerMove(s, r() - 0.5, 0.3); if (r() < 0.4) { const d = r() < 0.5 ? 1 : -1; s = m.makerFill(s, d, s.seen - d * 0.2); } }
    expect(s.fills).toBeGreaterThan(100); expect(s.edge + s.adverse + s.drift).toBeCloseTo(m.makerPnl(s), 6);
  });
});

describe("portfolios", () => {
  const cov = [[0.04, 0.006], [0.006, 0.09]];
  it("solves the two-asset case in closed form", () => {
    const w = (0.09 - 0.006) / (0.04 + 0.09 - 0.012);
    expect(m.minVariance(cov)[0]).toBeCloseTo(w, 8);
    const mu = [0.08, 0.12], z1 = 0.09 * 0.08 - 0.006 * 0.12, z2 = 0.04 * 0.12 - 0.006 * 0.08;
    expect(m.maxSharpe(mu, cov)[0]).toBeCloseTo(z1 / (z1 + z2), 8);
    expect(m.minVarFor(0.1, mu, cov)![0]).toBeCloseTo(0.5, 8);
  });
  it("stays long only and beats random mixes", () => {
    const c3 = [[0.04, 0.05, 0.002], [0.05, 0.09, 0.001], [0.002, 0.001, 0.02]], mu = [0.06, 0.11, 0.03], r = m.rng(9);
    const mv = m.minVariance(c3), ms = m.maxSharpe(mu, c3), q = m.portReturn(ms, mu) / m.portVol(ms, c3);
    for (const w of [mv, ms]) { expect(m.sum(w)).toBeCloseTo(1, 9); expect(Math.min(...w)).toBeGreaterThanOrEqual(0); }
    for (let i = 0; i < 2000; i++) { const x = [r(), r(), r()], w = x.map((v) => v / m.sum(x)); expect(m.portVol(w, c3)).toBeGreaterThanOrEqual(m.portVol(mv, c3) - 1e-9); expect(m.portReturn(w, mu) / m.portVol(w, c3)).toBeLessThanOrEqual(q + 1e-9); }
  });
  it("lines up dates and rescales weights", () => {
    const a = [bar(1, 1, 0), bar(1, 2, 1), bar(1, 3, 2)], b = [bar(1, 5, 0), bar(1, 7, 2)];
    expect(m.align([a, b]).closes).toEqual([[1, 3], [5, 7]]);
    const w = m.setWeight([0.5, 0.3, 0.2], 0, 0.75); expect(w[0]).toBeCloseTo(0.75); expect(w[1]).toBeCloseTo(0.15); expect(m.sum(w)).toBeCloseTo(1);
    expect(m.sum(m.setWeight([1, 0, 0], 0, 0.4))).toBeCloseTo(1);
  });
});

describe("drills", () => {
  it("always offers four different answers with one right", async () => {
    const { makeQuestion } = await import("../src/lab/drills"); const r = m.rng(21);
    for (let i = 0; i < 4000; i++) { const q = makeQuestion(i, r); expect(new Set(q.opts).size).toBe(4); expect(q.a).toBeGreaterThanOrEqual(0); expect(q.opts.join(q.why + q.q)).not.toMatch(/NaN|undefined|Infinity/); }
  });
});

describe("market maker game", () => {
  const play = async (half: number, lean: number, n = 400) => {
    const { makerStep, STEPS } = await import("../src/lab/makerGame"); const out: number[] = [];
    for (let g = 0; g < n; g++) { const r = m.rng(1000 + g), z = m.gauss(r); let s = m.newMaker(100); for (let i = 0; i < STEPS; i++) s = makerStep(s, half, m.clamp(-s.inv * lean, -0.3, 0.3), r, z).m; out.push(m.makerPnl(s)); }
    return { avg: m.mean(out), sd: m.stdev(out), won: out.filter((x) => x > 0).length / n };
  };
  it("rewards sensible quotes, and punishes ones that are too tight or too wide", async () => {
    const [tight, fair, lean, wide] = await Promise.all([play(0.02, 0), play(0.12, 0), play(0.12, 0.012), play(0.45, 0)]);
    if (process.env.SHOW) for (const [h, l] of [[0.02, 0], [0.05, 0], [0.08, 0], [0.12, 0], [0.12, 0.006], [0.12, 0.012], [0.12, 0.025], [0.18, 0], [0.18, 0.012], [0.25, 0.012], [0.45, 0]]) { const x = await play(h, l); console.log(h, l, x.avg.toFixed(1), x.sd.toFixed(1), x.won.toFixed(2)); }
    expect(tight.avg).toBeLessThan(0); expect(fair.avg).toBeGreaterThan(tight.avg); expect(lean.avg / lean.sd).toBeGreaterThan(fair.avg / fair.sd); expect(lean.won).toBeGreaterThan(0.75); expect(lean.avg).toBeGreaterThan(wide.avg);
  });
});
