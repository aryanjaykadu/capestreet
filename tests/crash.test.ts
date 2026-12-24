import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../src/lib/juice", () => ({ play: () => {}, buzz: () => {}, isCalm: () => true, confetti: () => {} }));
const { CALM, LATEST, PURSE, SEATS, WORTH, bellAt, dice, openMarket, packHabit, readFlow, readHabit, rebuild, rumours, settle, step, strangers } = await import("../src/crash/market");
const { PLAIN, learn, nameOf, readRound, shadowRun } = await import("../src/crash/shadow");
const { tell } = await import("../src/crash/replay");
const { sunday } = await import("../src/crash/store");
const live = await import("../src/crash/live");
const night = (seed: number, end = bellAt(dice(seed, 5, 5))) => { const m = openMarket(seed, 1, strangers(seed, SEATS - 1)); for (let k = 0; k < end; k++) step(m, CALM); return m; };

describe("the market", () => {
  it("makes real bubbles that burst, on most nights but not the same way twice", () => {
    let burst = 0; const highs = new Set<number>(); for (let s = 1; s <= 200; s++) { const m = night(s * 7919), p = m.ticks.map((t) => t.price), top = Math.max(...p), after = Math.min(...p.slice(p.indexOf(top))); highs.add(Math.round(top)); if (after < top * 0.72) burst++; for (const x of p) expect(Number.isFinite(x) && x >= 4 && x <= 2000).toBe(true); expect(top).toBeGreaterThan(130); }
    expect(burst).toBeGreaterThan(150); expect(burst).toBeLessThan(200); expect(highs.size).toBeGreaterThan(60);
  });
  it("comes out the same on every phone, even for someone who joined late", () => {
    const f = Array.from({ length: 90 }, (_, k) => (k % 7 ? CALM : { b: 250 * (k % 3), s: 100, nb: 1, ns: 1 })), h = strangers(5, 20), a = rebuild(5, 10, h, f), b = openMarket(5, 10, h); f.forEach((x) => step(b, x)); expect(b.ticks).toEqual(a.ticks); expect(b.crowd).toEqual(a.crowd);
  });
  it("moves when people buy and sell", () => { const at = (b: number, s: number) => step(openMarket(9, 5, []), { b, s, nb: b ? 1 : 0, ns: s ? 1 : 0 }).price; expect(at(1000, 0)).toBeGreaterThan(WORTH); expect(at(0, 1000)).toBeLessThan(WORTH); expect(at(0, 0)).toBe(WORTH); });
  it("makes no money out of nothing", () => { let all = 0; for (let s = 1; s <= 200; s++) { const m = night(s * 7919), avg = m.crowd.reduce((a, t) => a + settle(t), 0) / m.crowd.length; all += avg / 200; } console.log("crowd average", Math.round(all)); expect(all).toBeLessThan(PURSE); expect(all).toBeGreaterThan(PURSE * 0.75); });
  it("pays what shares are worth at the bell, whatever the price says", () => { expect(settle({ cash: 0, shares: 4 })).toBe(400); expect(settle({ cash: PURSE, shares: 0 })).toBe(PURSE); });
  it("rings somewhere in the last part, and spaces out the rumours", () => { expect(bellAt(0)).toBeGreaterThan(60); expect(bellAt(0.9999)).toBe(LATEST); for (let s = 0; s < 50; s++) { const r = rumours(s); expect(new Set(r.map((x) => x.i)).size).toBe(3); expect(r[1].at - r[0].at).toBeGreaterThan(9); } });
  it("refuses odd numbers from outside", () => { for (const x of [null, [1, 2], [1, 2, 3, NaN], [-1, 0, 0, 0], ["1", 0, 0, 0]]) expect(readFlow(x, 9)).toBeNull(); expect(readFlow([1e12, 0, 999, 0], 9)).toEqual({ b: 360_000, s: 0, nb: 9, ns: 0 }); expect(readHabit([1, 2, 3])).toBeNull(); expect(readHabit([1, 2, 3, "4", 5])).toBeNull(); expect(packHabit(readHabit([-5, 500, 3, 4, 5])!)).toEqual([0, 100, 3, 4, 5]); });
});
describe("the Shadow", () => {
  it("learns who chases and who panics", () => {
    const m = night(7919 * 4), p = m.ticks.map((t) => t.price), top = p.indexOf(Math.max(...p)), low = p.indexOf(Math.min(...p.slice(top)), top), late = readRound(m.ticks, [{ k: top, v: 500, p: p[top] }, { k: Math.min(low, top + 8), v: -300, p: p[Math.min(low, top + 8)] }]), early = readRound(m.ticks, [{ k: 1, v: 500, p: p[1] }]);
    expect(late.chase!).toBeGreaterThan(early.chase!); expect(early.quick!).toBeGreaterThan(late.quick!); expect(early.panic).toBe(8);
    let h = PLAIN; for (let i = 0; i < 30; i++) h = learn(h, i, { panic: 90 }); expect(h.panic).toBeGreaterThan(85); expect(h.chase).toBe(PLAIN.chase); expect(learn(PLAIN, 0, {})).toEqual(PLAIN);
  });
  it("plays the same market fairly", () => { for (let s = 1; s < 60; s++) { const m = night(s), r = shadowRun(m, PLAIN); expect(r.end).toBeGreaterThanOrEqual(0); expect(r).toEqual(shadowRun(m, PLAIN)); let cash = PURSE; for (const d of r.deals) { cash -= d.v; expect(cash).toBeGreaterThan(-0.01); expect(d.p).toBe(m.ticks[d.k].price); } } });
  it("always has a name", () => { for (let s = 0; s < 80; s++) for (const h of strangers(s, 3)) expect(nameOf(h).title.length).toBeGreaterThan(4); expect(nameOf(PLAIN).title).toBe("The Newcomer"); });
});
describe("the replay", () => {
  it("only says things that happened, in order", () => { for (let s = 1; s <= 150; s++) { const m = night(s * 31), r = shadowRun(m, strangers(s, 1)[0]), t = tell(m.ticks, r.deals, r.end, PURSE); expect(t.moments.length).toBeGreaterThan(0); expect(t.high).toBe(Math.max(...m.ticks.map((x) => x.price))); for (const [i, x] of t.moments.entries()) { expect(x.k).toBeLessThan(m.ticks.length); if (i) expect(x.k).toBeGreaterThanOrEqual(t.moments[i - 1].k); expect(`${x.title} ${x.line}`).not.toMatch(/NaN|undefined|Infinity|-\d| 0 traders/); } } });
  it("copes with someone who never traded", () => { const t = tell(night(3).ticks, [], PURSE, PURSE); expect(t.headline).toBe("You stayed out"); expect(t.moments.some((m) => m.title === "You never bought")).toBe(true); });
});
describe("Sunday nights", () => {
  it("is 9 PM in India, every week, and never in the past", () => { for (let i = 0; i < 400; i++) { const now = Date.UTC(2026, 11, 24) + i * 3_333_333, s = sunday(now), d = new Date(s.from); expect([d.getUTCDay(), d.getUTCHours(), d.getUTCMinutes()]).toEqual([0, 15, 30]); expect(s.to).toBeGreaterThan(now); expect(s.on).toBe(now >= s.from); } });
});
describe("the room", () => {
  const { useNight, hear } = live, base = useNight.getState(); afterEach(() => { live.leave(); useNight.setState(base); vi.useRealTimers(); });
  it("ignores anything odd from other phones", () => {
    useNight.setState({ live: true, phase: "room" }); for (const b of [null, 7, [], {}, { t: "__proto__" }, { t: "s", seed: "x" }, { t: "s", seed: 1, n: 5, h: Array(500).fill([1, 2, 3, 4, 5]) }, { t: "all", seed: 1 }, { t: "f", w: 1e9 }, { t: "k", k: 1, f: [[0, 0, 0, 0]] }]) expect(() => hear({ from: "a", body: b })).not.toThrow(); expect(useNight.getState().phase).toBe("room"); expect(useNight.getState().mates).toEqual({});
  });
  it("lets a latecomer in with the same market as everyone else", () => { useNight.setState({ live: true, phase: "room" }); const h = strangers(3, 10), f = [250, 0, 1, 0, 0, 0, 0, 0, 0, 100, 0, 1]; hear({ from: "boss", body: { t: "all", seed: 3, n: 2, h: h.map(packHabit), f } }); const s = useNight.getState(); expect(s.phase).toBe("play"); expect(s.market!.ticks).toEqual(rebuild(3, 2, h, [{ b: 250, s: 0, nb: 1, ns: 0 }, CALM, { b: 0, s: 100, nb: 0, ns: 1 }]).ticks); });
  it("follows the timekeeper, and nobody else", () => {
    vi.useFakeTimers({ now: 1_800_000_000_000 }); useNight.setState({ live: true, phase: "room" }); const h = strangers(3, 10).map(packHabit); hear({ from: "boss", body: { t: "s", seed: 3, n: 2, h } }); expect(useNight.getState().phase).toBe("play");
    hear({ from: "boss", body: { t: "k", k: 1, f: [[250, 0, 1, 0]] } }); expect(useNight.getState().tick).toBe(2); hear({ from: "thief", body: { t: "k", k: 2, f: [[9e9, 0, 1, 0]], e: 1 } }); expect(useNight.getState().tick).toBe(2); expect(useNight.getState().phase).toBe("play");
    hear({ from: "boss", body: { t: "k", k: 3, f: [[250, 0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]] } }); expect(useNight.getState().tick).toBe(4); vi.setSystemTime(1_800_000_004_000); expect(live.deal("buy")).toBe(true); expect(useNight.getState().cash).toBe(750); live.deal("out"); expect(useNight.getState().shares).toBe(0); expect(live.deal("sell")).toBe(false);
    hear({ from: "boss", body: { t: "k", k: 4, f: [[0, 0, 0, 0]], e: 1 } }); expect(useNight.getState().phase).toBe("done"); expect(useNight.getState().finish!.end).toBe(994);
  });
});
