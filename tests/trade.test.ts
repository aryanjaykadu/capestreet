import { describe, expect, it } from "vitest";
import { SPREAD, book, buyingPower, crosses, equity, exposure, fillPrice, marginCall, maxQty, newAccount, plot, reduces, settle, spendToken, toUsd, tokensLeft, winRate, type Account, type Marks, type Order } from "../src/trade/engine";
import { parseCandles, parseCryptoStats, parseTick, weekly } from "../src/trade/feed";
import { okSymbol, parseBars, parseQuote, type YahooChart } from "../api/_lib/market";
import { LISTINGS, search } from "../src/trade/symbols";

const at = (px: number, t = 1000, open = true): Marks => ({ X: { px, at: t, open } });
const trade = (a: Account, side: "buy" | "sell", qty: number, px: number) => book(a, { id: "t", sym: "X", side, type: "market", qty }, px, 1000, at(px));
const order = (o: Partial<Order>): Order => ({ id: "o", sym: "X", side: "buy", type: "limit", qty: 10, at: 100, placed: 500, ...o });

describe("orders", () => {
  it("splits the 0.05% spread across both sides", () => {
    expect(fillPrice("buy", 100)).toBeCloseTo(100.025, 6);
    expect(fillPrice("sell", 100)).toBeCloseTo(99.975, 6);
    expect((fillPrice("buy", 100) - fillPrice("sell", 100)) / 100).toBeCloseTo(SPREAD, 8);
  });
  it("averages cost and banks profit only on what was sold", () => {
    let a = trade(newAccount("a", "A", 10_000, 0), "buy", 10, 100)!;
    a = trade(a, "buy", 10, 120)!;
    expect(a.pos.X).toEqual({ qty: 20, avg: 110 });
    a = trade(a, "sell", 5, 130)!;
    expect(a.realised).toBeCloseTo(100); expect(a.pos.X.avg).toBe(110); expect(a.cash).toBeCloseTo(10_000 - 1000 - 1200 + 650);
    expect(equity(a, at(130))).toBeCloseTo(a.start + a.realised + 15 * 20);
    expect(winRate(a)).toBe(1);
  });
  it("profits when a short falls and loses when it rises", () => {
    const a = trade(newAccount("a", "A", 10_000, 0), "sell", 20, 100)!;
    expect(a.pos.X.qty).toBe(-20);
    expect(equity(a, at(90))).toBeCloseTo(10_200); expect(equity(a, at(130))).toBeCloseTo(9400);
    const b = trade(a, "buy", 20, 90)!;
    expect(b.pos.X).toBeUndefined(); expect(b.realised).toBeCloseTo(200); expect(b.cash).toBeCloseTo(10_200);
  });
  it("flips from long to short with a fresh cost", () => {
    const a = trade(trade(newAccount("a", "A", 10_000, 0), "buy", 10, 100)!, "sell", 15, 110)!;
    expect(a.pos.X).toEqual({ qty: -5, avg: 110 }); expect(a.realised).toBeCloseTo(100);
  });
  it("never lets the fund carry more than it's worth", () => {
    const a = newAccount("a", "A", 1000, 0);
    expect(trade(a, "buy", 11, 100)).toBeNull(); expect(trade(a, "sell", 11, 100)).toBeNull();
    const q = maxQty(a, at(100), "X", "buy"), full = trade(a, "buy", q, fillPrice("buy", 100))!;
    expect(full).not.toBeNull(); expect(full.cash).toBeGreaterThanOrEqual(-0.01); expect(buyingPower(full, at(100))).toBeLessThan(1);
    expect(exposure(full, at(100))).toBeLessThanOrEqual(1000);
    expect(reduces(full, { sym: "X", side: "sell", qty: 1 })).toBe(true); expect(reduces(full, { sym: "X", side: "buy", qty: 1 })).toBe(false);
    expect(trade(full, "sell", full.pos.X.qty, 50)).not.toBeNull();
  });
  it("only fills resting orders when a later, open price really crosses", () => {
    const k = (px: number, t = 1000, open = true) => ({ px, at: t, open });
    expect(crosses(order({}), k(101))).toBe(false); expect(crosses(order({}), k(99))).toBe(true);
    expect(crosses(order({}), k(99, 400))).toBe(false); expect(crosses(order({}), k(99, 1000, false))).toBe(false);
    expect(crosses(order({ side: "sell" }), k(101))).toBe(true); expect(crosses(order({ side: "sell" }), k(99))).toBe(false);
    expect(crosses(order({ type: "stop" }), k(100))).toBe(true); expect(crosses(order({ type: "stop" }), k(99))).toBe(false);
    expect(crosses(order({ type: "stop", side: "sell" }), k(100))).toBe(true);
    expect(fillPrice("buy", 99.99)).toBeGreaterThan(100); expect(crosses(order({}), k(99.99))).toBe(false);
  });
  it("holds a market order until the bell and trims a small gap", () => {
    const a = { ...newAccount("a", "A", 1000, 0), orders: [order({ type: "market", qty: 9.9 })] };
    expect(settle(a, "X", at(100, 1000, false)).account).toBe(a);
    const r = settle(a, "X", at(105));
    expect(r.filled).toHaveLength(1); expect(r.account.orders).toHaveLength(0); expect(r.account.pos.X.qty).toBeLessThan(9.9); expect(r.filled[0].note).toMatch(/Trimmed/);
    const far = settle(a, "X", at(200)); expect(far.filled).toHaveLength(0); expect(far.account.fills[0].dead).toBe(true); expect(far.account.cash).toBe(1000);
  });
  it("never lets a closing order open a new position", () => {
    const stop = order({ type: "stop", side: "sell", qty: 5, exit: true }), a = { ...trade(newAccount("a", "A", 10_000, 0), "buy", 5, 110)!, orders: [stop] };
    const hit = settle(a, "X", at(99)); expect(hit.filled).toHaveLength(1); expect(hit.account.pos.X).toBeUndefined();
    const sold = trade(a, "sell", 5, 110)!, late = settle(sold, "X", at(99)); expect(late.filled).toHaveLength(0); expect(late.account.pos.X).toBeUndefined(); expect(late.account.fills[0].note).toMatch(/Nothing left/); expect(late.account.cash).toBe(sold.cash);
    const part = settle(trade(a, "sell", 3, 110)!, "X", at(99)); expect(part.filled[0].qty).toBeCloseTo(2); expect(part.account.pos.X).toBeUndefined();
  });
  it("buys back shorts before they sink the fund", () => {
    const a = trade(newAccount("a", "A", 1000, 0), "sell", 10, 100)!;
    expect(marginCall(a, at(120))).toBeNull();
    const c = marginCall(a, at(160))!; expect(c.pos.X).toBeUndefined(); expect(c.realised).toBeLessThan(0); expect(equity(c, at(160))).toBeGreaterThan(0);
  });
  it("keeps the first point of a long equity curve", () => {
    let a = newAccount("a", "A", 1000, 0); for (let i = 1; i < 900; i++) a = plot(a, 1000 + i, i * 60_000);
    expect(a.curve.length).toBeLessThanOrEqual(301); expect(a.curve[0]).toEqual([0, 1000]);
  });
});

describe("tokens and currency", () => {
  it("gives ten a day, then bought ones, then none", () => {
    let t = { day: "", used: 0, extra: 1 }; expect(tokensLeft(t, "d1")).toBe(11);
    for (let i = 0; i < 11; i++) t = spendToken(t, "d1")!;
    expect(tokensLeft(t, "d1")).toBe(0); expect(spendToken(t, "d1")).toBeNull(); expect(tokensLeft(t, "d2")).toBe(10);
  });
  it("converts with a real rate or refuses", () => {
    expect(toUsd(928, "INR", { INR: 92.8 })).toBeCloseTo(10); expect(toUsd(10, "USD", {})).toBe(10); expect(toUsd(928, "INR", {})).toBeNull(); expect(toUsd(250, "GBp", { GBP: 0.5 })).toBeCloseTo(5);
  });
});

describe("price sources", () => {
  const y: YahooChart = { meta: { symbol: "AAPL", currency: "USD", shortName: "Apple Inc.", regularMarketPrice: 342.01, regularMarketTime: 1797886801, previousClose: 337.76, currentTradingPeriod: { regular: { start: 1797949800, end: 1797973200 } } }, timestamp: [1, 2, 3], indicators: { quote: [{ open: [10, null, 12], high: [11, 12, 13], low: [9, 10, 11], close: [10.5, 11, 12.5], volume: [100, 5, null] }] } };
  it("reads Yahoo and drops broken bars", () => {
    expect(parseBars(y)).toEqual([{ t: 1, o: 10, h: 11, l: 9, c: 10.5, v: 100 }, { t: 3, o: 12, h: 13, l: 11, c: 12.5, v: 0 }]);
    const shut = parseQuote(y, 1797936000_000)!; expect(shut.open).toBe(false); expect(shut.opensAt).toBe(1797949800_000); expect(shut.changePct).toBeCloseTo(1.258, 2);
    const live = { ...y, meta: { ...y.meta, regularMarketTime: 1797950000 } }; expect(parseQuote(live, 1797950100_000)!.open).toBe(true);
    expect(parseQuote(y, 1797960000_000)!.open).toBe(false);
    expect(parseQuote({ ...y, meta: { ...y.meta, regularMarketPrice: undefined } })).toBeNull();
  });
  it("reads Coinbase candles, stats and ticks", () => {
    expect(parseCandles([[200, 1, 4, 2, 3, 9], [100, 1, 3, 2, 2, 8]])[0]).toEqual({ t: 100, l: 1, h: 3, o: 2, c: 2, v: 8 });
    expect(parseCryptoStats("BTC-USD", { open: "100", last: "110" })).toMatchObject({ price: 110, live: true }); expect(parseCryptoStats("BTC-USD", { open: "0", last: "" })).toBeNull();
    expect(parseTick('{"type":"ticker","product_id":"BTC-USD","price":"45556.56","time":"2026-12-22T10:45:23.043167Z"}')).toMatchObject({ symbol: "BTC-USD", price: 45556.56 });
    expect(parseTick('{"type":"heartbeat","product_id":"BTC-USD"}')).toBeNull(); expect(parseTick("nope")).toBeNull();
  });
  it("rolls days into weeks", () => {
    const d = Array.from({ length: 14 }, (_, i) => ({ t: 1797811200 + i * 86400, o: i, h: i + 2, l: i - 1, c: i + 1, v: 1 })), w = weekly(d);
    expect(w.reduce((s, b) => s + b.v, 0)).toBe(14); expect(w.length).toBeGreaterThan(1); expect(w.length).toBeLessThan(4); expect(w[0].o).toBe(0);
  });
  it("accepts real tickers and rejects junk", () => {
    expect(LISTINGS.length).toBeGreaterThan(60); expect(new Set(LISTINGS.map((l) => l.s)).size).toBe(LISTINGS.length);
    expect(LISTINGS.every((l) => okSymbol(l.s))).toBe(true); for (const s of ["../x", "a b", "", "<X>", "A".repeat(30)]) expect(okSymbol(s)).toBe(false);
    expect(search("tesla")[0].s).toBe("TSLA"); expect(search("btc")[0].s).toBe("BTC-USD");
  });
});
