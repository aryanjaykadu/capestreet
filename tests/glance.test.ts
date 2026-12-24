import { afterEach, describe, expect, it, vi } from "vitest";
import { alongside, arrange, bumpy, cut, freshen, glance, grown, homeOf, mend, mendDays, middle, newest, place, sentence, signed, size, startOf, suspicious, thin, together, unsplit, yearly, years, PERIODS, type Glance, type Period, type Point } from "../src/trade/glance";
import { LISTINGS } from "../src/trade/symbols";

const D = 86_400, T0 = Date.UTC(2025, 0, 6, 9) / 1000;
/** One close a day from a list of prices. */
const run = (...c: number[]): Point[] => c.map((x, i) => [T0 + i * D, x]);
const g = (...c: number[]) => glance(run(...c))!;
const utc = (s: string) => Date.parse(`${s}T09:00:00Z`) / 1000;
const say = (x: Glance, p: Period = "1y") => sentence(x, p).join(" ");

describe("summing up a price", () => {
  it("reads a rise with a fall on the way", () => {
    const x = g(100, 120, 96, 110, 130, 134);
    expect(x).toMatchObject({ first: 100, last: 134, high: 134, low: 96, top: 120, rose: 4, moves: 5 }); expect(x.fall).toBeCloseTo(0.2); expect(x.topAt).toBe(T0 + D); expect(x.bottomAt).toBe(T0 + 2 * D); expect(x.backAt).toBe(T0 + 4 * D);
    expect(x.jump).toBeCloseTo(0.2); expect(x.jumpAt).toBe(T0 + D); expect(say(x)).toBe("Up 34% in a year, with a fall of 20% on the way.");
  });
  it("handles a price that never moves", () => { const x = g(50, 50, 50, 50); expect(x).toMatchObject({ fall: 0, swing: 0, jump: 0, rose: 0, backAt: null }); expect(place(x)).toBeNull(); expect(bumpy(x.swing)).toBe("Very calm"); expect(say(x)).toBe("Almost where it was a year ago, with only small moves in between."); });
  it("works with two points and refuses fewer", () => { expect(g(100, 90)).toMatchObject({ moves: 1, first: 100, last: 90, backAt: null }); expect(glance(run(100))).toBeNull(); expect(glance([])).toBeNull(); expect(glance([[1, NaN], [2, 0], [3, 5]])).toBeNull(); });
  it("doesn't call a move across a long gap one day's work", () => { const x = glance([[T0, 100], [T0 + D, 101], [T0 + 40 * D, 60], [T0 + 41 * D, 61]])!; expect(x.moves).toBe(2); expect(x.jump).toBeCloseTo(1 / 60, 3); expect(x.fall).toBeCloseTo(1 - 60 / 101); });
  it("knows when a fall never recovers", () => { const x = g(100, 150, 60, 80, 90); expect(x.backAt).toBeNull(); expect(x.fall).toBeCloseTo(0.6); expect(say(x)).toBe("Down 10% in a year, but 50% above its lowest point."); });
  it("keeps the first and last point of about forty", () => { const all = run(...Array.from({ length: 1250 }, (_, i) => i + 1)), t = thin(all); expect(t).toHaveLength(40); expect(t[0]).toEqual(all[0]); expect(t[39]).toEqual(all[1249]); });
  it("moves on to a newer price, but not to a split or an older one", () => {
    const x = g(100, 120, 96, 110), at = x.lastAt + 60; expect(freshen(x, 125, at)).toMatchObject({ last: 125, high: 125, backAt: at }); expect(freshen(x, 90, at).fall).toBeCloseTo(0.25); expect(freshen(x, 22, at)).toBe(x); expect(freshen(x, 111, x.lastAt)).toBe(x); expect(freshen(x, 111, at).line.at(-1)).toEqual([at, 111]);
  });
});

describe("periods", () => {
  it("start on the same date, or the last day of a shorter month", () => { expect(startOf("1mo", Date.UTC(2026, 2, 31, 5) / 1000)).toBe(Date.UTC(2026, 1, 28) / 1000); expect(startOf("5y", utc("2026-12-23"))).toBe(Date.UTC(2021, 11, 23) / 1000); });
  it("give five days six closes, because it takes six to make five moves", () => { expect(cut(run(1, 2, 3, 4, 5, 6, 7, 8), "5d", 0).map((x) => x[1])).toEqual([3, 4, 5, 6, 7, 8]); expect(say(glance(cut(run(1, 2, 100, 101, 102, 101, 103, 104), "5d", 0))!, "5d")).toBe("Up 4% in 5 days, rising on 4 of 5 days."); });
  it("replace today's price instead of adding a second one", () => { const d = run(1, 2), t = d[1][0]; expect(newest(d, 3, t + 3600)).toEqual([d[0], [t + 3600, 3]]); expect(newest(d, 3, t + D)).toHaveLength(3); expect(newest(d, 3, t - 2 * D)).toBe(d); expect(newest(d, NaN, t + D)).toBe(d); });
  it("say so when a company is newer than the period", () => { const now = utc("2026-12-23"), x = glance([[utc("2024-11-13"), 400], [utc("2025-06-02"), 500], [now, 420]], { period: "5y", now })!; expect(x.young).toBe(true); expect(sentence(x, "5y")[0]).toBe("Up 5% since its prices here began in November 2024,"); expect(glance([[utc("2021-12-24"), 400], [now, 420]], { period: "5y", now })!.young).toBeUndefined(); });
});

describe("splits and spin-offs never look like a crash", () => {
  const five = run(1000, 1010, 1020, 205, 206);
  it("spots the step and lines it up", () => { expect(suspicious(five)).toBe(true); expect(suspicious(run(100, 103, 99))).toBe(false); const x = glance(unsplit(five, [{ at: T0 + 3 * D, n: 5 }]))!; expect(x.first).toBe(200); expect(x.fall).toBe(0); });
  it("leaves lined-up prices alone, and never hides a real crash", () => { const ok = run(200, 202, 204, 205); expect(unsplit(ok, [{ at: T0 + 3 * D, n: 5 }])).toEqual(ok); const crash = run(100, 64, 66); expect(unsplit(crash, [])).toEqual(crash); expect(unsplit(crash, [{ at: T0 + 2 * D, n: 5 }])).toEqual(crash); });
  it("finds a step the source left on the wrong day", () => { const x = unsplit([[T0, 4260], [T0 + D, 4279], [T0 + 2 * D, 2864.93], [T0 + 150 * D, 2900]], [{ at: T0 + 150 * D, n: 1.5 }]); expect(x[1][1]).toBeCloseTo(2852.7, 1); expect(x[3][1]).toBe(2900); });
  it("handles merged shares", () => { expect(unsplit(run(2, 2.1, 21, 22), [{ at: T0 + 2 * D, n: 0.1 }]).map((x) => +x[1].toFixed(6))).toEqual([20, 21, 21, 22]); });
  it("evens out a spin-off by day and by week, once", () => {
    const d: Point[] = [[utc("2025-10-10"), 670], [utc("2025-10-13"), 660.75], [utc("2025-10-14"), 395.45], [utc("2025-10-15"), 392]], out = mendDays("TMPV.NS", d); expect(out[1][1]).toBeCloseTo(395.45); expect(glance(out)!.fall).toBeLessThan(0.03); expect(mendDays("TMPV.NS", out)).toEqual(out); expect(mendDays("AAPL", d)).toBe(d);
    const b = (t: number, o: number, c: number) => ({ t, o, h: Math.max(o, c), l: Math.min(o, c), c, v: 1 }), w = mend("TMPV.NS", [b(utc("2025-10-06"), 700, 680), b(utc("2025-10-13"), 675, 396), b(utc("2025-10-20"), 396, 400)]); expect(w[0].c).toBeCloseTo(407, 0); expect(w[1].o).toBeCloseTo(404, 0); expect(w[1].c).toBe(396); expect(w[1].l).toBe(396);
  });
});

describe("longer looks", () => {
  it("turns five years into a yearly rate, and leaves a single year alone", () => { expect(yearly({ first: 100, last: 200, firstAt: 0, lastAt: 5 * 365.25 * D })).toBeCloseTo(0.1487, 3); expect(yearly({ first: 100, last: 200, firstAt: 0, lastAt: 365 * D })).toBeNull(); expect(grown({ first: 80, last: 100 })).toBe(12_500); });
  it("counts calendar years from the close before", () => {
    const d: Point[] = [[utc("2023-12-20"), 90], [utc("2023-12-29"), 100], [utc("2024-06-03"), 80], [utc("2024-12-31"), 120], [utc("2025-12-31"), 90], [utc("2026-12-23"), 99]], y = years(d, utc("2026-12-23"));
    expect(y.map((x) => [x.year, +x.change.toFixed(3), !!x.now])).toEqual([[2026, 0.1, true], [2025, -0.25, false], [2024, 0.2, false]]); expect(years(d, utc("2026-12-23"), true).at(-1)).toMatchObject({ year: 2023, part: true }); expect(years([], 0)).toEqual([]);
    expect(years([[utc("2020-05-01"), 5], [utc("2020-12-31"), 6], [utc("2023-12-29"), 8]], utc("2024-01-05"))).toEqual([]);
  });
  it("compares over the same dates only", () => { const ix = run(100, 101, 102, 103, 104, 105), x = glance(run(10, 11, 12, 13, 14).slice(2))!; expect(alongside(ix, x)).toMatchObject({ first: 102, last: 104 }); expect(alongside(ix.slice(4), x)).toBeNull(); expect(alongside([], x)).toBeNull(); });
  it("starts everyone on the newest one's first day", () => {
    const now = utc("2026-12-23"), long = Array.from({ length: 300 }, (_, i): Point => [now - (299 - i) * D, 100 + i]), late = long.slice(200).map(([t, c]): Point => [t, c * 2]), r = together([{ symbol: "A", currency: "INR", days: long }, { symbol: "B", currency: "USD", days: late }], "1y", now)!;
    expect(r.late).toBe("B"); expect(r.rows.map((x) => x.g.firstAt)).toEqual([late[0][0], late[0][0]]); expect(r.rows[0].g.last / r.rows[0].g.first).toBeCloseTo(r.rows[1].g.last / r.rows[1].g.first); expect(together([], "1y", now)).toBeNull(); expect(together([{ symbol: "A", currency: "INR", days: long }], "6mo", now)!.late).toBeUndefined();
  });
  it("picks a home index for every kind of name", () => { expect(homeOf("TCS.NS")!.s).toBe("^NSEI"); expect(homeOf("BRK-B")!.s).toBe("^GSPC"); expect(homeOf("7203.T")!.n).toBe("Nikkei 225"); expect(homeOf("ETH-USD")!.s).toBe("BTC-USD"); for (const s of ["^NSEI", "^GSPC", "BTC-USD", "USDINR=X", "GC=F", "^VIX", "^INDIAVIX", "ABC.ZZ"]) expect(homeOf(s), s).toBeNull(); expect(LISTINGS.filter((l) => ["India", "US stock", "World", "ETF"].includes(l.k)).every((l) => homeOf(l.s))).toBe(true); });
});

describe("words and order", () => {
  it("writes sizes and signs plainly", () => { expect(size(0.342)).toBe("34%"); expect(size(-0.0341)).toBe("3.4%"); expect(size(0.0996)).toBe("10%"); expect(size(12.04)).toBe("1,204%"); expect(signed(0.342)).toBe("+34.2%"); expect(signed(-0.0312)).toBe("−3.1%"); expect(signed(-0.0001)).toBe("0.0%"); expect(signed(12.041)).toBe("+1,204%"); });
  it("only talks about the past", () => {
    const seen = [g(100, 101), g(100, 102, 104), g(100, 250), g(100, 420), g(100, 60, 101), g(100, 99, 97, 95, 96), g(100, 40), g(100, 200, 150), g(100, 90, 80, 86), g(100, 101, 100)].flatMap((x) => PERIODS.map((p) => say(x, p.id)));
    for (const s of seen) { expect(s).toMatch(/^[A-Z].*\.$/); expect(s).not.toMatch(/\b(buy|sell|cheap|will|should|likely|expect|undervalued|target)\b|NaN|Infinity|[–—]/i); }
    expect(say(g(100, 420, 420), "5y")).toBe("Grew to 4.2 times its price in 5 years, without a single fall.");
  });
  it("sorts each way and puts missing numbers last", () => { const by: Record<string, Glance> = { a: g(100, 110), b: g(100, 90, 130), c: g(100, 101, 80) }, list = [{ s: "z", n: "zed" }, { s: "c", n: "Cat" }, { s: "a", n: "ant" }, { s: "b", n: "Bee" }], o = (k: Parameters<typeof arrange>[1]) => arrange(list, k, (s) => by[s]).map((x) => x.s).join(""); expect(o("name")).toBe("abcz"); expect(o("up")).toBe("bacz"); expect(o("down")).toBe("cabz"); expect(o("low")).toBe("cabz"); expect(o("wild").endsWith("z")).toBe(true); expect(o("calm")[0]).toBe("a"); });
  it("finds the middle", () => { expect(middle([3, 1, 2])).toBe(2); expect(middle([1, 2, 3, 4])).toBe(2.5); expect(middle([])).toBeNull(); });
});

describe("/api/glance", () => {
  afterEach(() => vi.unstubAllGlobals());
  const ask = async (q: string) => { const { GET } = await import("../api/glance"); const r = await GET(new Request(`http://localhost/api/glance?${q}`)); return { status: r.status, cache: r.headers.get("cache-control"), body: await r.json() }; };
  const now = Math.floor(Date.now() / 1000), days = (n: number, f: (i: number) => number | null) => ({ timestamp: Array.from({ length: n }, (_, i) => now - (n - 1 - i) * D), indicators: { quote: [{ close: Array.from({ length: n }, (_, i) => f(i)) }] } });
  /** Stands in for the price source and remembers what it was asked. */
  const source = (by: Record<string, object>, events: Record<string, object | null> = {}) => { const asked: string[] = []; vi.stubGlobal("fetch", async (url: string) => { asked.push(url); const u = new URL(url); if (u.pathname.includes("/spark")) return Response.json({ spark: { result: u.searchParams.get("symbols")!.split(",").filter((s) => by[s]).map((s) => ({ symbol: s, response: [by[s]] })) } }); const s = decodeURIComponent(u.pathname.split("/").at(-1)!), e = events[s]; return e === null ? new Response("busy", { status: 500 }) : Response.json({ chart: { result: [{ meta: { symbol: s }, events: e, indicators: { quote: [{}] } }] } }); }); return asked; };
  it("refuses bad input", async () => { for (const q of ["", "symbols=", "symbols=a%20b", "symbols=AAPL&range=2y", "symbols=AAPL&range=constructor", `symbols=${Array.from({ length: 41 }, (_, i) => `S${i}`)}`, "symbols=A,B,C,D,E,F&full=1"]) expect((await ask(q)).status, q).toBe(400); });
  it("asks once, fills the empty last day, and returns what it can", async () => {
    const asked = source({ GOOD: { meta: { symbol: "GOOD", currency: "INR", regularMarketPrice: 200, regularMarketTime: now }, ...days(200, (i) => (i === 199 ? null : 100 + i / 2)) } }), r = await ask("symbols=good,GONE&range=6mo");
    expect(r.status).toBe(200); expect(r.body.missing).toEqual(["GONE"]); expect(r.body.glances[0]).toMatchObject({ symbol: "GOOD", currency: "INR", last: 200, first: 100 }); expect(r.body.glances[0].line).toHaveLength(40); expect(r.cache).toContain("s-maxage=3600"); await ask("symbols=GOOD,GONE&range=6mo"); expect(asked).toHaveLength(1);
  });
  it("never shows a split as a crash", async () => {
    const bars = { meta: { symbol: "X", currency: "USD", regularMarketPrice: 21, regularMarketTime: now }, ...days(20, (i) => (i < 15 ? 100 : 20)) }, at = now - 4 * D;
    source({ CUT: bars, LOST: bars, FELL: bars }, { CUT: { splits: { a: { date: at, numerator: 5, denominator: 1 } } }, LOST: null }); const r = await ask("symbols=CUT,LOST,FELL&range=1mo"), by = Object.fromEntries(r.body.glances.map((x: Glance) => [x.symbol, x]));
    expect(by.CUT.fall).toBe(0); expect(by.CUT.first).toBe(20); expect(r.body.missing).toEqual(["LOST"]); expect(by.FELL.fall).toBeCloseTo(0.8); expect(r.cache).toContain("s-maxage=60");
  });
  it("counts five days from the close before them", async () => {
    const t = Array.from({ length: 5 }, (_, d) => [0, 1, 2].map((k) => now - (4 - d) * D - (2 - k) * 900)).flat(); source({ WEEK: { meta: { symbol: "WEEK", currency: "USD", chartPreviousClose: 100, regularMarketPrice: 110, regularMarketTime: now, gmtoffset: 43_200 - (now % D) }, timestamp: t, indicators: { quote: [{ close: t.map((_, i) => 101 + Math.floor(i / 3)) }] } } }); const x = (await ask("symbols=WEEK&range=5d")).body.glances[0];
    expect(x).toMatchObject({ first: 100, last: 110, moves: 5, rose: 5 }); expect(x.line.length).toBeGreaterThan(10); expect(x.young).toBeUndefined();
  });
  it("sends every close when asked, and says when the source is down", async () => { source({ ALL: { meta: { symbol: "ALL", regularMarketPrice: 5, regularMarketTime: now }, ...days(300, () => 5) } }); expect((await ask("symbols=ALL&range=5y&full=1")).body.glances[0].days).toHaveLength(300); vi.stubGlobal("fetch", async () => { throw new Error("down"); }); expect((await ask("symbols=NEW&range=5y")).status).toBe(502); });
});
