import { describe, expect, it } from "vitest";
import { CURVES, LESSONS, STOPS, UNITS } from "../src/data/course";

const all = LESSONS.flatMap((l) => l.ex.map((e, i) => ({ e, at: `${l.id}#${i}` })));

describe("course content", () => {
  it("has unique ids", () => {
    const ids = STOPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(UNITS).toHaveLength(7);
  });

  it("has a reachable answer for every exercise", () => {
    for (const { e, at } of all) {
      if (e.t === "pick") {
        expect(e.opts[e.a], at).toBeTruthy();
        expect(new Set(e.opts).size, at).toBe(e.opts.length);
      }
      if (e.t === "build") {
        const bag = [...e.tiles];
        for (const part of e.a) {
          const i = bag.indexOf(part);
          expect(i, `${at} is missing the tile ${part}`).toBeGreaterThan(-1);
          bag.splice(i, 1);
        }
        expect(e.tiles.slice(0, e.a.length), `${at} starts solved`).not.toEqual(e.a);
      }
      if (e.t === "match") {
        expect(new Set(e.pairs.map((p) => p[0])).size, at).toBe(e.pairs.length);
        expect(new Set(e.pairs.map((p) => p[1])).size, at).toBe(e.pairs.length);
      }
      if (e.t === "slide") {
        const steps = (e.a - e.min) / e.step;
        expect(Math.abs(steps - Math.round(steps)), `${at} answer is between slider steps`).toBeLessThan(1e-6);
        expect(e.a <= e.max && e.a >= e.min, at).toBe(true);
        expect(Math.abs(e.start - e.a), `${at} starts solved`).toBeGreaterThan(e.tol);
      }
      if (e.t === "tap") {
        for (const [o, h, l, c] of e.candles) {
          expect(h, at).toBeGreaterThanOrEqual(Math.max(o, c));
          expect(l, at).toBeLessThanOrEqual(Math.min(o, c));
        }
      }
    }
  });

  it("slider answers match the maths they claim", () => {
    const near = (a: number, b: number, d: number) => expect(Math.abs(a - b)).toBeLessThan(d);
    near(CURVES.inflation.f(14), 50, 1.5);
    near(CURVES.compound.f(14.5), 4000, 60);
    near(CURVES.diversify.f(14), 22, 0.3);
    near(CURVES.drawdown.f(50), 100, 1e-9);
    near(CURVES.leverage.f(5), 0, 1e-9);
    near(CURVES.present.f(7.2), 50, 0.3);
    near(CURVES.bond.f(5), 100, 1e-6);
    near(CURVES.call.f(55), 0, 1e-9);
    near(CURVES.put.f(45), 0, 1e-9);
    near(CURVES.bell.f(2), 95.4, 0.1);
    const best = Array.from({ length: 61 }, (_, i) => i).sort((a, b) => CURVES.kelly.f(b) - CURVES.kelly.f(a))[0];
    expect(best).toBe(20);
    expect(CURVES.kelly.f(38)).toBeGreaterThan(0);
    expect(CURVES.kelly.f(40)).toBeLessThan(0);
  });

  it("tap answers match the chart", () => {
    const taps = all.flatMap(({ e }) => (e.t === "tap" ? [e] : []));
    const by = (words: string) => taps.find((t) => t.q.includes(words))!;
    const arg = (xs: number[]) => xs.indexOf(Math.max(...xs));
    expect(arg(by("biggest down").candles.map(([o, , , c]) => o - c))).toBe(by("biggest down").a);
    expect(arg(by("highest high").candles.map(([, h]) => h))).toBe(by("highest high").a);
    expect(arg(by("long lower wick").candles.map(([o, , l, c]) => Math.min(o, c) - l))).toBe(by("long lower wick").a);
    const stop = by("You set a stop");
    expect(stop.candles.findIndex(([, , l]) => l <= stop.level!)).toBe(stop.a);
  });
});
