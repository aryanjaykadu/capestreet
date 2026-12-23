import { beforeEach, describe, expect, it, vi } from "vitest";
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) });
const { capeOf, isPlus, useGame } = await import("../src/store");
const { CAPES, DAY, MONTH, PERKS, endOf, tierOf } = await import("../src/data/capes");
const { SUITS } = await import("../src/hero/types");
const { canWear } = await import("../src/hero/store");
const { adsLeft } = await import("../src/ads/engine");
const { young } = await import("../src/people/people");
const { spendToken, tokensLeft } = await import("../src/trade/engine");
const { GROW, RISE, YEARS, invested, snacks } = await import("../src/welcome/grow");
const g = () => useGame.getState(), NOW = new Date(2026, 5, 10, 12).getTime();
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); g().reset(); });

describe("capes", () => {
  it("each costs more and never gives less", () => { for (let i = 1; i < 4; i++) { expect(PERKS[i].orders).toBeGreaterThanOrEqual(PERKS[i - 1].orders); expect(PERKS[i].accounts).toBeGreaterThan(PERKS[i - 1].accounts); expect(PERKS[i].chest).toBeGreaterThanOrEqual(PERKS[i - 1].chest); } expect(CAPES.map((c) => c.usd)).toEqual([...CAPES.map((c) => c.usd)].sort((a, b) => a - b)); });
  it("says what it does: the numbers on the cards are the numbers in the game", () => { const all = (n: number) => CAPES.slice(0, n).flatMap((c) => c.perks).join(" | "); expect(all(1)).toContain(`${PERKS[1].orders} live orders`); expect(all(1)).toContain(`${PERKS[1].accounts} practice accounts`); expect(all(2)).toContain(`${PERKS[2].accounts} practice accounts`); expect(all(3)).toContain(`${PERKS[3].accounts} practice accounts`); });
  it("members from before there were tiers keep Gold", () => expect(capeOf({ plusUntil: NOW + DAY })).toBe(2));
  it("comes off when it runs out", () => { g().grant("cs_1", "plus", 0, 1); expect(capeOf(g())).toBe(1); expect(capeOf(g(), NOW + MONTH + 1)).toBe(0); expect(isPlus(g(), NOW + MONTH + 1)).toBe(false); });
  it("the trial wears Gold, once", () => { expect(g().startTrial()).toBe(true); expect(capeOf(g())).toBe(2); vi.setSystemTime(NOW + 8 * DAY); expect(capeOf(g())).toBe(0); expect(g().startTrial()).toBe(false); });
  it("a second month is added, and an upgrade keeps the value of the days left", () => {
    g().grant("cs_1", "plus", 0, 1); g().grant("cs_2", "plus", 0, 1); expect(g().plusUntil).toBe(NOW + 2 * MONTH);
    const up = endOf(NOW, { cape: 1, until: NOW + MONTH }, 3, true); expect(up).toBeGreaterThan(NOW + MONTH + 9 * DAY); expect(up).toBeLessThan(NOW + MONTH + 10 * DAY); expect(endOf(NOW, { cape: 2, until: NOW + DAY }, 2, false)).toBe(NOW + MONTH);
  });
  it("one payment can't be used twice", () => { expect(g().grant("cs_9", "plus", 0, 2)).toBe(true); expect(g().grant("cs_9", "plus", 0, 3)).toBe(false); expect(capeOf(g())).toBe(2); });
  it("suits need the right cape", () => { const of = (n: number) => SUITS.filter((s) => s.plus === n).map((s) => s.id); expect(of(1).length && of(2).length && of(3).length).toBeTruthy(); g().grant("cs_1", "plus", 0, 1); expect(canWear(of(1)[0], [])).toBe(true); expect(canWear(of(2)[0], [])).toBe(false); expect(tierOf(1)!.name).toBe("Red Cape"); });
  it("orders follow the cape", () => { let t: ReturnType<typeof spendToken> = { day: "d", used: 0, extra: 0 }; for (let i = 0; i < 30; i++) t = spendToken(t!, "d", PERKS[1].orders); expect(tokensLeft(t!, "d", PERKS[1].orders)).toBe(0); expect(spendToken(t!, "d", PERKS[1].orders)).toBeNull(); });
  it("a Cosmic Cape covers everyone else on the device with Gold", () => { g().grant("cs_c", "plus", 0, 3); expect(capeOf(g())).toBe(3); g().reset(); expect(capeOf(g())).toBe(2); expect(capeOf(g(), NOW + MONTH + 1)).toBe(0); });
});
describe("under 13", () => {
  it("knows who that is, and leaves people from before alone", () => { expect(["u10", "10", "13", "18", "25"].map((age) => young({ age } as never))).toEqual([true, true, false, false, false]); expect(young({} as never)).toBe(false); });
  it("no ads and no trial, and hearts never run out", () => { vi.setSystemTime(NOW + 3 * MONTH); g().set({ kid: true }); expect(adsLeft(g())).toBe(0); expect(g().startTrial()).toBe(false); expect(isPlus(g())).toBe(true); g().loseHeart(); expect(g().hearts).toBe(5); });
});
describe("the thirty-year lesson", () => {
  it("adds up", () => { expect(Math.round(invested(YEARS))).toBe(1745); expect(snacks(0)).toBe(10); expect(Math.round(snacks(YEARS))).toBe(2); expect(GROW).toBeGreaterThan(RISE); });
});
