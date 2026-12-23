import { beforeEach, describe, expect, it, vi } from "vitest";
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) });
const { BOT_CEILING, RANKS, change, placeOf, reset, seasonOf } = await import("../src/clash/rank");
const { EDITION, ROUNDS, ROUND_MS, cardsFor, score } = await import("../src/clash/round");
const { botShot, reach, readFoe } = await import("../src/clash/match");
const { madeUp, settle, turnSeason, useClash, walkedOut } = await import("../src/clash/store");
const { useGame } = await import("../src/store");
beforeEach(() => { useClash.setState({ points: 900, peak: 900, games: 0, wins: 0, run: 0, bestRun: 0, past: [], live: null, season: seasonOf() }); useGame.getState().reset(); });

describe("rank", () => {
  it("steps up in order", () => { let last = -1; for (let p = 100; p < 2100; p += 7) { const x = placeOf(p), n = RANKS.indexOf(x.rank) * 3 + (x.step ? 3 - x.step : 0); expect(n).toBeGreaterThanOrEqual(last); expect(x.into).toBeGreaterThanOrEqual(0); expect(x.into).toBeLessThanOrEqual(1); if (x.step) expect(x.next).toBeGreaterThan(p); last = n; } expect(placeOf(900).label).toBe("Bronze I"); expect(placeOf(1200).label).toBe("Gold III"); expect(placeOf(2000).label).toBe("Legend"); });
  it("beating someone better pays more, and between equals nothing leaks", () => { expect(change(1000, 1300, "win", 50, false)).toBeGreaterThan(change(1000, 900, "win", 50, false)); expect(change(1200, 1200, "win", 50, false)).toBe(-change(1200, 1200, "lose", 50, false)); expect(change(1000, 1000, "draw", 50, false)).toBe(0); expect(change(2000, 500, "win", 50, false)).toBeGreaterThan(0); });
  it("bots pay half and stop at Gold", () => { expect(change(900, 900, "win", 50, true)).toBe(8); expect(change(BOT_CEILING - 2, 1300, "win", 50, true)).toBe(2); expect(change(BOT_CEILING + 50, 1400, "win", 50, true)).toBe(0); expect(change(BOT_CEILING + 50, 1400, "lose", 50, true)).toBeLessThan(0); });
  it("never falls through the floor", () => expect(100 + change(100, 100, "lose", 0, false)).toBe(100));
  it("a new season pulls everyone closer and pays the last one once", () => { expect(reset(1500)).toBe(1260); expect(reset(700)).toBe(780); useClash.setState({ season: "2020-01", points: 1450, peak: 1500, games: 4, past: [{ at: new Date(2020, 0, 9).getTime(), who: "x", bot: false, out: "win", mine: 1, theirs: 0, d: 5, points: 1450 }] }); const was = useGame.getState().cheddar, t = turnSeason(); expect(t).toMatchObject({ rank: "Platinum", prize: 220 }); expect(useGame.getState().cheddar).toBe(was + 220); expect(turnSeason()).toBeNull(); });
  it("walking out is a loss, once", () => { useClash.setState({ live: { them: 900, bot: false, who: "Swift Bear 22" } }); expect(walkedOut()).toBe(true); expect(useClash.getState().points).toBeLessThan(900); expect(walkedOut()).toBe(false); });
  it("keeps the last matches and the best run", () => { for (let i = 0; i < 34; i++) settle({ out: i % 5 === 4 ? "lose" : "win", who: "Bold Penny 11", them: 900, bot: false, mine: 5, theirs: 4 }); const s = useClash.getState(); expect(s.past).toHaveLength(30); expect(s.bestRun).toBe(4); expect(s.games).toBe(34); });
});
describe("cards", () => {
  it("are the same for both players and always answerable", () => { for (let i = 0; i < 400; i++) { const a = cardsFor(`s${i}`); expect(a).toHaveLength(ROUNDS); if (i < 20) expect(a).toEqual(cardsFor(`s${i}`)); for (const c of a) { expect(c.a).toBeGreaterThanOrEqual(0); expect(c.a).toBeLessThan(c.opts.length); expect(new Set(c.opts).size, `${c.big} ${c.opts}`).toBe(c.opts.length); expect(c.opts.length).toBe(c.kind === "true" ? 2 : 4); expect(c.big.length).toBeLessThan(210); expect(c.why.length).toBeGreaterThan(5); } expect(new Set(a.map((c) => c.big)).size).toBe(ROUNDS); } });
  it("speed helps, the end counts double, and a bold miss costs", () => { expect(score(0, true, 350, false)).toBeGreaterThan(score(0, true, 9000, false)); expect(score(0, true, ROUND_MS, false)).toBe(100); expect(score(ROUNDS - 1, true, 4000, false)).toBe(2 * score(0, true, 4000, false)); expect(score(2, true, 4000, true)).toBe(2 * score(2, true, 4000, false)); expect(score(2, false, 4000, true)).toBe(-80); expect(score(2, false, 4000, false)).toBe(0); expect(score(0, true, 1, false)).toBe(score(0, true, 350, false)); });
});
describe("strangers", () => {
  const card = { v: EDITION, p: 1000, g: 3, n: "Swift Bear 22", l: {} };
  it("only made-up names get through", () => { expect(readFoe(card, "a")?.name).toBe("Swift Bear 22"); for (const n of ["<b>hi</b>", "call me 98765", "Swift Bear 22 http://x", "", 7]) expect(readFoe({ ...card, n }, "a")).toBeNull(); for (let i = 0; i < 50; i++) expect(readFoe({ ...card, n: madeUp() }, "a")).not.toBeNull(); });
  it("another version of the questions isn't a match, and silly ranks are clipped", () => { expect(readFoe({ ...card, v: "0" }, "a")).toBeNull(); expect(readFoe({ ...card, p: 1e9 }, "a")!.points).toBe(3000); expect(readFoe({ ...card, p: NaN }, "a")).toBeNull(); });
  it("looks further the longer you wait", () => { expect(reach(0)).toBe(150); expect(reach(10)).toBe(500); expect(reach(999)).toBe(1200); });
  it("better bots answer better", () => { const c = cardsFor("z")[0], rate = (p: number) => Array.from({ length: 600 }, (_, i) => botShot(c, 1, p, `${p}${i}`)).filter((x) => x.pick === c.a).length / 600; expect(rate(800)).toBeGreaterThan(0.4); expect(rate(1500)).toBeGreaterThan(rate(800) + 0.15); });
});
