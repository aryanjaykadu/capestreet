import { afterEach, describe, expect, it, vi } from "vitest";
import { blend, plain, readFeed, timeOf } from "../api/_lib/news";
import { SKILLS_USED, ago, groupsOf, jumps, namedIn, readMarket, sortOf } from "../src/live/read";
import { LISTINGS } from "../src/trade/symbols";
import { SKILLS } from "../src/tracks";
import type { Quote } from "../src/trade/feed";
afterEach(() => vi.unstubAllGlobals());
const now = Date.UTC(2026, 11, 24, 12), src = { by: "Mint", host: /(^|\.)livemint\.com$/ };
const item = (title: string, link = "https://www.livemint.com/a", date = "Thu, 24 Dec 2026 15:00:00 +0530") => `<item><title><![CDATA[${title}]]></title><link>${link}</link><pubDate>${date}</pubDate></item>`;

describe("reading feeds", () => {
  it("keeps plain text and nothing else", () => { expect(plain("<![CDATA[A &amp; B <script>alert(1)</script> &#8377;5 &lt;img src=x&gt;]]>")).toBe("A & B alert(1) ₹5"); expect(plain("a\u202eb\u0000c")).toBe("a b c"); expect(plain("x".repeat(900)).length).toBe(220); });
  it("only links to the publisher, over a secure address, and drops old or future news", () => {
    const bad = [item("A perfectly fine headline", "http://www.livemint.com/a"), item("A perfectly fine headline", "https://livemint.com.evil.test/a"), item("A perfectly fine headline", "javascript:alert(1)"), item("Short"), item("An old one that nobody needs", undefined, "Thu, 10 Dec 2026 15:00:00 +0530"), item("One from the future, somehow", undefined, "Sat, 26 Dec 2026 15:00:00 +0530")].join("");
    expect(readFeed(bad + item("Nifty ends higher as banks gain"), src, now).map((x) => x.title)).toEqual(["Nifty ends higher as banks gain"]); expect(readFeed("<item><title>broken", src, now)).toEqual([]); expect(readFeed("", src, now)).toEqual([]);
  });
  it("copes with a hostile feed quickly", () => { const t = performance.now(); readFeed("<item>".repeat(60_000), src, now); readFeed(`<item><title>${"<".repeat(200_000)}`, src, now); expect(performance.now() - t).toBeLessThan(2500); });
  it("reads SEBI's dates", () => { expect(new Date(timeOf("24 Dec, 2026 +0530")).toISOString().slice(0, 10)).toBe("2026-12-24"); expect(timeOf("nonsense")).toBe(0); });
  it("puts the newest first, without repeats, and rations official notices", () => { const a = readFeed([1, 2, 3].map((i) => item(`Headline number ${i} for today`, undefined, `Thu, 24 Dec 2026 1${i}:00:00 +0530`)).join(""), src, now), o = Array.from({ length: 20 }, (_, i) => ({ id: `${i}`, title: `Notice number ${i} from the regulator`, by: "SEBI", at: now - i, url: "https://x", official: true })), b = blend([a, a, o]); expect(b.filter((x) => x.official)).toHaveLength(6); expect(b.filter((x) => !x.official)).toHaveLength(3); expect(b.every((x, i) => !i || x.at <= b[i - 1].at)).toBe(true); });
  it("the route refuses anything odd without asking anyone", async () => { const f = vi.fn(); vi.stubGlobal("fetch", f); const { GET } = await import("../api/news"); for (const q of ["", "?region=mars", "?symbol=../x", "?symbol=http://a"]) expect((await GET(new Request(`http://localhost/api/news${q}`, { headers: { "x-real-ip": q } }))).status).toBe(400); expect(f).not.toHaveBeenCalled(); });
  it("one dead source doesn't stop the others", async () => { vi.stubGlobal("fetch", async (u: string) => { if (!u.includes("cnbc")) throw new Error("down"); return new Response(`<item><title>Stocks close higher after a quiet day</title><link>https://www.cnbc.com/x</link><pubDate>${new Date(Date.now() - 6e5).toUTCString()}</pubDate></item>`); }); const { GET } = await import("../api/news"), r = await GET(new Request("http://localhost/api/news?region=us")); expect(r.status).toBe(200); expect((await r.json()).news).toHaveLength(1); });
});
describe("reading headlines", () => {
  it("tells opinions from facts", () => { for (const [t, id] of [["Should you buy, sell or hold Infosys shares?", "opinion"], ["Goldman raises target price on TCS", "opinion"], ["Broker’s Call: Honasa Consumer (Buy)", "opinion"], ["Here are three favorites for 2027", "opinion"], ["Goldman and two other banks list their stock picks", "opinion"], ["How to trade it from here", "opinion"], ["RBI cuts repo rate by 25 basis points", "rates"], ["Infosys Q3 net profit rises 11%", "results"], ["SEBI bans two brokers over fraud", "law"], ["Yes Bank shares jump nearly 7%", "move"], ["Tata Motors to acquire battery maker", "deal"], ["L&T bags orders worth ₹5,000 crore", "order"], ["Gold prices hit a record", "goods"], ["A quiet day at the zoo", "other"]] as const) expect(sortOf(t).id, t).toBe(id); });
  it("points to real topics", () => { for (const s of SKILLS_USED) expect(SKILLS.has(s), s).toBe(true); });
  it("finds companies by their whole name, and isn't fooled by ordinary words", () => { expect(namedIn("Infosys and TCS lead gains in IT")).toEqual(expect.arrayContaining(["INFY.NS", "TCS.NS"])); expect(namedIn("Nvidia opens a new lab")).toContain("NVDA"); expect(namedIn("Apple unveils new chips")).toContain("AAPL"); expect(namedIn("Analysts raise Target price on small caps")).toEqual([]); expect(namedIn("Pineapple exports rise")).toEqual([]); expect(namedIn("")).toEqual([]); });
});
describe("the day in plain words", () => {
  const q = (s: string, m: number, price = 100): Quote => ({ symbol: s, name: s, price, prevClose: 100, changePct: m, currency: "INR", at: now, source: "x", live: false }), list = LISTINGS.filter((l) => l.k === "India").slice(0, 60);
  it("says only what the numbers say", () => { const all = Object.fromEntries([...list.map((l, i) => [l.s, q(l.s, i < 45 ? -1 - i / 50 : 0.5)]), ["^NSEI", q("^NSEI", 0.6)], ["^INDIAVIX", q("^INDIAVIX", -4, 13.2)]]), r = readMarket(list, all, "^NSEI", "^INDIAVIX"); expect(r[0].title).toContain("NIFTY 50 is up 0.6%. 15 of 60 shares rose and 45 fell."); expect(r[0].why).toContain("A few very big companies are doing the lifting"); expect(JSON.stringify(r)).not.toMatch(/NaN|undefined|Infinity/); expect(r.some((x) => x.title.includes("13.2"))).toBe(true); });
  it("stays quiet without prices", () => { expect(readMarket(list, {}, "^NSEI", "^INDIAVIX")).toEqual([]); expect(groupsOf(list, {})).toEqual([]); });
  it("notices what just moved", () => { const j = jumps({ A: 100, B: 100, C: 100, D: 100 }, { A: q("A", 0, 101), B: q("B", 0, 100), C: q("C", 0, 98), D: q("D", 0, 400) }, ["A", "B", "C", "D"], 5); expect(j.map((x) => x.s)).toEqual(["C", "A"]); });
  it("says how long ago", () => expect([ago(now, now), ago(now - 5 * 6e4, now), ago(now - 3 * 36e5, now), ago(now - 864e5, now)]).toEqual(["Just now", "5 min ago", "3 h ago", "1 day ago"]));
});
