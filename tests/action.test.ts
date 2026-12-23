import { describe, expect, it } from "vitest";
import { rng } from "../src/tracks/kit";
import { FEELS, fromList, pattern } from "../src/lib/haptics";
import { N, SPEND, WHACK, averageCost, beatMark, bestSteady, brokenBy, bubbleScore, cushion, drop, hash, hashOf, hitScore, lineScore, makeGates, makePairs, makeSlice, makeSlope, makeStatement, makeTune, mine, mined, pairScore, popAt, recompute, slide, steady, stuck, tallest, towerScore, type Block, type Grid } from "../src/games/logic2";

const R = (n: number) => rng(`action:${n}`), many = Array.from({ length: 200 }, (_, i) => i);

describe("the action games", () => {
  it("every gate has one right answer, and the sum is correct", () => {
    for (const i of many) for (const tag of ["", "tax", "markets", "unit", "runway"]) for (const g of makeGates(R(i), 1 + (i % 20), tag, 10)) {
      expect(g.right, g.q).not.toBe(g.wrong); expect(`${g.right}${g.wrong}`).not.toMatch(/NaN|undefined|Infinity/);
      const of = g.q.match(/^(\d+)% of \$([\d,.]+)$/); if (of) expect(+g.right.replace(/[$,]/g, "")).toBeCloseTo((+of[1] * +of[2].replace(/,/g, "")) / 100, 6);
      const up = g.q.match(/^\$(\d+) (rises|falls) (\d+)%$/); if (up) expect(+g.right.slice(1)).toBeCloseTo(+up[1] * (1 + ((up[2] === "rises" ? 1 : -1) * +up[3]) / 100), 6);
      const run = g.q.match(/^\$([\d,]+)k cash, \$(\d+)k burn$/); if (run) expect(g.right).toBe(`${+run[1].replace(/,/g, "") / +run[2]} months`);
    }
  });
  it("never opens the same side three times running", () => { for (const i of many) { const g = makeGates(R(i), 5, "", 10); for (let k = 2; k < 10; k++) expect(g[k].top === g[k - 1].top && g[k].top === g[k - 2].top).toBe(false); } });
  it("good and bad cards never overlap", () => { for (const s of Object.values(WHACK)) expect(s.bad.filter((x) => s.good.includes(x))).toEqual([]); expect(SPEND.wants.filter((x) => SPEND.needs.includes(x))).toEqual([]); expect(hitScore(10, 0, 10)).toBe(1); expect(hitScore(5, 5, 10)).toBe(0); });
  it("deals complete pairs", () => { for (const i of many.slice(0, 40)) { const c = makePairs(R(i), 6, i % 2 ? "india.sip" : undefined, "crypto"); expect(c).toHaveLength(12); for (let k = 0; k < 6; k++) expect(c.filter((x) => x.k === k).map((x) => x.term).sort()).toEqual([false, true]); } expect(pairScore(6, 6)).toBe(1); expect(pairScore(30, 6)).toBe(0); });

  it("merging keeps every dollar and merges a tile once per move", () => {
    expect(slide([1, 1, 1, 1, ...Array(12).fill(0)], 0).grid.slice(0, 4)).toEqual([2, 2, 0, 0]); expect(slide([2, 1, 1, 0, ...Array(12).fill(0)], 1).grid.slice(0, 4)).toEqual([0, 0, 2, 2]);
    for (const i of many) { const r = R(i); let g: Grid = drop(drop(Array(N * N).fill(0), r), r); for (let k = 0; k < 60 && !stuck(g); k++) { const m = slide(g, r.int(0, 3)); expect(m.grid.reduce((a, b) => a + b, 0)).toBe(g.reduce((a, b) => a + b, 0)); if (m.moved) g = drop(m.grid, r); } }
  });
  it("the leverage tower follows the real sum: 5x is wiped out by a 20% fall", () => { expect(cushion(5, 1)).toBe(20); for (const f of [9, 11, 12, 14, 15, 17, 19, 22, 30]) { const k = tallest(f); expect(cushion(k, 1)).toBeGreaterThan(f); expect(cushion(k + 1, 1)).toBeLessThanOrEqual(f + 1e-9); expect(towerScore(k, 1, f)).toBe(1); expect(towerScore(k + 1, 1, f)).toBe(0.1); } expect(tallest(20)).toBe(4); });
  it("bubbles pop fairly, and greed isn't rewarded", () => { const r = R(1), p = Array.from({ length: 4000 }, () => popAt(r)); expect(p.filter((x) => x < 2).length / p.length).toBeGreaterThan(0.45); expect(p.every((x) => x > 1 && x <= 12)).toBe(true); expect(steady(p, 1.5)).toBeGreaterThan(steady(p, 6)); expect(bubbleScore([1.4, 1.4, 0, 1.4], [3, 2, 1.1, 4])).toBeGreaterThan(bubbleScore([0, 0, 0, 0], [3, 2, 1.1, 4])); expect(bestSteady([3, 3])).toBe(2.5); });
  it("buying the same amount never costs more than the average price", () => { for (const i of many) { const p = makeTune(R(i), 16); expect(p.every((x) => x >= 18 && x <= 88)).toBe(true); expect(averageCost(p, p.map(() => true))).toBeLessThanOrEqual(p.reduce((a, b) => a + b, 0) / p.length); } expect(averageCost([10, 20], [true, true])).toBeCloseTo(13.333, 2); expect([0.02, 0.15, 0.25, 0.5].map(beatMark)).toEqual([1, 0.7, 0.35, 0]); });

  it("one changed payment changes the whole hash", () => {
    const b: Block = { from: "Asha", to: "Ravi", amount: 50, prev: "0", nonce: 1 }, h = hashOf(b), k = hashOf({ ...b, amount: 51 }); expect(h).toHaveLength(12); expect([...h].filter((c, i) => c === k[i]).length).toBeLessThan(6);
    const seen = new Set(Array.from({ length: 20000 }, (_, i) => hash(`x${i}`))); expect(seen.size).toBe(20000);
    const zero = Array.from({ length: 20000 }, (_, i) => hash(`y${i}`)).filter((x) => x[0] === "0").length / 20000; expect(Math.abs(zero - 1 / 16)).toBeLessThan(0.01);
    expect(mined(hashOf(mine(b, 2)), 2)).toBe(true); expect(brokenBy(1, 4)).toEqual([false, true, true, true]);
  });
  it("a cooked statement has exactly one total that doesn't add up", () => { for (const i of many) { const s = makeStatement(R(i), 1 + (i % 20)); expect(s.lines.flatMap((l, k) => (l.total && recompute(s, k) !== l.v ? [k] : []))).toEqual([s.a]); expect(recompute(s, s.a)).toBe(s.truth); expect(s.how.endsWith(`= ${s.truth}`)).toBe(true); } });
  it("the hidden line really is touched and never crossed", () => { for (const i of many) { const s = makeSlope(R(i), 1 + (i % 20)), off = s.pts.map((p, k) => (p - (s.a + s.b * k)) * s.side); expect(off.filter((d) => Math.abs(d) < 0.01).length).toBeGreaterThanOrEqual(2); expect(Math.min(...off)).toBeGreaterThan(-3.01); expect(lineScore(s, s.a, s.a + s.b * 33)).toBe(1); expect(lineScore(s, s.a + 20, s.a + s.b * 33 + 20)).toBe(0); } });
  it("slices are real percentages", () => { for (const i of many) for (const tag of ["value", "dilute", "terms", ""]) { const s = makeSlice(R(i), 1 + (i % 20), tag); expect(s.a).toBeGreaterThan(1); expect(s.a).toBeLessThanOrEqual(100); } });
});

describe("haptics", () => {
  it("every feel is a pattern a phone accepts", () => { for (const [name, f] of Object.entries(FEELS)) for (const p of [0.2, 0.6, 1]) { const x = pattern(f, p); expect(x.length % 2, name).toBe(1); expect(x.length).toBeLessThanOrEqual(99); expect(x.every((n) => Number.isInteger(n) && n >= 0), name).toBe(true); expect(x.reduce((a, b) => a + b, 0)).toBeLessThan(2600); } });
  it("a weaker setting moves the motor for less time", () => { const run = (p: number) => pattern(FEELS.level, p).filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0); expect(run(0.2)).toBeLessThan(run(1)); });
  it("a tap is short, and a hold swells", () => { expect(pattern(FEELS.tap, 1)).toHaveLength(1); expect(pattern(FEELS.tap, 1)[0]).toBeLessThan(25); const up = pattern(FEELS.rise, 1).filter((_, i) => i % 2 === 0 && _ > 0); expect(up.at(-1)!).toBeGreaterThan(up[0] * 2); });
  it("lists of times land where they should", () => { expect(pattern(fromList([20, 40, 20]), 1).length).toBe(3); expect(fromList([20, 40, 20]).map((x) => x.at)).toEqual([0, 60]); });
});
