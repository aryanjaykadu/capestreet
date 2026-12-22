import { beforeEach, describe, expect, it, vi } from "vitest";
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) });
const { HEART_MS, MAX_HEARTS, aiPrice, dayKey, heartsNow, isPlus, nextStop, streakNow, useGame } = await import("../src/store");
const { newBook, newMarket, step, trade, worth } = await import("../src/lib/market");
const { levelOf, questsFor } = await import("../src/data/items");
const g = () => useGame.getState();
const win = { id: "u1l1", mode: "lesson" as const, right: 5, total: 5, bestCombo: 5 };

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 22, 12)); g().reset(); });

describe("hearts", () => {
  it("drain, refill by the clock and stop at the cap", () => {
    for (let i = 0; i < 7; i++) g().loseHeart();
    expect(heartsNow(g()).hearts).toBe(0);
    vi.advanceTimersByTime(HEART_MS * 1.5);
    expect(heartsNow(g())).toEqual({ hearts: 1, nextIn: HEART_MS / 2 });
    vi.advanceTimersByTime(HEART_MS * 20);
    expect(heartsNow(g()).hearts).toBe(MAX_HEARTS);
  });
  it("keep refill progress when another heart is lost", () => {
    g().loseHeart();
    vi.advanceTimersByTime(HEART_MS * 0.75);
    g().loseHeart();
    expect(heartsNow(g())).toEqual({ hearts: 3, nextIn: HEART_MS * 0.25 });
  });
  it("refill for cheddar only when needed and affordable", () => {
    expect(g().buy("hearts")).toBe(false);
    g().loseHeart();
    expect(g().buy("hearts")).toBe(false);
    g().set({ cheddar: 100 });
    expect(g().buy("hearts")).toBe(true);
    expect([g().cheddar, heartsNow(g()).hearts]).toEqual([40, 5]);
  });
  it("come back through practice, and never drain for members", () => {
    g().loseHeart();
    expect(g().finish({ ...win, mode: "practice" }).heart).toBe(true);
    expect(heartsNow(g()).hearts).toBe(5);
    expect(g().startTrial()).toBe(true);
    expect(g().startTrial()).toBe(false);
    g().loseHeart();
    expect(heartsNow(g()).hearts).toBe(5);
    vi.advanceTimersByTime(8 * 86_400_000);
    expect(isPlus(g())).toBe(false);
  });
});

describe("streaks", () => {
  const nextDay = (n = 1) => vi.setSystemTime(new Date(2026, 11, 22 + n, 12));
  it("count one per day", () => {
    g().finish(win); g().finish(win);
    expect(g().streak).toBe(1);
    nextDay(); g().finish(win);
    expect(g().streak).toBe(2);
  });
  it("survive a missed day by spending a stop-loss, then break without one", () => {
    g().finish(win);
    nextDay(2);
    expect(streakNow(g())).toBe(1);
    g().finish(win);
    expect([g().streak, g().stopLoss]).toEqual([2, 0]);
    nextDay(4);
    expect(streakNow(g())).toBe(0);
    g().finish(win);
    expect(g().streak).toBe(1);
  });
});

describe("progress and rewards", () => {
  it("unlocks in order and pays less for repeats", () => {
    expect(nextStop(g().done, g().chests)).toBe(0);
    const first = g().finish(win), again = g().finish(win);
    expect(nextStop(g().done, g().chests)).toBe(1);
    expect(again.xp).toBeLessThan(first.xp);
  });
  it("levels are consistent", () => {
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(39).level).toBe(1);
    expect(levelOf(40)).toMatchObject({ level: 2, into: 0 });
  });
  it("quests pay once, and only when done", () => {
    const q = questsFor(dayKey())[0];
    expect(g().claimQuest(q.id)).toBe(0);
    for (let i = 0; i < 6; i++) g().finish(win);
    expect(g().claimQuest(q.id)).toBe(q.pay);
    expect(g().claimQuest(q.id)).toBe(0);
  });
  it("always gives three different quests", () => {
    for (let d = 1; d < 60; d++) expect(new Set(questsFor(dayKey(Date.UTC(2026, 0, d))).map((q) => q.id)).size).toBe(3);
  });
  it("chests and purchases can't be claimed twice", () => {
    expect(g().openDailyChest()).toBeGreaterThan(0);
    expect(g().openDailyChest()).toBe(0);
    expect(g().grant("cs_1", "pack", 300)).toBe(true);
    expect(g().grant("cs_1", "pack", 300)).toBe(false);
  });
  it("one free AI session a day, then cheddar", () => {
    expect(aiPrice(g(), "larp")).toBe(0);
    expect(g().spendAi("larp")).toBe(true);
    expect(aiPrice(g(), "larp")).toBe(40);
    expect(g().spendAi("larp")).toBe(true);
    expect(g().cheddar).toBe(10);
    expect(g().spendAi("larp")).toBe(false);
  });
});

describe("paper trading", () => {
  it("books buys, sells and gains correctly", () => {
    let b = trade(newBook(), "buy", "CHDR", 10, 50)!;
    b = trade(b, "buy", "CHDR", 10, 70)!;
    expect(b.pos.CHDR).toEqual({ qty: 20, cost: 1200 });
    b = trade(b, "sell", "CHDR", 5, 80)!;
    expect(b.trades[0].gain).toBeCloseTo(100);
    expect(b.cash).toBeCloseTo(10_000 - 1200 + 400);
    expect(trade(b, "sell", "CHDR", 99, 80)).toBeNull();
    expect(trade(b, "buy", "CHDR", 9999, 80)).toBeNull();
    expect(trade(b, "sell", "CHDR", 15, 80)!.pos.CHDR).toBeUndefined();
  });
  it("prices stay positive", () => {
    let m = newMarket();
    for (let i = 0; i < 2000; i++) m = step(m);
    for (const p of Object.values(m.prices)) expect(Math.min(...p)).toBeGreaterThan(0);
    expect(worth(newBook(), m)).toBe(10_000);
  });
});
