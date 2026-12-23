import { beforeEach, describe, expect, it } from "vitest";
import { calibration, dueNow, growth, forecast, gradeOf, recall, remember, verdict, whenIs, type Gut, type Mems } from "../src/mind/engine";
import { dealReview, dueCount, findLesson, freshOn, keyOf, queue, quickDeck } from "../src/mind/review";
import { decide, plainly, premise } from "../src/mind/judge";
import { an } from "../src/mind/Teach";
import { canShare, headline } from "../src/mind/card";
import { IDEAS, SKILL_NAMES, ideasIn } from "../src/tracks";
import { grade } from "../src/components/Exercises";
import { useGame } from "../src/store";

const DAY = 86_400_000, T = Date.UTC(2026, 11, 22, 12);
const rep = (s: 0 | 1 | 2, right: number, wrong: number): Gut[] => [...Array(right).fill({ s, ok: 1, at: T }), ...Array(wrong).fill({ s, ok: 0, at: T })];

describe("memory", () => {
  it("lasts longer after each good review and shorter after a slip", () => {
    const a = remember(undefined, 3, T), b = remember(a, 3, a.due), c = remember(b, 3, b.due), slip = remember(c, 1, c.due);
    expect(a.due).toBeGreaterThan(T);
    expect(b.s).toBeGreaterThan(a.s); expect(c.s).toBeGreaterThan(b.s);
    expect(slip.s).toBeLessThan(c.s); expect(slip.lapses).toBe(1);
  });
  it("fades with time and is near 90% on the day it falls due", () => {
    const m = remember(undefined, 3, T);
    expect(recall(m, T)).toBe(1);
    expect(recall(m, m.due)).toBeGreaterThan(0.85); expect(recall(m, m.due)).toBeLessThan(0.95);
    expect(recall(m, T + 90 * DAY)).toBeLessThan(recall(m, T + 30 * DAY));
  });
  it("never treats a lucky guess as knowing", () => {
    expect(gradeOf([{ right: true, sure: 0 }])).toBe(2);
    expect(gradeOf([{ right: true, sure: 1 }])).toBe(3);
    expect(gradeOf([{ right: true, sure: 2 }, { right: true, sure: 2 }])).toBe(4);
    expect(gradeOf([{ right: false, sure: 2 }])).toBe(1);
    expect(gradeOf([{ right: true }])).toBe(3);
  });
  it("lists what is due, most forgotten first", () => {
    const old = remember(undefined, 1, T - 60 * DAY), ok = remember(undefined, 3, T - 6 * DAY), now = remember(undefined, 4, T);
    expect(dueNow({ ok, now, old }, T)).toEqual(["old", "ok"]);
  });
  it("forecasts that reviewing beats stopping", () => {
    const f = forecast({ a: remember(undefined, 3, T), b: remember(undefined, 2, T) }, T, 30);
    expect(f.left).toHaveLength(31); expect(f.kept[30]).toBeGreaterThan(f.left[30]);
    expect(f.kept.every((v) => v > 0 && v <= 1)).toBe(true);
    expect(forecast({}, T)).toEqual({ left: [], kept: [] });
  });
  it("names dates plainly", () => { expect([0, 1, 5, 21, 90].map((d) => whenIs(T + d * DAY, T))).toEqual(["today", "tomorrow", "in 5 days", "in 3 weeks", "in 3 months"]); });
});

describe("gut check", () => {
  it("waits for ten answers before scoring", () => { expect(calibration(rep(1, 9, 0)).score).toBeNull(); expect(verdict(calibration(rep(1, 9, 0))).line).toContain("1 more question "); });
  it("scores an honest judge above an overconfident one", () => {
    const honest = calibration([...rep(2, 19, 1), ...rep(1, 14, 6), ...rep(0, 7, 13)]), loud = calibration(rep(2, 20, 20));
    expect(honest.score!).toBeGreaterThan(90); expect(loud.score!).toBeLessThan(50); expect(loud.lean).toBeGreaterThan(0.3);
    expect(verdict(honest).title).toBe("Well calibrated"); expect(verdict(loud).title).toBe("You trust yourself too much");
  });
  it("notices good guessers", () => { expect(verdict(calibration(rep(0, 9, 3))).title).toBe("You know more than you think"); });
});

describe("reviews", () => {
  const mem: Mems = { "options.greeks": remember(undefined, 1, T - 30 * DAY), "money.inflation": remember(undefined, 3, T - 9 * DAY), "quant.ev": remember(undefined, 4, T) };
  const done = { "options.greeks:1": 1, "options.greeks:2": 1, "money.inflation:1": 1, "quant.ev:1": 1, "stocks.pe:1": 1 };
  it("queues due skills, then unmeasured ones, then the rest", () => { expect(queue({ done, mem }, T)).toEqual(["options.greeks", "money.inflation", "stocks.pe", "quant.ev"]); expect(dueCount({ mem }, T)).toBe(2); });
  it("puts confident mistakes first and never repeats a question", () => {
    const at = (l: string) => findLesson(l)!.ex.findIndex((e) => e.t !== "teach");
    const mistakes = [{ lesson: "money.inflation:1", i: at("money.inflation:1"), sure: 0 as const }, { lesson: "options.greeks:1", i: at("options.greeks:1"), sure: 2 as const }];
    const r = dealReview({ done, mem, mistakes }, T);
    expect(r).toHaveLength(8); expect(r[0].ref.sure).toBe(2);
    expect(new Set(r.map((c) => JSON.stringify(c.ex))).size).toBe(8);
    expect(r.every((c) => c.ex.t !== "teach")).toBe(true);
  });
  it("mixes skills so neighbours differ", () => { const r = dealReview({ done, mem, mistakes: [] }, T).map((c) => keyOf(c.ref.lesson)); expect(r.filter((k, i) => i && k === r[i - 1]).length).toBeLessThanOrEqual(1); });
  it("can stay on one skill", () => { expect(new Set(dealReview({ done, mem, mistakes: [] }, T, 5, "stocks.pe").map((c) => keyOf(c.ref.lesson)))).toEqual(new Set(["stocks.pe"])); });
  it("rebuilds a fresh question from its seed", () => { const a = freshOn("options.greeks", done, 77)!; expect(findLesson(a.ref.lesson, a.ref.seed)!.ex[a.ref.i]).toEqual(a.ex); });
  it("works for someone brand new", () => { expect(dealReview({ done: {}, mem: {}, mistakes: [] }, T).length).toBeGreaterThan(4); });
  it("deals widget questions with a real answer for every skill", () => {
    for (const key of Object.keys(SKILL_NAMES)) for (const q of quickDeck({ done: { [`${key}:1`]: 1 }, mem: {} }, T, 3)) {
      expect(q.key).toBe(key); expect(q.opts.length).toBeGreaterThan(1); expect(q.opts.length).toBeLessThan(5); expect(new Set(q.opts).size).toBe(q.opts.length);
      expect(q.opts[q.a], `${key}: ${q.q}`).toBeTruthy(); expect(q.why.length).toBeGreaterThan(3);
    }
  });
  it("marks swipe questions the same way the lesson does", () => {
    const ex = { t: "swipe" as const, card: "x", a: "l" as const, why: "y" };
    expect(grade(ex, "l")).toBe(true);
  });
});

describe("the judge", () => {
  const vega = IDEAS.find((i) => i.term === "Vega")!, near = ideasIn(vega.skillId).filter((i) => i.id !== vega.id), theta = near.find((i) => i.term === "Theta")!;
  it("settles empty and copied answers without the model", () => {
    expect(plainly(vega, "vega", false)).toBe("vague"); expect(plainly(vega, "it's vega", false)).toBe("vague");
    expect(plainly(vega, "price change per point of implied volatility", true)).toBe("copied");
    expect(plainly(vega, "how much it moves if vol goes up a point", true)).toBeNull();
    expect(plainly(IDEAS.find((i) => i.term === "Basis point")!, "0.01%", false)).toBeNull();
  });
  it("names the idea they really described", () => {
    const j = decide(vega, [0.1, 0.2, 0.7], near.map((idea) => ({ idea, p: idea === theta ? [0.93, 0, 0.07] : [0.05, 0.1, 0.85] })));
    expect(j.call).toBe("mixed"); expect(j.twin).toBe(theta);
  });
  it("accepts, asks for more, or corrects", () => {
    const far = near.map((idea) => ({ idea, p: [0.05, 0.1, 0.85] }));
    expect(decide(vega, [0.9, 0.05, 0.05], far).call).toBe("right"); expect(decide(vega, [0.1, 0.8, 0.1], far).call).toBe("vague");
    // Leaning towards the learner: a fair chance of being right is enough, even when a neighbour fits too.
    expect(decide(vega, [0.31, 0.1, 0.59], far).call).toBe("right"); expect(decide(vega, [0.35, 0, 0.65], near.map((idea) => ({ idea, p: [0.9, 0, 0.1] }))).call).toBe("right"); expect(decide(vega, [0.29, 0.1, 0.61], far).call).toBe("mixed");
    const m = decide(vega, [0.1, 0.1, 0.8], far); expect(m.call).toBe("mixed"); expect(m.twin).toBeUndefined();
  });
  it("writes each premise the way training did", () => { expect(premise(vega, ["one", "two"])).toBe("Vega: Price change per point of implied volatility. Or: one. Or: two."); });
});

describe("the saved game", () => {
  beforeEach(() => useGame.getState().reset());
  it("files a sitting into memory and the gut log", () => {
    useGame.getState().study([{ key: "stocks.pe", right: true, sure: 2 }, { key: "stocks.pe", right: true, sure: 2 }, { key: "quant.ev", right: false, sure: 2 }, { key: "", right: true }]);
    const g = useGame.getState();
    expect(Object.keys(g.mem).sort()).toEqual(["quant.ev", "stocks.pe"]); expect(g.mem["stocks.pe"].s).toBeGreaterThan(g.mem["quant.ev"].s);
    expect(g.gut).toHaveLength(3); expect(g.gut.filter((x) => !x.ok)).toHaveLength(1);
  });
  it("remembers what Pip was taught", () => { useGame.getState().teach("options.greeks/3", 3); expect(useGame.getState().taught["options.greeks/3"].due).toBeGreaterThan(Date.now()); });
  it("keeps two fresh versions of one question apart", () => {
    const g = useGame.getState(); g.miss({ lesson: "stocks.pe:1", i: 2, seed: 5 }); g.miss({ lesson: "stocks.pe:1", i: 2, seed: 6 }); g.miss({ lesson: "stocks.pe:1", i: 2, seed: 6, sure: 2 });
    expect(useGame.getState().mistakes).toHaveLength(2);
    useGame.getState().fixed({ lesson: "stocks.pe:1", i: 2, seed: 5 }); expect(useGame.getState().mistakes.map((m) => m.seed)).toEqual([6]);
  });
});

describe("the share card", () => {
  const log = (n: number, right: number) => calibration([...Array.from({ length: n }, (_, i) => ({ s: 2 as const, ok: (i < right ? 1 : 0) as 0 | 1, at: i })), ...Array.from({ length: 20 }, (_, i) => ({ s: 1 as const, ok: 1 as const, at: i }))]);
  it("waits until being certain has been tested", () => { expect(canShare(log(4, 4))).toBe(false); expect(canShare(log(5, 4))).toBe(true); });
  it("says what happened, flattering or not", () => { expect(headline(log(13, 10)).join(" ")).toBe("When I say I'm certain, I'm right 77% of the time."); expect(headline(log(5, 0))[1]).toBe("I'm right 0% of the time."); });
});

describe("saying a term out loud", () => {
  it("keeps names and abbreviations as they are written", () => { expect(["VaR", "Historical VaR", "Half Kelly", "Sharpe ratio", "Treasury bill", "Leveraged ETF", "Forward P/E", "P-value", "Limit order", "GDP"].map(an)).toEqual(["VaR", "historical VaR", "half Kelly", "Sharpe ratio", "Treasury bill", "leveraged ETF", "forward P/E", "P-value", "limit order", "GDP"]); });
});

describe("getting better at judging yourself", () => {
  // A learner who is right this often after each button, answering at random.
  const learner = (seed: number, n: number, right: [number, number, number]) => { let s = seed * 7919 + 1; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 20; i++) r(); return Array.from({ length: n }, (_, at): Gut => { const k = Math.floor(r() * 3) as 0 | 1 | 2; return { s: k, ok: r() < right[k] ? 1 : 0, at }; }); };
  const share = (want: string, before: [number, number, number], after: [number, number, number]) => Array.from({ length: 200 }, (_, i) => growth([...learner(i + 1, 50, before), ...learner(i + 900, 50, after)]) as { change?: string }).filter((g) => g.change === want).length / 200;
  it("waits for a hundred answers", () => { expect(growth(learner(1, 99, [0.35, 0.7, 0.95]))).toEqual({ left: 1 }); expect(growth(learner(1, 100, [0.35, 0.7, 0.95])).left).toBe(0); });
  it("rarely claims a change when nothing changed", () => { expect(share("same", [0.5, 0.6, 0.75], [0.5, 0.6, 0.75])).toBeGreaterThan(0.85); });
  it("notices someone who really improved, and never tells them they got worse", () => { const from: [number, number, number] = [0.7, 0.4, 0.5], to: [number, number, number] = [0.35, 0.7, 0.95]; expect(share("closer", from, to)).toBeGreaterThan(0.8); expect(share("further", from, to)).toBe(0); });
});
describe("the gut check", () => {
  it("lets go of old habits", () => { const cal = calibration([...rep(2, 0, 200), ...rep(2, 150, 0)]); expect(cal.n).toBe(150); expect(cal.rows[2].got).toBe(1); });
});
