import { describe, expect, it } from "vitest";
import { gameToday, nowOf, planOf, type DayFacts } from "../src/day/plan";
import { TRACKS } from "../src/tracks";
import { GAMES } from "../src/games";

const base: DayFacts = { lessons: 0, reviews: 0, cards: 0, games: 0, due: 0, next: "stocks.pe:4", nextName: "P/E and multiples 4", gameName: (id) => id };
describe("today's plan", () => {
  it("always has three steps, and points at the first one that isn't done", () => { const p = planOf(base); expect(p.map((s) => s.id)).toEqual(["learn", "play", "keep"]); expect(nowOf(p)?.id).toBe("learn"); expect(nowOf(planOf({ ...base, lessons: 1 }))?.id).toBe("play"); expect(nowOf(planOf({ ...base, lessons: 1, games: 2 }))?.id).toBe("keep"); expect(nowOf(planOf({ ...base, lessons: 1, games: 1, cards: 5 }))).toBeNull(); });
  it("puts fading skills before quick cards, and accepts either", () => { expect(planOf({ ...base, due: 3 })[2].title).toBe("Review 3 skills"); expect(planOf({ ...base, due: 1 })[2].title).toBe("Review one skill"); expect(planOf({ ...base, due: 3, reviews: 1 })[2].done).toBe(true); expect(planOf({ ...base, due: 3, cards: 5 })[2].done).toBe(true); expect(planOf({ ...base, cards: 2 })[2].line).toBe("2 of 5 so far"); });
  it("picks a real game about the same idea as the lesson", () => { const ids = new Set(GAMES.map((g) => g.id)); for (const t of TRACKS) for (const s of t.skills) for (const l of [1, 2, 20]) expect(ids.has(gameToday(`${s.id}:${l}`)), `${s.id}:${l}`).toBe(true); expect(ids.has(gameToday("nothing"))).toBe(true); });
});
