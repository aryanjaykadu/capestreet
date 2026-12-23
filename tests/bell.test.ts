import { describe, expect, it } from "vitest";
import { bellSymbols, rarity, ring, whenOf } from "../src/bell/today";
import { TRACKS } from "../src/tracks";
import type { PriceBar, Quote } from "../src/trade/feed";

const NOW = new Date(2026, 11, 23, 17).getTime(), Q = (symbol: string, price: number, prevClose: number, currency = "INR"): Quote => ({ symbol, name: symbol, price, prevClose, changePct: 0, currency, at: NOW - 3_600_000, source: "t", live: false, open: false, spark: [prevClose, price] });
const bars = (n = 250, size = 1): PriceBar[] => { let c = 100; return Array.from({ length: n }, (_, i) => { c *= 1 + (Math.sin(i * 7.3) * size) / 100; return { t: i * 86400, o: c, h: c, l: c, c, v: 1 }; }); };
const market = (seed: number) => bellSymbols("india", seed).map((s, i) => (s === "^NSEI" ? Q(s, 24000 * (1 + Math.sin(seed) / 60), 24000) : Q(s, 100 * (1 + Math.sin(seed * 3 + i * 1.7) / 30), 100)));
describe("The Bell", () => {
  it("the right answers are right, on 300 different days", () => {
    for (let d = 1; d <= 300; d++) {
      const qs = market(d), b = ring("india", qs, bars(), d, NOW)!; expect(b).toBeTruthy(); expect(new Set(b.yours.opts).size).toBe(b.yours.opts.length); expect(b.yours.opts.length).toBeGreaterThanOrEqual(3); expect(b.movers).toHaveLength(4);
      const size = b.movers.map((m) => Math.abs(m.ch)); expect(size[b.top]).toBe(Math.max(...size)); const m = /held (\d+) shares/.exec(b.yours.q)!, own = qs.find((q) => b.yours.q.includes(`₹${q.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`))!, gain = +m[1] * (own.price - 100);
      expect(b.yours.opts[b.yours.a].startsWith(gain < 0 ? "−" : "+")).toBe(true); expect(Math.abs(Math.abs(gain) - +b.yours.opts[b.yours.a].replace(/[^\d.]/g, ""))).toBeLessThan(0.011);
    }
  });
  it("counts how unusual a day is from real history", () => { const r = rarity(bars(250, 1), 0.9)!, moves = bars(250, 1).slice(1).map((x, i) => Math.abs(x.c / bars(250, 1)[i].c - 1) * 100); expect(r.bigger).toBe(moves.filter((x) => x >= 0.9).length); expect(r.bins.reduce((a, b) => a + b)).toBe(r.of); expect(rarity(bars(40), 1)).toBeUndefined(); });
  it("never says today about another day", () => { expect(whenOf(NOW - 3_600_000, false, NOW)).toBe("today"); expect(whenOf(NOW - 3_600_000, true, NOW)).toBe("so far today"); expect(whenOf(NOW - 2 * 86_400_000, false, NOW)).toBe("on Monday"); });
  it("gives up instead of inventing prices", () => { expect(ring("india", [], bars(), 1, NOW)).toBeNull(); expect(ring("india", market(3).slice(1), bars(), 3, NOW)).toBeNull(); expect(ring("india", market(3).slice(0, 3), bars(), 3, NOW)).toBeNull(); });
  it("every word leads to a lesson that exists", () => { const ids = new Set(TRACKS.flatMap((t) => t.skills.map((s) => s.id))); for (let d = 1; d < 200; d++) for (const h of ["india", "us"] as const) { const qs = bellSymbols(h, d).map((s, i) => Q(s, 100 * (1 + Math.sin(d * 2 + i) / (d % 3 ? 40 : 500)), 100, h === "us" ? "USD" : "INR")), b = ring(h, qs, bars(), d, NOW); if (b) expect(ids.has(b.word.skill), b.word.skill).toBe(true); } });
  it("brings your own shares in first", () => { expect(bellSymbols("india", 5, ["MRF.NS", "AAPL"]).slice(0, 2)).toEqual(["^NSEI", "MRF.NS"]); });
});
