import { getHistory } from "../trade/feed";
import type { Panel } from "./market";

/** Real companies over the last year, a day at a time. Prices only: the free source has no company accounts. */
export const LISTS = {
  india: { name: "India", syms: ["RELIANCE", "TCS", "HDFCBANK", "ICICIBANK", "INFY", "HINDUNILVR", "ITC", "SBIN", "BHARTIARTL", "KOTAKBANK", "LT", "AXISBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA", "TITAN", "WIPRO", "HCLTECH", "ULTRACEMCO", "NTPC"].map((s) => `${s}.NS`), sec: [2, 1, 0, 0, 1, 3, 3, 0, 5, 0, 5, 0, 3, 5, 4, 3, 1, 1, 5, 2] },
  us: { name: "US", syms: ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "JPM", "BAC", "XOM", "CVX", "JNJ", "PFE", "KO", "PEP", "WMT", "DIS", "NKE", "MCD", "INTC", "CSCO"], sec: [1, 1, 1, 1, 5, 1, 0, 0, 2, 2, 4, 4, 3, 3, 3, 5, 5, 3, 1, 1] },
} as const;
export const REAL_FIELDS = ["open", "high", "low", "close", "volume", "returns", "vwap"];
const cache = new Map<string, Promise<Panel>>();
export function realMarket(id: keyof typeof LISTS, step: (done: number) => void = () => {}): Promise<Panel> {
  const had = cache.get(id); if (had) return had; const { syms, sec } = LISTS[id];
  const job = (async () => {
    let n = 0; const all: Awaited<ReturnType<typeof getHistory>>[] = new Array(syms.length); const q = syms.map((_, i) => i); await Promise.all(Array.from({ length: 4 }, async () => { for (let i = q.shift(); i !== undefined; i = q.shift()) { all[i] = await getHistory(syms[i], "1y"); step(++n); } }));
    const keep = syms.map((_, i) => i).filter((i) => all[i].length > 120); if (keep.length < 10) throw new Error("The price source didn't answer. Try again in a minute."); const key = (t: number) => new Date(t * 1000).toISOString().slice(0, 10), days = [...new Set(keep.flatMap((i) => all[i].map((b) => key(b.t))))].sort(), N = keep.length, T = days.length, F = () => new Float64Array(T * N).fill(NaN), f: Record<string, Float64Array> = Object.fromEntries(REAL_FIELDS.map((k) => [k, F()]));
    keep.forEach((i, c) => { const by = new Map(all[i].map((b) => [key(b.t), b])); let was = NaN; days.forEach((d, t) => { const b = by.get(d), k = t * N + c; if (!b) return; f.open[k] = b.o; f.high[k] = b.h; f.low[k] = b.l; f.close[k] = b.c; f.volume[k] = b.v || NaN; f.vwap[k] = (b.h + b.l + 2 * b.c) / 4; f.returns[k] = b.c / was - 1; was = b.c; }); });
    return { names: keep.map((i) => syms[i].replace(/\.NS$/, "")), sector: keep.map((i) => sec[i]), sectors: ["Banks", "Tech", "Energy", "Food", "Health", "Other"], days: T, split: Math.round(T * 0.72), fields: f, real: true, dates: days };
  })(); cache.set(id, job); job.catch(() => cache.delete(id)); return job;
}
