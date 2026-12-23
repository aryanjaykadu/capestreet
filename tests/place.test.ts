import { beforeEach, describe, expect, it } from "vitest";
import { nextProbe, placement, probeQuestion, type Shot } from "../src/mind/place";
import { TRACKS } from "../src/tracks";
import { useGame } from "../src/store";

const track = TRACKS.find((t) => t.id === "stocks")!, ids = track.skills.map((s) => s.id);
/** Plays the whole check as someone who knows skills up to `medium`, and the hard side up to `hard`. */
const sit = (medium: number, hard: number, sure: 0 | 1 | 2 = 2) => { const shots: Shot[] = []; for (let p = nextProbe(ids, shots); p; p = nextProbe(ids, shots)) { const i = ids.indexOf(p.skill); shots.push({ ...p, right: i < (p.hard ? hard : medium), sure }); expect(shots.length).toBeLessThan(25); } return shots; };

describe("finding a level", () => {
  it("stops a beginner after three questions", () => { const s = sit(0, 0); expect(s).toHaveLength(3); expect(placement(track, s)).toMatchObject({ total: 0, start: { id: ids[0], level: 1 } }); });
  it("asks an expert twenty and still leaves half of every skill", () => { const s = sit(10, 10); expect(s).toHaveLength(20); expect(placement(track, s)).toMatchObject({ total: 100, start: { level: 11 } }); });
  it("starts someone in between where their knowledge stops", () => { const p = placement(track, sit(4, 2)); expect(p.total).toBe(2 * 10 + 2 * 5); expect(p.start).toMatchObject({ id: ids[4], level: 1 }); });
  it("never counts a guess", () => { expect(placement(track, sit(10, 10, 0)).total).toBe(0); });
  it("finds a four-option question for every skill in every track", () => { for (const t of TRACKS) for (const s of t.skills) for (const hard of [false, true]) for (const seed of [1, 77, 4242]) { const q = probeQuestion({ skill: s.id, hard }, seed); expect(q.opts).toHaveLength(4); expect(q.a).toBeGreaterThanOrEqual(0); } });
});
describe("what it saves", () => {
  beforeEach(() => useGame.getState().reset());
  it("skips the levels, starts their memory and pays nothing", () => {
    const g = useGame.getState(), s = sit(2, 1), p = placement(track, s), was = { xp: g.xp, cheddar: g.cheddar }; g.place(p.rows, s); const now = useGame.getState();
    expect(Object.keys(now.done)).toHaveLength(15); expect(now.done[`${ids[0]}:10`]).toBe(0.8); expect(now.done[`${ids[1]}:6`]).toBeUndefined();
    expect(Object.keys(now.mem)).toEqual([ids[0], ids[1]]); expect(now.gut).toHaveLength(s.length); expect({ xp: now.xp, cheddar: now.cheddar }).toEqual(was);
  });
  it("never lowers a level someone already finished", () => { useGame.setState({ done: { [`${ids[0]}:2`]: 1 } }); useGame.getState().place([{ id: ids[0], skip: 5 }], []); expect(useGame.getState().done[`${ids[0]}:2`]).toBe(1); });
});
