import { describe, expect, it } from "vitest";
import { blend, lightAt, orbAt, worldOf, type Life } from "../src/anime/world";
const at = (h: number, m = 5, d = 10) => new Date(2026, m, d, Math.floor(h), (h % 1) * 60), life = (o: Partial<Life> = {}): Life => ({ now: at(11), streak: 3, played: true, xpToday: 10, goal: 30, hearts: 5, level: 6, ...o });
describe("the city", () => {
  it("answers to how you play", () => {
    expect(worldOf(life({ hearts: 0 })).weather).toBe("storm"); expect(worldOf(life({ streak: 0 })).weather).toBe("rain"); expect(worldOf(life({ streak: 0, played: false })).weather).toBe("clear");
    expect(worldOf(life({ xpToday: 30 }))).toMatchObject({ rainbow: true, fireworks: false }); expect(worldOf(life({ xpToday: 30, now: at(21) }))).toMatchObject({ rainbow: false, fireworks: true });
    expect(worldOf(life({ streak: 9, now: at(22) })).aurora).toBe(true); expect(worldOf(life({ now: at(12, 11, 23) })).weather).toBe("snow"); expect(worldOf(life({ level: 20 })).crowd).toBeGreaterThan(worldOf(life({ level: 1 })).crowd);
    for (const l of [life(), life({ hearts: 0 }), life({ streak: 0 }), life({ xpToday: 40 }), life({ streak: 8, xpToday: 0 })]) expect(worldOf(l).why.length).toBeGreaterThan(10);
  });
  it("light changes smoothly all day and night", () => { const L = (c: string) => [1, 3, 5].reduce((n, i) => n + parseInt(c.slice(i, i + 2), 16), 0); for (const w of ["clear", "rain", "storm", "snow"] as const) { let was = lightAt(0, w); for (let h = 0.1; h <= 24; h += 0.1) { const l = lightAt(h, w); expect(l.top).toMatch(/^#[0-9a-f]{6}$/i); expect(Math.abs(L(l.top) - L(was.top)), `${h}`).toBeLessThan(60); expect(l.dark).toBeGreaterThanOrEqual(0); expect(l.dark).toBeLessThanOrEqual(1); was = l; } expect(lightAt(24, w)).toEqual(lightAt(0, w)); } expect(blend("#000000", "#ffffff", 0.5)).toBe("#808080"); });
  it("the sun is highest near noon and the moon takes over", () => { expect(orbAt(12.2).y).toBeGreaterThan(0.99); expect(orbAt(12).moon).toBe(false); expect(orbAt(23).moon).toBe(true); expect(orbAt(2).moon).toBe(true); expect(orbAt(6).x).toBeLessThan(-0.9); });
});
