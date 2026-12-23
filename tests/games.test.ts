import { describe, expect, it } from "vitest";
import { TRACKS, buildLevel } from "../src/tracks";
import { rng } from "../src/tracks/kit";
import { GAMES } from "../src/games";
import { ASK, gameFor, gamesFor, skillsFor } from "../src/games/ids";
import { MESSAGES } from "../src/games/messages";
import { SHAPES, avalanche, binom, bond, clearAll, corr, cloud, dcf, econScore, expect as mean, flagged, judgePlan, kelly, makeBook, makeDay, makeEra, makePile, makePour, matches, near, order, payoff, pour, quarter, route, runPlan, snowball, timed, type Econ, type PileMode } from "../src/games/logic";

const skills = TRACKS.flatMap((t) => t.skills.map((s) => s.id)), R = (n: number) => rng(`games:${n}`), many = Array.from({ length: 60 }, (_, i) => i);

import { CASES } from "../src/games/cases/data";

describe("the games", () => {
  it("every skill has a game and every game teaches a skill", () => {
    for (const s of skills) { expect(gamesFor(s).length, s).toBeGreaterThan(0); for (let lv = 1; lv <= 20; lv++) expect(GAMES.some((g) => g.id === gameFor(s, lv))).toBe(true); }
    for (const g of GAMES) { expect(skillsFor(g.id).length, g.id).toBeGreaterThan(0); expect(skillsFor(g.id).every((s) => skills.includes(s)), g.id).toBe(true); expect(ASK[g.id].length).toBeGreaterThan(5); expect(TRACKS.some((t) => t.id === g.track)).toBe(true); }
    expect(GAMES).toHaveLength(20); expect(new Set(GAMES.map((g) => g.id)).size).toBe(20);
  });
  it("a level ends with a game for its own skill", () => { const l = buildLevel("options.greeks", 3), last = l.ex.at(-1)!; expect(last.t === "play" && last.game).toBe("tightrope"); });

  it("orders take the best price first and stop at their limit", () => {
    const asks = [{ price: 10, size: 20 }, { price: 10.1, size: 30 }, { price: 10.2, size: 50 }];
    expect(route(asks, { side: "buy", qty: 40 })).toMatchObject({ taken: [20, 20, 0], left: 0 });
    expect(route(asks, { side: "buy", qty: 90, limit: 10.1 })).toMatchObject({ taken: [20, 30, 0], left: 40 });
    for (const i of many) { const b = makeBook(R(i), 1 + (i % 20)); expect(b.asks[0].price).toBeGreaterThan(b.bids[0].price); const mine = b.ticket.side === "buy" ? b.asks : b.bids, d = route(mine, b.ticket); if (b.ticket.limit === undefined) expect(d.left).toBe(0); expect(d.taken.reduce((a, n) => a + n, 0) + d.left).toBe(b.ticket.qty); }
  });
  it("a day's candle contains its whole tape", () => { for (const i of many) { const d = makeDay(R(i)); expect(d.h).toBe(Math.max(...d.tape)); expect(d.l).toBe(Math.min(...d.tape)); expect(d.o).toBe(d.tape[0]); expect(d.c).toBe(d.tape.at(-1)); } });
  it("a sound plan beats a reckless one, whichever way the trade goes", () => {
    const base = { entry: 100, account: 10000, atr: 2, short: false }, good = judgePlan({ ...base, stop: 96, target: 109, shares: 25 }), wild = judgePlan({ ...base, stop: 99.5, target: 100.4, shares: 150 });
    expect(good.score).toBeGreaterThan(0.85); expect(wild.score).toBeLessThan(0.5);
    const bar = (l: number, h: number) => ({ o: 100, h, l, c: 100 }); expect(runPlan({ ...base, stop: 96, target: 109, shares: 1 }, [bar(99, 101), bar(95, 101)])).toMatchObject({ at: 1, why: "stop", exit: 96 }); expect(runPlan({ ...base, stop: 96, target: 109, shares: 1 }, [bar(99, 110)]).why).toBe("target");
  });
  it("timing the market compares like with like", () => { const e = makeEra(R(3), 10), n = e.at.length - 1; expect(timed(e.at, Array(n).fill(true)).you).toBeCloseTo(timed(e.at, Array(n).fill(true)).hold, 9); expect(timed(e.at, Array(n).fill(false)).you).toBe(1); expect(e.at.every((x) => x > 0)).toBe(true); });

  it("every option shape can be built, and none is mistaken for another", () => {
    for (const s of SHAPES) { expect(matches(s.legs, s.legs)).toBe(true); expect(s.legs.length).toBeLessThanOrEqual(5); for (const o of SHAPES) if (o !== s) expect(matches(s.legs, o.legs), `${s.name} and ${o.name}`).toBe(false); }
    expect(payoff([{ kind: "buy call", k: 100 }], 120)).toBe(14); expect(payoff([{ kind: "buy put", k: 100 }], 80)).toBe(14);
  });
  it("bond, cash flow and probability sums agree with the textbook", () => {
    expect(bond(5, 10, 5)).toBeCloseTo(100, 6); expect(bond(5, 10, 6)).toBeCloseTo(92.64, 2); expect(100 - bond(4, 30, 5)).toBeGreaterThan(100 - bond(4, 5, 5));
    expect(dcf(5, 12, 9).total).toBeGreaterThan(dcf(5, 4, 9).total); expect(dcf(5, 4, 8).total).toBeGreaterThan(dcf(5, 4, 11).total);
    expect(binom(10, 0.3).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9); expect(mean(binom(10, 0.3), (k) => k)).toBeCloseTo(3, 9);
    expect(kelly(0.6, 1)).toBeCloseTo(0.2, 9); expect(kelly(0.4, 1)).toBe(0); expect(flagged(400, 0.1, 0.9, 0.1)).toMatchObject({ bad: 40, real: 36, fake: 36, share: 0.5 });
    expect(Math.abs(corr(cloud(R(5), 4000, 0.7)) - 0.7)).toBeLessThan(0.05);
  });
  it("money piles are finite and start where they say", () => { for (const m of ["grow", "monthly", "melt", "fee", "debt", "recover"] as PileMode[]) for (const i of many) { const p = makePile(R(i), 1 + (i % 20), m); expect(p.path.every((v) => Number.isFinite(v) && v >= 0), m).toBe(true); expect(Math.max(...p.path)).toBeLessThanOrEqual(p.max + 1e-6); if (m !== "recover" && m !== "monthly") expect(p.path[0]).toBe(p.from); } });
  it("money poured through layers is never lost", () => { for (const i of many) for (const m of ["tax", "claims"] as const) { const q = makePour(R(i), m), got = pour(q.layers, q.total); expect(got.reduce((a, b) => a + b, 0)).toBe(q.total); expect(got.every((v) => v % 5 === 0), "slider steps can reach it").toBe(true); } });
  it("paying the highest rate first never costs more", () => { for (const i of many) { const r = R(i), d = [1, 2, 3, 4].map((n) => ({ name: `${n}`, owed: r.int(4, 30) * 100, rate: r.of([8, 11, 14, 24, 36]) })); expect(clearAll(d, 1000, avalanche).interest).toBeLessThanOrEqual(clearAll(d, 1000, snowball).interest + 1e-6); } });

  it("the economy responds to rates and can be steered", () => {
    const quiet = { price: 0, demand: 0 }, run = (rate: (e: Econ) => number, from: Econ) => { let e = from; const s: number[] = []; for (let i = 0; i < 12; i++) { e = quarter(e, rate(e), quiet); s.push(econScore(e)); } return { e, score: s.reduce((a, b) => a + b, 0) / 12 }; };
    const hot: Econ = { inflation: 6, jobs: 4, gap: 1, rate: 3 }, tight = run(() => 10, hot), loose = run(() => 0, hot); expect(tight.e.inflation).toBeLessThan(loose.e.inflation); expect(tight.e.jobs).toBeGreaterThan(loose.e.jobs);
    const wise = run((e) => Math.max(0, 2.5 + e.inflation * 1 + (e.inflation - 2) * 0.5 + e.gap * 0.5 - 0.5), hot), idle = run(() => 3, hot); expect(wise.score).toBeGreaterThan(idle.score); expect(wise.score).toBeGreaterThan(0.6);
  });
  it("scores are fair at the edges", () => { expect(near(105, 100, 0.1, 0.5)).toBe(1); expect(near(160, 100, 0.1, 0.5)).toBe(0); expect(order([4, 3, 2, 1])).toBe(1); expect(order([1, 2, 3, 4])).toBe(0); });
  it("scams have warning signs and genuine messages have none", () => { for (const m of MESSAGES) { const flags = m.parts.filter((p) => typeof p !== "string" && p[1]).length; expect(m.scam ? flags >= 2 : flags === 0, m.from).toBe(true); } expect(MESSAGES.filter((m) => !m.scam).length).toBeGreaterThan(2); });
  it("every case can be solved and points at real skills", () => { for (const c of CASES) { expect(c.scenes.some((x) => x.t === "call"), c.id).toBe(true); expect(c.skills.every((k) => skills.includes(k)), c.id).toBe(true); for (const s of c.scenes) { if (s.t === "doc") { const n = s.lines.filter((l) => l.flag).length; expect(n > 0 && n < s.lines.length, c.id).toBe(true); } if (s.t === "chart") expect(s.points[s.a], c.id).toBeDefined(); if (s.t === "guess") expect(s.truth >= s.min && s.truth <= s.max && Math.abs(s.start - s.truth) > s.free, c.id).toBe(true); if (s.t === "call") expect(s.options.filter((o) => o.score === 1), c.id).toHaveLength(1); } } });
});
