import { describe, expect, it } from "vitest";
import { after, book, closeDay, convert, corporate, dayGain, endedDays, equity, floorTo, keyOf, later, maxQty, newAccount, runPlans, settle, type Account, type FeeOf, type Marks, type Order } from "../src/trade/engine";
import { charges, totalOf } from "../src/trade/fees";
import { brief, cash, change, gain, money } from "../src/trade/format";
import { checkUp, report, split, toCsv } from "../src/trade/review";
import { LISTINGS, lotOf, search, sectorOf, short, tradable } from "../src/trade/symbols";
import { treemap } from "../src/trade/treemap";
import { evenOut, okSymbol, parseEvents, parseHits, splitIn, type ApiBar } from "../api/_lib/market";

const S = "TCS.NS", T0 = 1_000_000;
const at = (px: number, o: Partial<NonNullable<Marks[string]>> = {}, s = S): Marks => ({ [s]: { px, lp: px, at: T0, open: true, start: 0, end: 5_000_000, ...o } });
const buy = (a: Account, qty: number, px: number, day = false, when = T0) => book(a, { id: `b${when}${qty}`, sym: S, side: "buy", type: "market", qty, day }, px, when, at(px))!;
const inr = () => newAccount("a", "A", 100_000, 0, "INR", true);
const order = (o: Partial<Order>): Order => ({ id: "o", sym: S, side: "buy", type: "limit", qty: 10, at: 100, placed: 500, lot: 1, ...o });

describe("Indian charges", () => {
  it("matches a hand-worked delivery trade of one lakh", () => {
    const b = totalOf(charges(S, "buy", 100_000, false, false)), s = totalOf(charges(S, "sell", 100_000, false, false));
    // 100 tax + 3.07 exchange + 0.10 SEBI + 15 stamp + 18% GST on 3.17
    expect(b).toBeCloseTo(118.74, 1); expect(s).toBeCloseTo(100 + 3.17 + 0.57 + 15.34, 1);
  });
  it("caps same-day brokerage at twenty rupees and taxes only the sale", () => {
    const b = charges(S, "buy", 1_000_000, true, false), s = charges(S, "sell", 1_000_000, true, false);
    expect(b.find((c) => c.name === "Brokerage")!.amount).toBe(20); expect(b.some((c) => c.name === "Transaction tax")).toBe(false); expect(s.find((c) => c.name === "Transaction tax")!.amount).toBeCloseTo(250);
    expect(s.some((c) => c.name === "Depository fee")).toBe(false); expect(charges(S, "buy", 10_000, true, false)[0].amount).toBeCloseTo(3);
  });
  it("adds a currency cost only when the share is foreign to the account", () => {
    expect(charges("AAPL", "buy", 1000, false, false)).toEqual([]); expect(totalOf(charges("AAPL", "buy", 1000, false, true))).toBeCloseTo(5); expect(totalOf(charges("SHEL.L", "buy", 1000, false, false))).toBeCloseTo(5); expect(totalOf(charges("SHEL.L", "sell", 1000, false, false))).toBe(0);
  });
  it("takes charges out of cash and keeps the books straight", () => {
    let a = book(inr(), { id: "1", sym: S, side: "buy", type: "market", qty: 10 }, 1000, 1, at(1000), undefined, 25)!; a = book(a, { id: "2", sym: S, side: "sell", type: "market", qty: 10 }, 1100, 2, at(1100), undefined, 30)!;
    expect(a.cash).toBeCloseTo(100_000 + 1000 - 55); expect(a.charged).toBe(55); expect(equity(a, {})).toBeCloseTo(a.start + a.realised - a.charged!);
  });
});

describe("orders like a real broker's", () => {
  it("places a target and stop after a fill, and one cancels the other", () => {
    const o = order({ target: 120, stop: 90, local: true }), a = after(buy(inr(), 10, 100), o, 10, 600);
    expect(a.orders.map((x) => [x.type, x.side, x.at])).toEqual([["limit", "sell", 120], ["stop", "sell", 90]]);
    const r = settle(a, S, at(121)); expect(r.filled).toHaveLength(1); expect(r.filled[0].note).toBe("Target reached"); expect(r.account.orders).toHaveLength(0); expect(r.account.pos[S]).toBeUndefined();
    const l = settle(a, S, at(89)); expect(l.filled[0].note).toBe("Stop hit"); expect(l.account.orders).toHaveLength(0); expect(l.account.fills.some((f) => f.dead)).toBe(false);
  });
  it("drops leftover exits when you sell by hand", () => {
    const a = after(buy(inr(), 10, 100), order({ target: 120, stop: 90 }), 10, 600), sold = book(a, { id: "s", sym: S, side: "sell", type: "market", qty: 10 }, 105, 700, at(105))!;
    expect(after(sold, order({ id: "s", side: "sell", exit: true }), 10, 700).orders).toHaveLength(0);
  });
  it("only buys whole shares, and never more than the cash covers after charges", () => {
    const fee: FeeOf = (_a, o, v) => totalOf(charges(o.sym, o.side, v, false, false)), rate = fee(inr(), { sym: S, side: "buy" }, 1e5, at(333)[S]!) / 1e5, q = floorTo(maxQty(inr(), at(333), S, "buy", false, rate), lotOf(S));
    expect(Number.isInteger(q)).toBe(true); const done = book(inr(), { id: "x", sym: S, side: "buy", type: "market", qty: q }, 333.08, 1, at(333), undefined, fee(inr(), { sym: S, side: "buy" }, q * 333.08, at(333)[S]!)); expect(done).not.toBeNull(); expect(done!.cash).toBeGreaterThanOrEqual(0);
    expect(lotOf("AAPL")).toBeLessThan(1); expect(floorTo(0.30000000000000004, 0.0001)).toBe(0.3); expect(floorTo(3, 1)).toBe(3);
  });
  it("compares limits in the market's own currency", () => {
    const m: Marks = { AAPL: { px: 9000, lp: 100, at: T0, open: true } }, a = { ...newAccount("a", "A", 1e6, 0, "INR"), orders: [order({ sym: "AAPL", at: 101, qty: 2, local: true, lot: 0.0001 })] };
    const r = settle(a, "AAPL", m); expect(r.filled).toHaveLength(1); expect(r.account.pos.AAPL.avg).toBeCloseTo(9000, -1);
  });
});

describe("same-day trades", () => {
  it("live apart from long-term ones and close with the market", () => {
    let a = buy(buy(inr(), 10, 100), 5, 100, true); expect(Object.keys(a.pos)).toEqual([S, keyOf({ sym: S, day: true })]);
    expect(endedDays(a, at(110), 4_000_000)).toEqual([]); const e = endedDays(a, at(110), 5_000_001); expect(e).toHaveLength(1); expect(e[0].same).toBe(true);
    a = { ...a, orders: [order({ id: "s1", side: "sell", type: "stop", day: true, exit: true })] }; const c = closeDay(a, e[0].key, 110, 5_000_000, at(110)); expect(c.pos[S].qty).toBe(10); expect(Object.keys(c.pos)).toEqual([S]); expect(c.orders).toHaveLength(0); expect(c.realised).toBeCloseTo(50, 0);
  });
  it("knows when a trade is left over from an earlier day", () => {
    const a = buy(inr(), 5, 100, true, 1000), e = endedDays(a, at(110, { start: 2_000_000, end: 5_000_000 }), 3_000_000); expect(e[0]).toMatchObject({ same: false, on: 1000 });
  });
});

describe("regular buys, splits and dividends", () => {
  it("buys once when due, then waits for the next date", () => {
    const now = Date.UTC(2026, 0, 31, 6), a = { ...inr(), plans: [{ id: "p", sym: S, amount: 1050, every: "month" as const, next: now - 40 * 86_400_000, made: 0 }] }, r = runPlans(a, at(100), now, lotOf);
    expect(r.filled).toHaveLength(1); expect(r.filled[0].qty).toBe(10); expect(r.account.plans![0].next).toBeGreaterThan(now); expect(r.account.plans![0].made).toBe(1); expect(runPlans(r.account, at(100), now + 1, lotOf).filled).toHaveLength(0); expect(runPlans(a, at(100, { open: false }), now, lotOf).account).toBe(a);
    const poor = runPlans({ ...a, plans: [{ ...a.plans[0], amount: 50 }] }, at(100), now, lotOf); expect(poor.filled).toHaveLength(0); expect(poor.account.fills[0].dead).toBe(true);
  });
  it("keeps month ends sensible", () => { const d = new Date(later(new Date(2026, 0, 31, 9).getTime(), "month")); expect([d.getMonth(), d.getDate()]).toEqual([1, 28]); });
  it("a split changes the count, never the value", () => {
    const a = buy(inr(), 10, 1000), b = corporate(a, S, { t: T0 + 1, split: 2 }, 1, 1); expect(b.pos[S]).toMatchObject({ qty: 20, avg: 500 }); expect(equity(b, at(500))).toBeCloseTo(equity(a, at(1000))); expect(corporate(b, S, { t: T0 + 1, split: 2 }, 1, 1)).toBe(b);
    const odd = corporate(buy(inr(), 5, 1000), S, { t: T0 + 1, split: 1.5 }, 1, 1); expect(odd.pos[S].qty).toBe(7); expect(equity(odd, at(1000 / 1.5))).toBeCloseTo(100_000, 0);
  });
  it("pays dividends only on shares held that day", () => {
    let a = buy(inr(), 10, 1000); a = buy(a, 5, 1000, false, T0 + 100); const b = corporate(a, S, { t: T0 + 50, cash: 12 }, 1); expect(b.cash - a.cash).toBeCloseTo(120); expect(b.dividends).toBeCloseTo(120); expect(corporate(b, S, { t: T0 + 50, cash: 12 }, 1)).toBe(b); expect(b.fills[0].paid).toBeCloseTo(120);
  });
  it("counts today's gain from the price paid for shares bought today", () => {
    const old = buy(inr(), 10, 90, false, 10), a = buy(old, 10, 110, false, 5000); expect(dayGain(old, S, 105, 100, 1000)).toBeCloseTo(50); expect(dayGain(a, S, 105, 100, 1000)).toBeCloseTo(50 + 10 * (105 - 100));
  });
});

describe("portfolio report", () => {
  it("splits the money so the parts add up", () => { const a = buy(inr(), 50, 1000), s = split(a, at(1000), "sector"); expect(s.map((x) => x.label)).toEqual(["Technology", "Free cash"]); expect(s.reduce((n, x) => n + x.v, 0)).toBeCloseTo(100_000); });
  it("flags one big bet and praises none it can't see", () => { const a = buy(inr(), 50, 1000), c = checkUp(a, at(1000), T0); expect(c[0].ok).toBe(false); expect(c[0].title).toContain("50%"); expect(checkUp(inr(), {}, T0)).toEqual([]); });
  it("holds back a yearly return until a month has passed", () => { const a = inr(); expect(report(a, {}, 5 * 86_400_000).yearly).toBeNull(); expect(report(a, {}, 400 * 86_400_000).yearly).toBeCloseTo(0); });
  it("saves a spreadsheet that can't run formulas", () => { const a = buy(inr(), 1, 10); a.fills[0].note = '=HYPERLINK("x")'; const csv = toCsv(a); expect(csv.split("\r\n")).toHaveLength(2); expect(csv).toContain("\"'=HYPERLINK"); });
  it("still reads an old dollar account", () => { const { cur: _c, fees: _f, ...old } = newAccount("o", "Main account", 10_000, 0); expect(equity(old, {})).toBe(10_000); expect(toCsv(old)).toContain("(USD)"); });
});

describe("money and markets", () => {
  it("writes rupees the Indian way", () => { expect(cash(1234567.5, "INR")).toBe("₹12,34,567.50"); expect(brief(2.5e7, "INR")).toBe("₹2.5 crore"); expect(brief(150000, "INR")).toBe("₹1.5 lakh"); expect(brief(1.5e6, "USD")).toBe("$1.5M"); expect(money(3811.5, "GBp")).toBe("3,811.50p"); expect(cash(1234.6, "JPY")).toBe("¥1,235"); expect(gain(0, "INR")).toBe("₹0.00"); expect(change(-0.001)).toBe("0.00%"); });
  it("crosses currencies through the dollar", () => { const r = { INR: 90, GBP: 0.8, EUR: 0.9 }; expect(convert(100, "USD", "INR", r)).toBeCloseTo(9000); expect(convert(9000, "INR", "EUR", r)).toBeCloseTo(90); expect(convert(800, "GBp", "USD", r)).toBeCloseTo(10); expect(convert(100, "USX", "USD", r)).toBe(1); expect(convert(1, "ZZZ", "INR", r)).toBeNull(); });
  it("lists 150 Indian shares, each once, each with a sector", () => { const i = LISTINGS.filter((l) => l.k === "India"); expect(i.length).toBeGreaterThanOrEqual(150); expect(i.every((l) => l.g && okSymbol(l.s))).toBe(true); expect(sectorOf("TCS.NS")).toBe("Technology"); expect(tradable("^NSEI")).toBe(false); expect(short("USDINR=X")).toBe("USD/INR"); });
  it("finds things the way people type them", () => { for (const [q, s] of [["zomato", "ETERNAL.NS"], ["hdfc bank", "HDFCBANK.NS"], ["gold", "GC=F"], ["tcs", "TCS.NS"], ["infy", "INFY.NS"], ["nifty", "^NSEI"], ["bitcoin", "BTC-USD"]]) expect(search(q).slice(0, 4).map((l) => l.s), q).toContain(s); });
  it("fills the heat map exactly", () => { const t = treemap([9, 5, 3, 2, 1, 1, 0].map((v, i) => ({ v, it: i })), 340, 400); expect(t).toHaveLength(6); expect(t.reduce((n, x) => n + x.w * x.h, 0)).toBeCloseTo(340 * 400, 3); expect(t.every((x) => x.x >= -1e-6 && x.y >= -1e-6 && x.x + x.w <= 340.001 && x.y + x.h <= 400.001)).toBe(true); });
  it("reads search results and company events", () => {
    expect(parseHits([{ symbol: "TCS.NS", longname: "Tata Consultancy Services", exchDisp: "NSE", quoteType: "EQUITY", sector: "Technology" }, { symbol: "BAD SYM", quoteType: "EQUITY" }, { symbol: "X", quoteType: "OPTION" }, { symbol: "GOLDCASE.NS", longname: "Zerodha Gold ETF", quoteType: "EQUITY" }])).toMatchObject([{ s: "TCS.NS", t: "Share", g: "Technology" }, { s: "GOLDCASE.NS", t: "Fund" }]);
    expect(parseEvents({ dividends: { a: { amount: 12, date: 200 } }, splits: { b: { date: 100, numerator: 2, denominator: 1 } } })).toEqual([{ t: 100_000, split: 2 }, { t: 200_000, cash: 12 }]); expect(parseEvents()).toEqual([]);
  });
});

describe("share splits", () => {
  const b = (t: number, c: number, v = 10): ApiBar => ({ t, o: c, h: c + 1, l: c - 1, c, v }), five = { x: { date: 300, numerator: 5, denominator: 1 } };
  it("turns a pretend crash back into a normal chart", () => { const out = evenOut([b(100, 11_300), b(200, 11_000), b(300, 2250), b(400, 2300)], five); expect(out.map((x) => x.c)).toEqual([2260, 2200, 2250, 2300]); expect(out[0].v).toBe(50); });
  it("leaves prices alone when the source has already adjusted them", () => { const bars = [b(100, 2260), b(200, 2200), b(300, 2250)]; expect(evenOut(bars, five)).toEqual(bars); expect(evenOut(bars)).toEqual(bars); });
  it("handles merged shares too", () => { expect(evenOut([b(100, 2), b(300, 21)], { x: { date: 300, numerator: 1, denominator: 10 } }).map((x) => x.c)).toEqual([20, 21]); });
  it("only counts a split from the same session", () => { const start = 1_797_997_500_000; expect(splitIn({ start, at: start + 3_600_000 }, { x: { date: start / 1000, numerator: 5, denominator: 1 } })).toBe(5); expect(splitIn({ start: start + 86_400_000, at: 0 }, { x: { date: start / 1000, numerator: 5, denominator: 1 } })).toBeUndefined(); expect(splitIn({ start, at: 0 })).toBeUndefined(); });
});
