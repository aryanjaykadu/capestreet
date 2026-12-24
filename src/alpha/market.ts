import { rng } from "../tracks/kit";

/** The practice market: 60 made-up companies over four years. Some habits are hidden in the prices on purpose, the way they have been in real markets, and one of them stops working. */
export interface Panel { names: string[]; sector: number[]; sectors: string[]; days: number; /** The first day kept back for the final exam. */ split: number; fields: Record<string, Float64Array>; real?: boolean; dates?: string[]; }
export const SECTORS = ["Banks", "Tech", "Energy", "Food", "Health", "Travel"];
const A = ["Nova", "Peak", "River", "Amber", "Metro", "Lotus", "Cedar", "Orbit", "Coral", "Delta"], B = ["Bank", "Labs", "Power", "Foods", "Care", "Air"];
let made: Panel | null = null;
export function practiceMarket(): Panel {
  if (made) return made; const N = 60, T = 1008, WARM = 130, r = rng("cape-practice-market-3"), g = () => Math.sqrt(-2 * Math.log(1 - r.n())) * Math.cos(2 * Math.PI * r.n()), names = Array.from({ length: N }, (_, i) => `${A[Math.floor(i / 6)]} ${B[i % 6]}`), sector = Array.from({ length: N }, (_, i) => i % 6);
  const F = () => new Float64Array(T * N), f = { open: F(), high: F(), low: F(), close: F(), volume: F(), returns: F(), vwap: F(), cap: F(), value: F(), profit: F() }, beta = names.map(() => 0.7 + r.n() * 0.7), vol = names.map(() => 0.009 + r.n() * 0.014), shares = names.map(() => 10 ** (6 + r.n() * 2)), base = names.map(() => 10 ** (5 + r.n() * 1.4)), good = names.map(() => g()), px = names.map(() => 40 + r.n() * 460), book = px.map((p) => p * (0.25 + r.n() * 0.9)), /** Running totals of each company's own moves, so any stretch of days is one subtraction. */ sums = names.map(() => new Float64Array(T + WARM + 1)), vz = names.map(() => 0);
  const z = (x: number[]) => { const m = x.reduce((a, b) => a + b, 0) / x.length, s = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length) || 1; return x.map((v) => Math.max(-3, Math.min(3, (v - m) / s))); };
  for (let t = -WARM; t < T; t++) {
    const mkt = 0.00035 + g() * 0.0085, sec = SECTORS.map(() => g() * 0.0045), len = t + WARM, last = (n: number, skip = 0) => { const from = Math.max(0, len - n - skip), e = len - skip, to = e > 0 ? e : e === 0 ? len : Math.max(0, len + e); return sums.map((h) => (to > from ? h[to] - h[from] : 0)); }, week = z(last(5)), long = z(last(100, 20)), cheap = z(book.map((b, i) => Math.log(b / px[i]))), solid = z(good), shock = z(vz), calm = z(vol);
    // The habits. Weekly bounce-back is strong early and fades, as it does when a crowd finds it.
    const fade = t < 0 ? 1 : Math.max(0.25, 1 - Math.max(0, t - 520) / 500), day = names.map((_, i) => ({ e: vol[i] * 1.3 * g(), a: -0.00074 * fade * week[i] + 0.00036 * long[i] + 0.0004 * cheap[i] + 0.00031 * solid[i] - 0.00032 * shock[i] * Math.sign(week[i]) - 0.00015 * calm[i] }));
    for (let i = 0; i < N; i++) {
      const own = day[i].e + day[i].a, ret = Math.max(-0.35, beta[i] * mkt + sec[sector[i]] + own), was = px[i], now = was * (1 + ret), gap = was * (1 + ret * (0.2 + r.n() * 0.3)), wig = vol[i] * was; sums[i][len + 1] = sums[i][len] + own; vz[i] = 0.55 * vz[i] + g() * 0.6 + Math.abs(day[i].e) / vol[i] * 0.25; px[i] = now; book[i] *= 1 + 0.0003 + good[i] * 0.00004; good[i] += g() * 0.02;
      if (t >= 0) { const k = t * N + i, hi = Math.max(gap, now) + Math.abs(g()) * wig * 0.4, lo = Math.max(0.5, Math.min(gap, now) - Math.abs(g()) * wig * 0.4); f.open[k] = gap; f.close[k] = now; f.high[k] = hi; f.low[k] = lo; f.volume[k] = Math.round(base[i] * Math.exp(vz[i] * 0.4)); f.returns[k] = ret; f.vwap[k] = (hi + lo + 2 * now) / 4; f.cap[k] = shares[i] * now; f.value[k] = book[i] / now; f.profit[k] = 0.13 + good[i] * 0.05; }
    }
  }
  return (made = { names, sector, sectors: SECTORS, days: T, split: 756, fields: f });
}
/** A stretch of days from a market, for quick checks that don't need all four years. */
export const cutDays = (p: Panel, from: number, to: number): Panel => { const N = p.names.length; return { ...p, days: to - from, split: Math.max(1, Math.min(p.split - from, to - from)), fields: Object.fromEntries(Object.entries(p.fields).map(([k, v]) => [k, v.subarray(from * N, to * N)])) }; };
