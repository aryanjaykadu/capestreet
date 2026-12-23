import { beforeEach, describe, expect, it } from "vitest";
import { endPrice, feel, makeCall, reading, record, scoreOf, settleCall, settles, todaysThree, upRate, utcDay, type Call } from "../src/calls/engine";
import type { PriceBar, Quote } from "../src/trade/feed";
import { useGame } from "../src/store";

const H = 3_600_000, D = 24 * H, T = Date.UTC(2026, 11, 22, 17); // a Tuesday, New York open
const quote = (p: Partial<Quote>): Quote => ({ symbol: "X", name: "X", price: 100, prevClose: 99, changePct: 1, currency: "USD", at: T, source: "t", live: false, open: true, ...p });
const bar = (t: number, c: number, o = c): PriceBar => ({ t: t / 1000, o, h: Math.max(o, c), l: Math.min(o, c), c, v: 1 });

describe("scoring", () => {
  it("gives a coin 75, rewards being right and punishes being sure and wrong", () => { expect(scoreOf(0.5, true)).toBe(75); expect(scoreOf(0.5, false)).toBe(75); expect(scoreOf(0.9, true)).toBe(99); expect(scoreOf(0.9, false)).toBe(19); });
  it("is best, on average, when you say what you believe", () => { const mean = (say: number, real: number) => real * (1 - (say - 1) ** 2) + (1 - real) * (1 - say ** 2); for (const say of [0.4, 0.55, 0.65, 0.9]) expect(mean(0.6, 0.6)).toBeGreaterThan(mean(say, 0.6)); });
});

describe("crypto calls", () => {
  const c = makeCall("BTC-USD", "Bitcoin", quote({}), 0.7, T);
  it("wait for 24 hours, then use the first price after them", () => {
    const upTo = (n: number) => Array.from({ length: n }, (_, i) => bar(T - H + i * H, 100 + i));
    expect(endPrice(c, upTo(20), undefined)).toBeNull();
    expect(endPrice(c, upTo(30), undefined)).toBe(125);
  });
  it("don't settle on a price from the wrong day", () => { expect(endPrice(c, [bar(T + 5 * D, 90), bar(T + 5 * D + H, 91)], undefined)).toBeNull(); });
});

describe("share and index calls", () => {
  const open = makeCall("^GSPC", "The S&P 500", quote({}), 0.6, T), shut = makeCall("^GSPC", "The S&P 500", quote({ at: T + 4 * H, open: false }), 0.6, T + 8 * H);
  const today = bar(Date.UTC(2026, 11, 22, 14, 30), 104), wed = bar(Date.UTC(2026, 11, 23, 14, 30), 98);
  it("made while open settle at that day's close, and not before", () => {
    expect(endPrice(open, [bar(T - D, 99), today], quote({ price: 103, at: T + H }))).toBeNull();
    expect(endPrice(open, [bar(T - D, 99), today], quote({ price: 104, at: T + 4 * H, open: false }))).toBe(104);
    expect(endPrice(open, [today, wed], quote({ price: 98, at: T + D }))).toBe(104);
  });
  it("made after hours settle at the next close, over a weekend too", () => {
    expect(endPrice(shut, [today], quote({ price: 104, at: T + 4 * H, open: false }))).toBeNull();
    expect(endPrice(shut, [today, wed], quote({ price: 98, at: T + D + 4 * H, open: false }))).toBe(98);
    const mon = bar(Date.UTC(2026, 11, 28, 14, 30), 120); expect(endPrice(shut, [today, mon], quote({ price: 120, at: Date.UTC(2026, 11, 28, 21), open: false }))).toBe(120);
  });
  it("made before the open settle that same day", () => { const early = makeCall("NVDA", "Nvidia", quote({ at: T - D + 4 * H, open: false }), 0.5, Date.UTC(2026, 11, 22, 8)); expect(endPrice(early, [today], quote({ price: 104, at: T + 4 * H, open: false }))).toBe(104); });
});

describe("the record", () => {
  const done = (p: number, up: boolean, i = 0): Call => settleCall({ ...makeCall("BTC-USD", "Bitcoin", quote({}), p, T), id: `${i}${p}${up}` }, up ? 101 : 99, T + D);
  it("counts a tie as not higher, and voids what can never be settled", () => { expect(settleCall(makeCall("BTC-USD", "B", quote({}), 0.99, T), 100, T + D).score).toBe(2); expect(settleCall(makeCall("BTC-USD", "B", quote({}), 0.6, T), null, T + 31 * D).void).toBe(true); expect(settleCall(makeCall("BTC-USD", "B", quote({}), 0.6, T), null, T + D).void).toBeUndefined(); });
  it("spots someone who is too sure", () => { const r = record([done(0.9, true, 1), done(0.9, false, 2), done(0.9, false, 3), done(0.1, true, 4), done(0.9, true, 5)]); expect(r.n).toBe(5); expect(r.hit).toBeCloseTo(0.4); expect(reading(r)).toContain("right 40% of the time"); });
  it("won't judge five calls too early", () => { expect(reading(record([done(0.6, true)]))).toContain("4 more settled calls"); });
  it("says how long is left, not how long it was", () => {
    const btc = makeCall("BTC-USD", "Bitcoin", quote({}), 0.7, T), spx = makeCall("^GSPC", "S&P", quote({}), 0.7, T), late = makeCall("^GSPC", "S&P", quote({ open: false }), 0.7, T);
    expect([0, 9 * H, 23.6 * H, 30 * H].map((t) => settles(btc, T + t))).toEqual(["in 24 hours", "in 15 hours", "within the hour", "as soon as the price is in"]);
    expect([settles(spx, T), settles(spx, T + D), settles(late, T + D)]).toEqual(["at today's close", "as soon as the close is in", "at the next close"]);
  });
  it("puts odds into words", () => { expect([0.5, 0.6, 0.3, 0.88, 0.02].map(feel)).toEqual(["Could go either way", "Leaning higher", "Probably lower", "Very likely higher", "Almost certainly lower"]); });
  it("works out how often something rises", () => { expect(upRate(Array.from({ length: 101 }, (_, i) => bar(T + i * D, 100 + (i % 2))))).toBe(0.5); expect(upRate([bar(T, 1)])).toBeUndefined(); });
  it("picks a coin, an index and a share", () => { for (let d = 0; d < 15; d++) { const t = todaysThree(utcDay(T) + d).map((x) => x.sym); expect(t[0]).toMatch(/-USD$/); expect(t[1]).toMatch(/^\^/); expect(new Set(t).size).toBe(3); } });
});

describe("the saved game", () => {
  beforeEach(() => useGame.getState().reset());
  it("takes one call per market a day and pays once", () => {
    const g = useGame.getState(), c = makeCall("BTC-USD", "Bitcoin", quote({}), 0.9, T);
    expect(g.addCall(c)).toBe(true); expect(g.addCall({ ...c, p: 0.1 })).toBe(false);
    const before = useGame.getState().cheddar, done = settleCall(c, 120, T + D); g.closeCalls([done]);
    expect(useGame.getState().cheddar).toBe(before + 10); g.closeCalls([done]); expect(useGame.getState().cheddar).toBe(before + 10);
  });
});
