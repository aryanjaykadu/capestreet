/** Quant lab maths. Pure functions only, so every number on screen can be tested. */

/* ---------- small helpers ---------- */
export const sum = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
export const mean = (a: ArrayLike<number>) => (a.length ? sum(a) / a.length : 0);
export function stdev(a: ArrayLike<number>) {
  if (a.length < 2) return 0;
  const m = mean(a); let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - m) ** 2;
  return Math.sqrt(s / (a.length - 1));
}
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function gauss(r: () => number) {
  let spare: number | null = null;
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    const u = Math.sqrt(-2 * Math.log(1 - r())), v = 2 * Math.PI * r();
    spare = u * Math.sin(v);
    return u * Math.cos(v);
  };
}
/** Value at quantile q of an ascending array, with linear interpolation. */
export function quantile(sorted: ArrayLike<number>, q: number) {
  if (!sorted.length) return NaN;
  const p = (sorted.length - 1) * q, i = Math.floor(p), f = p - i;
  return i + 1 < sorted.length ? sorted[i] * (1 - f) + sorted[i + 1] * f : sorted[i];
}

/* ---------- options ---------- */
export const normPdf = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
/** Normal CDF, Hart's double precision approximation (West 2005). */
export function normCdf(x: number) {
  const z = Math.abs(x);
  if (z > 37) return x > 0 ? 1 : 0;
  const e = Math.exp((-z * z) / 2);
  let c: number;
  if (z < 7.07106781186547) {
    let b = 3.52624965998911e-2 * z + 0.700383064443688;
    b = b * z + 6.37396220353165; b = b * z + 33.912866078383; b = b * z + 112.079291497871; b = b * z + 221.213596169931; b = b * z + 220.206867912376;
    c = e * b;
    b = 8.83883476483184e-2 * z + 1.75566716318264;
    b = b * z + 16.064177579207; b = b * z + 86.7807322029461; b = b * z + 296.564248779674; b = b * z + 637.333633378831; b = b * z + 793.826512519948; b = b * z + 440.413735824752;
    c /= b;
  } else {
    let b = z + 0.65; b = z + 4 / b; b = z + 3 / b; b = z + 2 / b; b = z + 1 / b;
    c = e / b / 2.506628274631;
  }
  return x > 0 ? 1 - c : c;
}

export type OptKind = "call" | "put";
export interface Greeks { price: number; delta: number; gamma: number; theta: number; vega: number; rho: number; }
/** Black-Scholes for a European option with no dividends. T in years. theta per calendar day, vega and rho per 1 percentage point. */
export function blackScholes(kind: OptKind, S: number, K: number, T: number, r: number, vol: number): Greeks {
  const c = kind === "call" ? 1 : -1;
  if (T <= 0 || vol <= 0 || S <= 0) {
    const disc = K * Math.exp(-r * Math.max(0, T)), v = Math.max(0, c * (S - disc));
    return { price: v, delta: v > 0 ? c : 0, gamma: 0, theta: 0, vega: 0, rho: 0 };
  }
  const sq = Math.sqrt(T), d1 = (Math.log(S / K) + (r + (vol * vol) / 2) * T) / (vol * sq), d2 = d1 - vol * sq, disc = Math.exp(-r * T);
  return {
    price: c * (S * normCdf(c * d1) - K * disc * normCdf(c * d2)),
    delta: c * normCdf(c * d1),
    gamma: normPdf(d1) / (S * vol * sq),
    theta: ((-S * normPdf(d1) * vol) / (2 * sq) - c * r * K * disc * normCdf(c * d2)) / 365,
    vega: (S * normPdf(d1) * sq) / 100,
    rho: (c * K * T * disc * normCdf(c * d2)) / 100,
  };
}

export interface Leg { kind: OptKind | "stock"; side: 1 | -1; strike: number; qty: number; }
export interface Market { spot: number; T: number; r: number; vol: number; }
export const legPrice = (l: Leg, S: number, T: number, r: number, vol: number) => (l.kind === "stock" ? S : blackScholes(l.kind, S, l.strike, T, r, vol).price);
export const netCost = (legs: Leg[], m: Market) => legs.reduce((s, l) => s + l.side * l.qty * legPrice(l, m.spot, m.T, m.r, m.vol), 0);
const intrinsic = (l: Leg, S: number) => (l.kind === "stock" ? S : Math.max(0, l.kind === "call" ? S - l.strike : l.strike - S));
export const payoff = (legs: Leg[], S: number, cost: number) => legs.reduce((s, l) => s + l.side * l.qty * intrinsic(l, S), 0) - cost;
export const valueNow = (legs: Leg[], S: number, T: number, r: number, vol: number, cost: number) => legs.reduce((s, l) => s + l.side * l.qty * legPrice(l, S, T, r, vol), 0) - cost;

export interface Profile { cost: number; maxGain: number; maxLoss: number; breakevens: number[]; pop: number; greeks: Greeks; }
/** Exact shape of the expiry payoff. It is piecewise linear, so kinks and the final slope tell the whole story. */
export function profile(legs: Leg[], m: Market): Profile {
  const cost = netCost(legs, m);
  const ks = [0, ...[...new Set(legs.filter((l) => l.kind !== "stock").map((l) => l.strike))].sort((a, b) => a - b)];
  const ys = ks.map((k) => payoff(legs, k, cost));
  const tail = legs.reduce((s, l) => s + (l.kind === "put" ? 0 : l.side * l.qty), 0);
  const zeros: number[] = [];
  const add = (x: number) => { if (x >= 0 && !zeros.some((z) => Math.abs(z - x) < 1e-9)) zeros.push(x); };
  for (let i = 0; i < ks.length; i++) {
    const y0 = ys[i];
    if (i + 1 < ks.length) { const y1 = ys[i + 1]; if (y0 * y1 < 0) add(ks[i] + ((0 - y0) / (y1 - y0)) * (ks[i + 1] - ks[i])); }
    else if (tail !== 0 && y0 * tail < 0) add(ks[i] - y0 / tail);
  }
  const edges = [0, ...zeros, Infinity];
  let pop = 0;
  for (let i = 0; i + 1 < edges.length; i++) {
    const mid = edges[i + 1] === Infinity ? Math.max(edges[i], ks[ks.length - 1]) + 1 + edges[i] : (edges[i] + edges[i + 1]) / 2;
    if (payoff(legs, mid, cost) > 1e-9) pop += probBelow(edges[i + 1], m) - probBelow(edges[i], m);
  }
  const greeks: Greeks = { price: cost, delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 };
  for (const l of legs) {
    const n = l.side * l.qty;
    if (l.kind === "stock") { greeks.delta += n; continue; }
    const g = blackScholes(l.kind, m.spot, l.strike, m.T, m.r, m.vol);
    greeks.delta += n * g.delta; greeks.gamma += n * g.gamma; greeks.theta += n * g.theta; greeks.vega += n * g.vega; greeks.rho += n * g.rho;
  }
  return { cost, maxGain: tail > 0 ? Infinity : Math.max(...ys), maxLoss: tail < 0 ? -Infinity : Math.min(...ys), breakevens: zeros.sort((a, b) => a - b), pop, greeks };
}
/** Chance the price ends below x, using the same lognormal world Black-Scholes assumes. */
export function probBelow(x: number, m: Market) {
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  if (m.T <= 0 || m.vol <= 0) return m.spot < x ? 1 : 0;
  return normCdf((Math.log(x / m.spot) - (m.r - (m.vol * m.vol) / 2) * m.T) / (m.vol * Math.sqrt(m.T)));
}

/* ---------- return statistics ---------- */
export const returns = (p: ArrayLike<number>) => Array.from({ length: Math.max(0, p.length - 1) }, (_, i) => p[i + 1] / p[i] - 1);
export const realisedVol = (closes: number[], perYear = 252) => { const lr = closes.slice(1).map((c, i) => Math.log(c / closes[i])); return stdev(lr) * Math.sqrt(perYear); };
export const sharpe = (r: number[], perYear = 252, rf = 0) => { const s = stdev(r); return s > 1e-12 ? ((mean(r) - rf / perYear) / s) * Math.sqrt(perYear) : 0; };
export const cagr = (equity: ArrayLike<number>, perYear = 252) => { const n = equity.length - 1; return n > 0 && equity[0] > 0 ? (Math.max(1e-9, equity[n]) / equity[0]) ** (perYear / n) - 1 : 0; };
/** Largest fall from a previous peak, as a negative fraction. */
export function maxDrawdown(equity: ArrayLike<number>) {
  let peak = -Infinity, dd = 0;
  for (let i = 0; i < equity.length; i++) { peak = Math.max(peak, equity[i]); dd = Math.min(dd, equity[i] / peak - 1); }
  return dd;
}

/* ---------- indicators ---------- */
export function sma(x: number[], n: number) {
  const out = new Array<number>(x.length).fill(NaN);
  let s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) out[i] = s / n; }
  return out;
}
/** Wilder's RSI. */
export function rsi(x: number[], n = 14) {
  const out = new Array<number>(x.length).fill(NaN);
  if (x.length <= n) return out;
  let up = 0, down = 0;
  for (let i = 1; i <= n; i++) { const d = x[i] - x[i - 1]; if (d > 0) up += d; else down -= d; }
  up /= n; down /= n;
  const val = () => (down === 0 ? (up === 0 ? 50 : 100) : 100 - 100 / (1 + up / down));
  out[n] = val();
  for (let i = n + 1; i < x.length; i++) {
    const d = x[i] - x[i - 1];
    up = (up * (n - 1) + Math.max(0, d)) / n; down = (down * (n - 1) + Math.max(0, -d)) / n;
    out[i] = val();
  }
  return out;
}

/* ---------- backtester ---------- */
export interface Bar { t: number; o: number; h: number; l: number; c: number; v?: number; }
export type StratId = "hold" | "sma" | "rsi" | "momentum" | "breakout";
export interface Params { a: number; b: number; }

/** 1 means "want to be invested". signal[i] may only look at bars 0..i. */
export function signals(bars: Bar[], s: StratId, p: Params): (0 | 1)[] {
  const c = bars.map((b) => b.c), out: (0 | 1)[] = new Array(bars.length).fill(0);
  if (s === "hold") return out.fill(1);
  if (s === "sma") { const f = sma(c, p.a), g = sma(c, p.b); return out.map((_, i) => (f[i] > g[i] ? 1 : 0)); }
  if (s === "momentum") return out.map((_, i) => (i >= p.a && c[i] > c[i - p.a] * (1 + p.b / 100) ? 1 : 0));
  let on: 0 | 1 = 0;
  if (s === "rsi") { const r = rsi(c, 14); return out.map((_, i) => { if (r[i] < p.a) on = 1; else if (r[i] > p.b) on = 0; return on; }); }
  return out.map((_, i) => {
    if (i >= p.a) {
      let hi = -Infinity, lo = Infinity;
      for (let k = i - p.a; k < i; k++) hi = Math.max(hi, bars[k].h);
      for (let k = Math.max(0, i - p.b); k < i; k++) lo = Math.min(lo, bars[k].l);
      if (c[i] > hi) on = 1; else if (c[i] < lo) on = 0;
    }
    return on;
  });
}

export interface Trade { in: number; out: number; ret: number; open: boolean; }
export interface Result { equity: number[]; pos: (0 | 1)[]; trades: Trade[]; costs: number; }
/** Signals are read at the close and traded at the next open. costBps is charged on every buy and every sell. */
export function simulate(bars: Bar[], sig: (0 | 1)[], costBps: number, start = 10_000): Result {
  const k = costBps / 10_000;
  let cash = start, shares = 0, costs = 0, entry = 0, entryAt = 0;
  const equity = [start], pos: (0 | 1)[] = [0], trades: Trade[] = [];
  for (let i = 1; i < bars.length; i++) {
    const want = sig[i - 1], o = bars[i].o;
    if (want && !shares) { const fee = cash * k; costs += fee; entry = cash; entryAt = i; shares = (cash - fee) / o; cash = 0; }
    else if (!want && shares) { const gross = shares * o, fee = gross * k; costs += fee; cash = gross - fee; shares = 0; trades.push({ in: entryAt, out: i, ret: cash / entry - 1, open: false }); }
    equity.push(cash + shares * bars[i].c); pos.push(shares ? 1 : 0);
  }
  if (shares) trades.push({ in: entryAt, out: bars.length - 1, ret: equity[equity.length - 1] / entry - 1, open: true });
  return { equity, pos, trades, costs };
}
export interface Stats { total: number; cagr: number; vol: number; sharpe: number; dd: number; exposure: number; }
export function statsOf(equity: number[], pos: (0 | 1)[], perYear = 252): Stats {
  const r = returns(equity);
  return { total: equity[equity.length - 1] / equity[0] - 1, cagr: cagr(equity, perYear), vol: stdev(r) * Math.sqrt(perYear), sharpe: sharpe(r, perYear), dd: maxDrawdown(equity), exposure: pos.length > 1 ? sum(pos.slice(1)) / (pos.length - 1) : 0 };
}
/** How many bars make a year: weekly, trading days, or every day for crypto. */
export function barsPerYear(bars: { t: number }[]) {
  const gap = bars.length > 1 ? (bars[bars.length - 1].t - bars[0].t) / 86_400 / (bars.length - 1) : 1.4;
  return gap > 4 ? 52 : gap < 1.2 ? 365 : 252;
}
const cross = (as: number[], bs: number[], ok = (_a: number, _b: number) => true): Params[] => as.flatMap((a) => bs.filter((b) => ok(a, b)).map((b) => ({ a, b })));
/** Settings to try. Lookbacks are in bars, so weekly data gets shorter ones. */
export function grid(s: StratId, weekly: boolean): Params[] {
  if (s === "sma") return weekly ? cross([3, 5, 8, 10, 13], [15, 20, 30, 40]) : cross([5, 10, 20, 30], [40, 50, 75, 100]);
  if (s === "rsi") return cross([25, 30, 35, 40, 45], [50, 55, 60, 70]);
  if (s === "momentum") return weekly ? cross([4, 8, 13, 26, 39, 52], [0, 2, 5]) : cross([10, 20, 40, 60, 90, 120], [0, 2, 5]);
  if (s === "breakout") return weekly ? cross([4, 8, 13, 20, 26], [2, 4, 8, 12], (a, b) => b <= a) : cross([10, 20, 40, 55], [5, 10, 20], (a, b) => b <= a);
  return [{ a: 0, b: 0 }];
}
/** Picks the best Sharpe on the training slice only. The test slice never influences the choice. */
export function bestParams(bars: Bar[], s: StratId, costBps: number, split: number, weekly = false) {
  const train = bars.slice(0, split);
  const all = grid(s, weekly);
  let best = all[0], score = -Infinity;
  for (const p of all) { const r = simulate(train, signals(train, s, p), costBps), q = r.trades.length ? statsOf(r.equity, r.pos).sharpe : -Infinity; if (q > score) { score = q; best = p; } }
  return { params: best, score, tried: all.length };
}

/* ---------- betting ---------- */
/** Best share of the bankroll for a bet that pays b to 1 with chance p. */
export const kelly = (p: number, b: number) => Math.max(0, p - (1 - p) / b);
/** Expected log growth per bet when staking fraction f. */
export const growth = (f: number, p: number, b: number) => (f >= 1 && p < 1 ? -Infinity : p * Math.log(1 + f * b) + (1 - p) * Math.log(1 - f));

/* ---------- market making ---------- */
export interface Maker { cash: number; inv: number; truth: number; seen: number; edge: number; adverse: number; drift: number; fills: number; }
export const newMaker = (px: number): Maker => ({ cash: 0, inv: 0, truth: px, seen: px, edge: 0, adverse: 0, drift: 0, fills: 0 });
/** Move the true value. The screen price catches up only part of the way, which is what informed traders exploit. */
export function makerMove(m: Maker, change: number, catchUp: number): Maker {
  const truth = m.truth + change;
  return { ...m, truth, seen: m.seen + (truth - m.seen) * catchUp, drift: m.drift + m.inv * change };
}
/** side 1: we buy at our bid. side -1: we sell at our ask. */
export function makerFill(m: Maker, side: 1 | -1, price: number): Maker {
  return { ...m, cash: m.cash - side * price, inv: m.inv + side, fills: m.fills + 1, edge: m.edge + side * (m.seen - price), adverse: m.adverse + side * (m.truth - m.seen) };
}
export const makerPnl = (m: Maker) => m.cash + m.inv * m.truth;

/* ---------- portfolios ---------- */
export function covariance(rows: number[][], perYear = 252) {
  const mu = rows.map(mean), n = rows[0].length;
  return rows.map((a, i) => rows.map((b, j) => { let s = 0; for (let k = 0; k < n; k++) s += (a[k] - mu[i]) * (b[k] - mu[j]); return (s / (n - 1)) * perYear; }));
}
export const correlation = (cov: number[][]) => cov.map((row, i) => row.map((v, j) => v / Math.sqrt(cov[i][i] * cov[j][j])));
export const portReturn = (w: number[], mu: number[]) => w.reduce((s, x, i) => s + x * mu[i], 0);
export const portVol = (w: number[], cov: number[][]) => Math.sqrt(Math.max(0, w.reduce((s, x, i) => s + x * cov[i].reduce((t, c, j) => t + c * w[j], 0), 0)));

/** Gaussian elimination with pivoting. Returns null for a singular system. */
export function solve(A: number[][], y: number[]): number[] | null {
  const n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-13) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
const subsets = (n: number) => Array.from({ length: 2 ** n - 1 }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => ((m + 1) >> i) & 1));
const spread = (n: number, idx: number[], w: number[]) => { const out = new Array<number>(n).fill(0); idx.forEach((i, k) => { out[i] = Math.max(0, w[k]); }); const s = sum(out); return out.map((x) => x / s); };
/** Long-only answers are exact: with at most 6 assets we can solve every possible set of holdings and keep the best valid one. */
export function minVariance(cov: number[][]) {
  let best: number[] = [], v = Infinity;
  for (const idx of subsets(cov.length)) {
    const x = solve(idx.map((i) => idx.map((j) => cov[i][j])), idx.map(() => 1));
    if (!x) continue;
    const s = sum(x), w = x.map((a) => a / s);
    if (w.some((a) => a < -1e-9)) continue;
    const full = spread(cov.length, idx, w), q = portVol(full, cov);
    if (q < v) { v = q; best = full; }
  }
  return best;
}
export function maxSharpe(mu: number[], cov: number[][], rf = 0) {
  let best: number[] = [], v = -Infinity;
  for (const idx of subsets(cov.length)) {
    const x = solve(idx.map((i) => idx.map((j) => cov[i][j])), idx.map((i) => mu[i] - rf));
    const s = x ? sum(x) : 0;
    const w = x && Math.abs(s) > 1e-12 ? x.map((a) => a / s) : null;
    // Single assets are always valid, so there is an answer even when every excess return is negative.
    const use = w && !w.some((a) => a < -1e-9) ? w : idx.length === 1 ? [1] : null;
    if (!use) continue;
    const full = spread(cov.length, idx, use), q = (portReturn(full, mu) - rf) / portVol(full, cov);
    if (q > v) { v = q; best = full; }
  }
  return best;
}
/** Lowest-risk long-only mix for a target return. */
export function minVarFor(target: number, mu: number[], cov: number[][]): number[] | null {
  let best: number[] | null = null, v = Infinity;
  for (const idx of subsets(cov.length)) {
    let w: number[] | null;
    if (idx.length === 1) w = Math.abs(mu[idx[0]] - target) < 1e-9 ? [1] : null;
    else {
      const k = idx.length, A = Array.from({ length: k + 2 }, (_, r) => Array.from({ length: k + 2 }, (_, c) => (r < k && c < k ? cov[idx[r]][idx[c]] : r < k && c === k ? 1 : r < k ? mu[idx[r]] : c < k ? (r === k ? 1 : mu[idx[c]]) : 0)));
      w = solve(A, [...idx.map(() => 0), 1, target])?.slice(0, k) ?? null;
    }
    if (!w || w.some((a) => a < -1e-9)) continue;
    const full = spread(cov.length, idx, w), q = portVol(full, cov);
    if (q < v) { v = q; best = full; }
  }
  return best;
}
export function frontier(mu: number[], cov: number[][], n = 28) {
  const lo = portReturn(minVariance(cov), mu), hi = Math.max(...mu);
  return Array.from({ length: n }, (_, i) => minVarFor(lo + ((hi - lo) * i) / (n - 1), mu, cov)).filter((w): w is number[] => !!w).map((w) => ({ w, r: portReturn(w, mu), v: portVol(w, cov) }));
}
/** Keeps only days every series has, so returns line up. */
export function align(series: Bar[][]) {
  const key = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
  const maps = series.map((b) => new Map(b.map((x) => [key(x.t), x.c])));
  const days = [...maps[0].keys()].filter((d) => maps.every((m) => m.has(d))).sort();
  return { days, closes: maps.map((m) => days.map((d) => m.get(d)!)) };
}
/** Set one weight and squeeze the others in proportion so the total stays 100%. */
export function setWeight(w: number[], i: number, v: number) {
  const x = clamp(v, 0, 1), rest = 1 - w[i], n = w.length - 1;
  return w.map((a, k) => (k === i ? x : rest > 1e-9 ? (a / rest) * (1 - x) : (1 - x) / n));
}
