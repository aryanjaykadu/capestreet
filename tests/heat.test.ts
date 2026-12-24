import { beforeEach, describe, expect, it } from "vitest";
import { GAMES } from "../src/games";
import { HOW } from "../src/games/ids";
import { PAIRS } from "../src/games/data";
import { hit, isFire, lightUp, coolDown, multOf, settle, slip, extra, useHeat } from "../src/games/heat";
import { BOOSTS, LEVELS, giftFor, rivalOf, targetOf, twistOf } from "../src/games/ladder";
import { openTo, scoreGame, usePlay } from "../src/games/store";
import { useGame, fresh } from "../src/store";
import { makePulls } from "../src/games/Tug";
import { EASY } from "../src/tracks/easy";
import { rng } from "../src/tracks/kit";

const g = globalThis as unknown as Record<string, unknown>; g.innerWidth ??= 390; g.innerHeight ??= 844; g.matchMedia = () => ({ matches: true }); g.document ??= { querySelector: () => null, body: { append() {} }, head: { append() {} }, documentElement: { append() {} }, createElement: () => ({ style: {}, setAttribute() {}, append() {}, appendChild() {}, click() {}, remove() {} }) };
const now = () => useHeat.getState();
describe("points and combos", () => {
  beforeEach(() => coolDown());
  it("do nothing while switched off, as inside lessons", () => { hit(1); extra(50); slip(); expect(now().pts).toBe(0); expect(now().combo).toBe(0); });
  it("pay more the longer a run lasts, up to five times", () => { lightUp({}); const got: number[] = []; for (let i = 0; i < 16; i++) { const a = now().pts; hit(1); got.push(now().pts - a); } expect(got.slice(0, 7)).toEqual([100, 100, 100, 200, 200, 200, 300]); expect(got.at(-1)).toBe(500); expect(isFire(now())).toBe(true); });
  it("heat up faster in games with few rounds", () => { lightUp({ slow: true }); hit(1); hit(1); hit(1); expect(now().pts).toBe(300 + 600 + 900); expect(isFire(now())).toBe(true); });
  it("start over after a slip, unless a shield takes it", () => { lightUp({ shield: 1 }); for (let i = 0; i < 4; i++) hit(1); slip(); expect(now().combo).toBe(4); slip(); expect(now().combo).toBe(0); expect(multOf(now())).toBe(1); expect(now().slips).toBe(1); });
  it("notice when the rival is passed, once", () => { lightUp({ target: 250 }); hit(1); hit(1); expect(now().passed).toBe(false); hit(1); expect(now().passed).toBe(true); });
  it("add a finishing bonus for how well it went", () => { lightUp({ times: 2 }); expect(settle(0.75).pts).toBe(1500); });
});
describe("the level ladder", () => {
  it("has a fair rival on all twenty levels of every game", () => { for (const x of GAMES) { let last = 0; for (let l = 1; l <= LEVELS; l++) { const t = targetOf(x.id, l); expect(t, `${x.id} ${l}`).toBeGreaterThan(400); expect(t % 10).toBe(0); if (!twistOf(x.id, l)) { expect(t, `${x.id} ${l}`).toBeGreaterThan(last); last = t; } } } });
  it("puts a boss on every fifth level and nowhere else", () => { for (let l = 1; l <= LEVELS; l++) { expect(rivalOf(l) === "grizz").toBe(l % 5 === 0); expect(twistOf("flight", l) === "boss").toBe(l % 5 === 0); } expect(giftFor(20)).toBeGreaterThan(giftFor(15)); expect(BOOSTS.every((b) => b.price > 0)).toBe(true); });
  it("opens the next level only after a pass, and pays for it once", () => {
    usePlay.setState({ wins: {}, plays: {}, foes: {}, top: {}, best: {}, paid: {}, daily: {} }); useGame.setState(fresh());
    expect(openTo(usePlay.getState(), "flight")).toBe(1); scoreGame("flight", 0.3, false, undefined, { level: 1, pts: 300, beat: false }); expect(openTo(usePlay.getState(), "flight")).toBe(1);
    const a = scoreGame("flight", 0.8, false, undefined, { level: 1, pts: 1500, beat: true }); expect(a.opened).toBe(2); expect(a.gift).toBe(giftFor(1)); expect(a.foe).toBe(true); expect(openTo(usePlay.getState(), "flight")).toBe(2);
    const b = scoreGame("flight", 0.95, false, undefined, { level: 1, pts: 1700, beat: true }); expect(b.gift).toBe(0); expect(b.foe).toBe(false); expect(b.top).toBe(true); expect(usePlay.getState().wins.flight).toEqual([3]);
  });
  it("doesn't send earlier players back to the start", () => { expect(openTo({ wins: {}, plays: { flight: 7 } }, "flight")).toBe(9); expect(openTo({ wins: {}, plays: { flight: 1 } }, "flight")).toBe(4); expect(openTo({ wins: { flight: Array(20).fill(3) }, plays: {} }, "flight")).toBe(LEVELS); });
});
describe("how to play", () => {
  it("is explained in plain words for every game", () => { for (const x of GAMES) { expect(HOW[x.id].length, x.id).toBeGreaterThan(25); expect(HOW[x.id].length, x.id).toBeLessThan(105); } });
  it("never shows two things moving the wrong way together", () => { const sign = (n: string) => PAIRS.find((p) => p[0] === n)!; expect(sign("Rates")[3]).toBeLessThan(0); expect(sign("Bank A")[2]).toBeGreaterThan(0); for (const [a, , lo, hi] of PAIRS) expect([-0.9, -0.7, -0.5, -0.3, 0, 0.2, 0.4, 0.6, 0.8, 0.95].some((x) => x >= lo && x <= hi), a).toBe(true); });
});
describe("tug of war", () => { it("asks the lesson's own questions first, each with one right answer", () => { const q = makePulls(rng("tug"), "stocks.orders"); expect(EASY["stocks.orders"].ask.map((a) => a.q).sort()).toEqual(q.slice(0, 2).map((x) => x.q).sort()); expect(q.every((x) => x.opts.length === 2 && x.a >= 0)).toBe(true); expect(makePulls(rng("t")).length).toBe(Object.keys(EASY).length * 2); }); });
