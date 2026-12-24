import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import shipped from "../public/sponsors.json";
import { NEVER, broken, check, contrast, goodUrl, isDay, isLive, packSeen, readSeen, withSource, type Campaign } from "../src/ads/rules";
import { decide, fits, houseDay, pick, turn, type Viewer } from "../src/ads/pick";
import { countryOf, googleMay, knownCountry } from "../src/ads/zones";

const DAY = "2026-12-24";
const ad = (o: Record<string, unknown> = {}) => ({ id: "example-notebooks", company: "Example Notebooks", headline: "Write it down and keep it", lines: ["Squared paper for sums."], button: "See the notebooks", url: "https://www.example.com/notebooks", colours: { back: "#1F4E46", text: "#FFFFFF" }, places: ["learn", "results", "reward"], start: "2026-12-01", end: "2026-12-31", countries: ["IN"], weight: 1, perDay: 3, category: "shops", ...o });
const read = (...list: unknown[]) => check({ campaigns: list }), one = (o = {}) => read(ad(o)).good[0] as Campaign;
const me = (o: Partial<Viewer> = {}): Viewer => ({ kid: false, member: false, grown: true, day: DAY, country: "IN", seen: {}, hidden: [], ...o });
const law = { warning: "Investments in the securities market are subject to market risks.", licence: "Registration EX000" };

describe("the campaign file", () => {
  it("that ships has no mistakes in it", () => expect(check(shipped).problems).toEqual([]));
  it("takes a good entry, fills in the usual numbers, and reads its own copy back", () => { const c = one({ weight: undefined, perDay: undefined, countries: undefined }); expect(c).toMatchObject({ weight: 1, perDay: 3, countries: [] }); expect(read(c)).toEqual({ good: [c], problems: [] }); });
  it("survives junk", () => { for (const x of [null, undefined, 4, "x", [], {}, { campaigns: "x" }, { campaigns: {} }]) { expect(check(x).good).toEqual([]); expect(check(x).problems).toHaveLength(1); } expect(read(null, 3, [], {}, "a").good).toEqual([]); });
  it("leaves out a bad entry, says why, and keeps the others", () => { const r = read(ad({ id: "Bad Id" }), ad()); expect(r.good.map((c) => c.id)).toEqual(["example-notebooks"]); expect(r.problems[0]).toMatch(/small letters/); });
  it("refuses every kind of mistake", () => {
    const wrong: [string, unknown][] = [["id", "x"], ["id", "house"], ["id", "google"], ["company", ""], ["company", "A".repeat(33)], ["company", "<b>Hi</b>"], ["headline", "x".repeat(61)], ["headline", "flip\u202egnp"], ["headline", 5], ["lines", []], ["lines", ["ok ok", "ok ok", "ok ok"]], ["lines", "one"], ["button", "x".repeat(25)], ["colours", { back: "#777777", text: "#888888" }], ["colours", { back: "red", text: "#FFFFFF" }], ["colours", null], ["picture", "https://evil.example/x.png"], ["picture", "/sponsors/../x.png"], ["picture", "/sponsors/x.svg"], ["places", []], ["places", ["lesson"]], ["start", "2026-02-30"], ["end", "2026-11-01"], ["end", "2099-01-01"], ["countries", ["UK"]], ["countries", "IN"], ["weight", 0], ["weight", 1.5], ["weight", "2"], ["perDay", 99], ["category", "toString"], ["category", "casino"], ["warning", 4], ["contries", ["IN"]]];
    for (const [f, v] of wrong) expect(read(ad({ [f]: v })).good, `${f}: ${JSON.stringify(v)}`).toEqual([]);
  });
  it("never has two with one id", () => expect(read(ad(), ad({ company: "Other" })).good).toHaveLength(1));
  it("a financial product needs its warning and registration", () => { expect(read(ad({ category: "broker" })).good).toEqual([]); expect(read(ad({ category: "broker", warning: law.warning })).good).toEqual([]); expect(read(ad({ category: "broker", ...law })).good).toHaveLength(1); expect(read(ad({ headline: "Loans in a day" })).problems[0]).toMatch(/financial product/); });
  it("keeps the rules", () => { for (const t of ["Play rummy tonight", "Guaranteed returns of 20%", "Returns are guaranteed", "Double your money", "Daily stock tips", "Join our Telegram channel", "No credit check", "Token presale is open", "Crypto presale", "New toys for kids"]) { expect(broken(t), t).not.toBe(""); expect(read(ad({ lines: [t] })).good, t).toEqual([]); } for (const t of ["Better notebooks", "Learn the alphabet", "30-day money-back guarantee", "Books about options"]) expect(broken(t), t).toBe(""); expect(NEVER).toHaveLength(6); });
  it("only takes plain https addresses", () => {
    for (const u of ["https://example.com", "https://www.example.co.in/a-b?c=d&e=%20f#g"]) expect(goodUrl(u), u).toBe(true);
    for (const u of ["http://example.com", "javascript:alert(1)", "//example.com", "https://good.com@evil.com", "https://good.com:8443/", "https:\\\\evil.com", "https://evil.com\\@good.com", "https://127.0.0.1/", "https://0x7f.1/", "https://localhost/", "https://exаmple.com", "https://xn--exmple-cua.com", "https://example.com/a b", " https://example.com", "https://example.com/\n", "https://example.com/\"x", "https://a..com", "", null, 5, `https://example.com/${"x".repeat(300)}`]) expect(goodUrl(u), String(u)).toBe(false);
  });
  it("adds where the visit came from and changes nothing else", () => { expect(withSource("https://example.com")).toBe("https://example.com/?utm_source=capestreet"); expect(withSource("https://example.com/a?x=%20y#z")).toBe("https://example.com/a?x=%20y&utm_source=capestreet#z"); expect(new URL(withSource("https://example.com/?utm_source=other")).searchParams.getAll("utm_source")).toEqual(["capestreet"]); });
  it("knows real days, live days and readable colours", () => { expect(isDay("2028-02-29")).toBe(true); expect(isDay("2027-02-29")).toBe(false); const c = one(); expect([isLive(c, "2026-12-01"), isLive(c, "2026-12-31"), isLive(c, "2027-01-01"), isLive(c, "2027-01-01", 1), isLive(c, "2026-11-30")]).toEqual([true, true, false, true, false]); expect(contrast("#000000", "#ffffff")).toBeCloseTo(21); });
});

describe("which ad to show", () => {
  it("nothing from an empty file", () => { for (const at of ["learn", "results", "arcade", "trade", "feed"] as const) expect(decide([], at, me({ day: ["2026-12-25", "2026-12-26"].find((d) => !houseDay(d)) }), "s", false)).toBeNull(); expect(pick([], "reward", me(), "s")).toBeNull(); });
  it("only in its places, dates and countries", () => { const l = [one()]; expect(fits(l, "learn", me())).toHaveLength(1); expect(fits(l, "trade", me())).toEqual([]); expect(fits(l, "learn", me({ day: "2027-01-01" }))).toEqual([]); expect(fits(l, "learn", me({ country: "US" }))).toEqual([]); expect(fits(l, "learn", me({ country: "" }))).toEqual([]); expect(fits([one({ countries: [] })], "learn", me({ country: "" }))).toHaveLength(1); });
  it("stops at the daily cap, and never brings back a hidden one", () => { const l = [one()]; expect(fits(l, "learn", me({ seen: { "example-notebooks": 2 } }))).toHaveLength(1); expect(fits(l, "learn", me({ seen: { "example-notebooks": 3 } }))).toEqual([]); expect(fits(l, "learn", me({ hidden: ["example-notebooks"] }))).toEqual([]); });
  it("never for under-13s or members, whatever is switched on", () => { for (const v of [me({ kid: true }), me({ member: true })]) { expect(decide([one()], "learn", v, "s", true)).toBeNull(); expect(pick([one()], "reward", v, "s")).toBeNull(); } });
  it("financial products only reach adults", () => { const l = [one({ category: "funds", ...law })]; expect(fits(l, "learn", me({ grown: false }))).toEqual([]); expect(fits(l, "learn", me())).toHaveLength(1); });
  it("is fair by weight and the same for the same seed", () => { const l = [one(), one({ id: "example-pens", weight: 3 })], n = 4000; let pens = 0; for (let i = 0; i < n; i++) if (pick(l, "learn", me(), `s${i}`)!.id === "example-pens") pens++; expect(pens / n).toBeGreaterThan(0.72); expect(pens / n).toBeLessThan(0.78); expect(pick(l, "learn", me(), "x")).toBe(pick(l, "learn", me(), "x")); });
  it("sponsors first, then Google, then our own card now and then", () => {
    const house = [0, 1, 2, 3].map((i) => `2026-12-2${i}`).find(houseDay)!, v = me({ day: house, country: "US" });
    expect(decide([one()], "learn", me(), "s", true)).toMatchObject({ kind: "sponsor" }); expect(decide([one()], "learn", v, "s", true)).toEqual({ kind: "google" }); expect(decide([], "feed", { ...v, seen: { google: 6 } }, "s", true)).toBeNull();
    expect(decide([], "learn", v, "s", false)).toEqual({ kind: "house" }); expect(decide([], "trade", v, "s", false)).toBeNull(); expect(decide([], "learn", { ...v, hidden: ["house"] }, "s", false)).toBeNull(); expect(decide([], "learn", { ...v, day: "2026-12-2" + (Number(house.at(-1)) + 1) }, "s", false)).toBeNull();
  });
  it("gives one space at a time its turn", () => { expect(turn([])).toBeUndefined(); expect(turn([{ key: 1, at: "learn" }, { key: 2, at: "results" }])).toBe(2); expect(turn([{ key: 4, at: "feed" }, { key: 3, at: "feed" }])).toBe(3); });
  it("reads a country from the clock", () => { expect(["Asia/Kolkata", "Asia/Calcutta", "America/New_York", "Europe/London", "Mars/Base", ""].map(countryOf)).toEqual(["IN", "IN", "US", "GB", "", ""]); expect(knownCountry("UK")).toBe(false); expect(["IN", "GB", "DE", ""].map(googleMay)).toEqual([true, false, false, false]); });
});

describe("the server", () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const server = async (...list: unknown[]) => { vi.resetModules(); vi.doMock("../public/sponsors.json", () => ({ default: { campaigns: list } })); return import("../api/go"); };
  const ask = (path: string, head: Record<string, string> = {}) => new Request(`http://localhost/api/go${path}`, { headers: { "user-agent": "Mozilla/5.0", ...head } });
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${DAY}T12:00:00Z`)); log.mockClear(); });
  afterEach(() => { vi.doUnmock("../public/sponsors.json"); vi.useRealTimers(); });
  it("sends a visit to the address in the file and writes one line", async () => { const r = (await server(ad())).GET(ask("?ad=example-notebooks&at=learn")); expect(r.status).toBe(302); expect(r.headers.get("location")).toBe("https://www.example.com/notebooks?utm_source=capestreet"); expect(log.mock.calls).toEqual([[`[ad] visit ${DAY} example-notebooks learn 1`]]); });
  it("refuses anything that isn't in the file", async () => { const { GET } = await server(ad(), ad({ id: "plain-http", url: "http://example.com" }), ad({ id: "long-gone", start: "2026-01-01", end: "2026-02-01" })); for (const q of ["", "?ad=", "?ad=nope", "?ad=https://evil.com", "?ad=//evil.com", "?ad=example-notebooks%00", "?ad=EXAMPLE-NOTEBOOKS", "?ad=__proto__", "?ad=example-notebooks%0d%0aLocation:evil", "?ad=plain-http", "?ad=long-gone", "?url=https://evil.com"]) { const r = GET(ask(q)); expect(r.status, q).toBe(404); expect(r.headers.get("location"), q).toBeNull(); } expect(log).not.toHaveBeenCalled(); });
  it("ignores extra addresses and never logs what a stranger typed", async () => { const r = (await server(ad())).GET(ask("?ad=example-notebooks&at=x%0a[ad]&url=https://evil.com")); expect(r.headers.get("location")).toContain("www.example.com"); expect(log.mock.calls[0][0]).toBe(`[ad] visit ${DAY} example-notebooks other 1`); });
  it("doesn't bill for robots or one visitor tapping all day", async () => { const { GET } = await server(ad()); GET(ask("?ad=example-notebooks&at=learn", { "user-agent": "Googlebot/2.1" })); expect(log).not.toHaveBeenCalled(); for (let i = 0; i < 15; i++) expect(GET(ask("?ad=example-notebooks&at=learn")).status).toBe(302); expect(log).toHaveBeenCalledTimes(10); });
  it("logs honest totals and drops the rest", async () => { const { POST } = await server(ad()), good = packSeen({ [`${DAY}.example-notebooks.learn`]: 3 }), bad = ["2026-12-24.nope.learn.3", `${DAY}.example-notebooks.trade.3`, "2026-12-02.example-notebooks.learn.3", `${DAY}.example-notebooks.learn.999`, `${DAY}.example-notebooks.learn.0`, `${DAY}.example-notebooks.learn.9`, "%0a", "~~"]; expect(POST(ask(`?seen=${good}~${bad.join("~")}`)).status).toBe(204); expect(log.mock.calls).toEqual([[`[ad] seen ${DAY} example-notebooks learn 3`]]); expect(POST(ask("")).status).toBe(204); expect(readSeen("x".repeat(9999), [one()], DAY)).toEqual([]); });
  it("hands over the list, which is empty as shipped", async () => { vi.resetModules(); const { GET } = await import("../api/go"); expect(await GET(ask("?list=1")).json()).toEqual({ campaigns: check(shipped).good }); expect(GET(ask("?ad=example-notebooks")).status).toBe(404); });
});

describe("the card and the counts", () => {
  it("always says it's an ad, who paid, and the legal warning", async () => {
    const { createElement } = await import("react"), { renderToStaticMarkup } = await import("react-dom/server"), { SponsorCard, SponsorSlot } = await import("../src/ads/Sponsor"), c = one({ category: "broker", ...law });
    for (const at of ["learn", "results", "arcade", "trade", "feed"] as const) { const html = renderToStaticMarkup(createElement(SponsorCard, { c, at, go: `/api/go?ad=${c.id}&at=${at}`, onWhy() {}, onHide() {} })); for (const x of [">Ad<", c.company, law.warning, law.licence, "Why am I seeing this?", "Hide this ad", `/api/go?ad=${c.id}&amp;at=${at}`, "sponsored"]) expect(html, at).toContain(x); expect(html).not.toContain("www.example.com"); }
    expect(renderToStaticMarkup(createElement(SponsorSlot, { place: "learn" }))).toBe("");
  });
  it("adds views up by day, keeps them when offline, and sends no name", async () => {
    const { noteView, sendViews, useAds, viewer, hideAd } = await import("../src/ads/store"), now = Date.now(); useAds.setState({ day: "", seen: {}, hidden: {}, owed: {} });
    noteView("example-notebooks", "learn", now); noteView("example-notebooks", "learn", now); noteView("google", "feed", now); expect(viewer(now).seen).toEqual({ "example-notebooks": 2, google: 1 }); expect(viewer(now + 2 * 86_400_000).seen).toEqual({}); hideAd("house"); expect(viewer(now).hidden).toEqual(["house"]);
    const sent: string[] = []; let line = false; vi.stubGlobal("navigator", { get onLine() { return line; }, sendBeacon: (u: string) => { sent.push(u); return true; } });
    sendViews(now); expect(sent).toEqual([]); line = true; sendViews(now); sendViews(now); expect(sent).toHaveLength(1); expect(sent[0]).toMatch(/^\/api\/go\?seen=\d{4}-\d\d-\d\d\.example-notebooks\.learn\.2$/); expect(useAds.getState().owed).toEqual({}); vi.unstubAllGlobals();
  });
});
