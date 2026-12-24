import { describe, expect, it } from "vitest";
import { BITS, doubling, wander } from "../src/feed/bits";
import { EVERY, GAP, REWARDS, SITTING, TOPICS, cardsOf, cardsToday, deal, filed, forKids, isWhole, lessonFor, lineOf, rungOf, sayOf, sponsorAfter, tally, topicsFor, type Card, type Person } from "../src/feed/deck";
import { wheelGate } from "../src/feed/wheel";
import { CASES } from "../src/games/cases/data";
import { SKILLS, trackOf } from "../src/tracks";
import { EASY } from "../src/tracks/easy";
import { rng } from "../src/tracks/kit";

const NOW = Date.UTC(2026, 11, 24), DAY = 86_400_000, SEEDS = Array.from({ length: 60 }, (_, i) => `s${i}`);
const mem = (days: number, s = 3) => ({ s, d: 5, last: NOW - days * DAY, due: NOW - days * DAY + s * DAY, n: 2, lapses: 0 });
const none: Person = { done: {}, mem: {}, kid: false, now: NOW };
const some: Person = { ...none, done: { "stocks.basics:1": 1, "stocks.basics:2": 1, "stocks.pe:1": 0.8, "money.debt:1": 1 }, mem: { "money.inflation": mem(20), "stocks.basics": mem(0, 9), "money.debt": mem(0, 9) } };
const far: Person = { ...none, done: Object.fromEntries(TOPICS.flatMap((s) => [1, 2, 3, 4, 5, 6].map((l) => [`${s}:${l}`, 1]))), mem: Object.fromEntries(TOPICS.map((s, i) => [s, mem(i % 9)])) };
const people = { none, some, far, kid: { ...none, kid: true }, kidfar: { ...far, kid: true } };
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

describe("cards", () => {
  it("are whole for every topic there is", () => {
    for (const s of SKILLS.keys()) for (const seed of ["a", "b", "c"]) for (const c of cardsOf(s, rng(seed))) { expect(isWhole(c), c.id).toBe(true); expect(sayOf(c).length, c.id).toBeGreaterThan(3); expect(sayOf(c, 9, true), c.id).not.toMatch(/undefined/); expect(lineOf(c), c.id).toBeTruthy(); }
    for (const s of TOPICS) { const k = new Set(cardsOf(s, rng("k")).map((c) => c.k)); for (const x of ["story", "word", "truth"]) expect(k, s).toContain(x); expect(k.has("choice") || k.has("sum"), s).toBe(true); }
  });
  it("made by hand are whole, lead to real topics and keep the house style", () => {
    expect(new Set(BITS.map((b) => b.fact)).size).toBe(BITS.length);
    for (const b of BITS) for (const seed of SEEDS) { const x = { ...b.make(rng(seed)), id: b.fact, skill: b.skill, facts: [b.fact], needs: [] } as Card; expect(isWhole(x), `${b.fact} ${JSON.stringify(x)}`).toBe(true); for (const s of strings(x)) expect(s, b.fact).not.toMatch(/[—–]|\p{Extended_Pictographic}/u); }
  });
  it("have sums that come out right", () => {
    for (const b of BITS.filter((x) => x.fact.startsWith("sum/"))) for (const seed of SEEDS) { const c = b.make(rng(seed)); if (c.k !== "sum") throw new Error(b.fact); const n = Number(c.opts[c.a].replace(/[^\d.]/g, "")), q = (c.q.match(/\d[\d,]*/g) ?? []).map((x) => Number(x.replace(/,/g, "")));
      const want = { "sum/tenth": q[0] / 10, "sum/stand": (q[2] - q[0]) * q[1], "sum/slices": q[0] * q[1], "sum/basket": q[0] + q[1], "sum/months": q[0] * 12, "sum/card": (q[0] * q[1]) / 100, "sum/left": q[0] / q[1], "sum/split": q[1] / q[0] }[b.fact]; expect(n, c.q).toBeCloseTo(want!, 6); expect(c.opts.length).toBe(4); }
    expect([10, 6, 12, 24].map((x) => Math.ceil(doubling(x)))).toEqual([8, 12, 7, 4]);
    const n = (f: string) => { const c = BITS.find((b) => b.fact === `number/${f}`)!.make(rng("x")); return c.k === "number" ? c : null!; };
    expect(Math.abs(n("billion").truth - 1e9 / 86400 / 365.25)).toBeLessThan(1); expect(Math.abs(n("burger").truth - 5 * 1.05 ** 20)).toBeLessThan(1); expect(Math.abs(n("one-percent").truth - 100 * (1 - 0.99 ** 30))).toBeLessThan(1); expect(Math.abs(n("thirty").truth - 1000 * 1.1 ** 30)).toBeLessThan(100); expect(n("snack").truth).toBe(5 * 365);
  });
  it("tell the same collapses as the case files", () => { const ids = BITS.filter((b) => b.fact.startsWith("case/")).map((b) => { const c = b.make(rng("x")), f = CASES.find((x) => x.id === b.fact.slice(5))!; expect(c.k === "case" && c.year, b.fact).toBe(f.year); return f.id; }); expect(ids.sort()).toEqual(CASES.map((c) => c.id).sort()); });
  it("have a price with one clear way up and down", () => { for (const s of SEEDS) { const l = wander(rng(s)), at = l.indexOf(Math.max(...l)); expect(at).toBeGreaterThan(8); expect(at).toBeLessThan(46); expect(l.at(-1)!).toBeLessThan(l[at]); } });
  it("turn away anything broken", () => { for (const x of [null, 3, {}, { k: "story" }, { k: "nope", id: "a", skill: "money.debt", facts: [] }, { ...cardsOf("money.debt", rng("a"))[1], a: 7 }, { ...cardsOf("money.debt", rng("a"))[1], skill: "gone.away" }]) expect(isWhole(x)).toBe(false); });
});

describe("the deck", () => {
  for (const [name, p] of Object.entries(people)) it(`is full, whole and never repeats: ${name}`, () => {
    for (const seed of SEEDS) { const a = deal(p, seed), all = [...a, ...deal(p, seed, SITTING, a)]; expect(a).toHaveLength(SITTING); expect(all).toHaveLength(SITTING * 2); expect(all.every(isWhole)).toBe(true); const f = all.flatMap((c) => c.facts); expect(new Set(f).size, seed).toBe(f.length); all.slice(1).forEach((c, i) => expect(c.k, `${seed} ${i}`).not.toBe(all[i].k)); expect(new Set(a.map((c) => c.k)).size, `${name} ${seed}`).toBeGreaterThanOrEqual(8); }
  });
  it("is the same for a seed and different for another", () => { expect(deal(some, "x")).toEqual(deal(some, "x")); expect(deal(some, "x")).not.toEqual(deal(some, "y")); expect(deal(some, "x", 1)[0]).toEqual(deal(some, "x")[0]); });
  it("starts beginners on the plainest topics, story first", () => {
    for (const s of SEEDS) { const d = deal(none, s); expect(d[0].k).toBe("story"); for (const c of d) if (c.k === "story") expect(["money", "india", "stocks", "earn", "life"], c.id).toContain(trackOf(c.skill)!.id); }
    const f = topicsFor(none, rng("a")); expect(f.fading).toEqual([]); expect(f.fresh).toContain("money.inflation"); expect(f.fresh.every((s) => rungOf(s) <= 1.5)).toBe(true);
  });
  it("explains a topic, and any word it leans on, before asking about them", () => {
    for (const s of SEEDS) { const told = new Set<string>(), words = new Set<string>(); for (const c of deal(none, s, 40)) { if (c.k === "story") told.add(c.skill); else if (c.id.startsWith(`${c.skill}/`)) expect(told.has(c.skill), c.id).toBe(true); for (const w of c.needs) expect(words.has(w), `${c.id} uses ${w}`).toBe(true); if (c.k === "word") words.add(c.word); } }
  });
  it("mixes fading, started and new topics fairly", () => {
    const n = { new: 0, fading: 0, going: 0 }; for (const s of SEEDS) for (const c of deal(some, s)) n[c.tag!]++; const all = SEEDS.length * SITTING; for (const v of Object.values(n)) expect(v / all, JSON.stringify(n)).toBeGreaterThan(0.12);
    expect(topicsFor(some, rng("q")).fading).toEqual(["money.inflation"]);
  });
  it("leaves out what was seen lately when there's something else", () => { const was = deal(none, "one"), ids = new Set(was.map((c) => c.id)), again = deal({ ...none, seen: [...ids] }, "two"); expect(again.filter((c) => ids.has(c.id)).length).toBeLessThanOrEqual(3); });
  it("is safe for under-13s", () => { for (const p of [people.kid, people.kidfar]) for (const s of SEEDS) for (const c of deal(p, s, 40)) { expect(forKids(c.skill), c.id).toBe(true); expect(JSON.stringify(c), c.id).not.toMatch(/\b(bets?|betting|gambl|bitcoin|crypto|leverage|prison)\b/i); } expect(sponsorAfter(GAP, true)).toBe(false); });
  it("copes with odd saves", () => { for (const p of [{ ...none, done: { "gone.away:3": 1, u1l1: 1, "": 1 }, mem: { u3: mem(9), "gone.away": mem(9) } }, { ...none, seen: ["x", "money.inflation/story"] }]) expect(deal(p, "z")).toHaveLength(SITTING); expect(deal(none, "z", 0)).toEqual([]); expect(deal(none, "z", 400).length).toBeGreaterThan(300); });
});

describe("rewards and memory", () => {
  it("pay every fifth card, up to a daily cap, and start again tomorrow", () => { let t = { day: "", n: 0, paid: 0 }, paid = 0; for (let i = 1; i <= 100; i++) { const x = tally(t, "a"); t = x.next; if (x.pay) { paid++; expect(i % EVERY).toBe(0); } } expect(paid).toBe(REWARDS); expect(cardsToday(t, "a")).toBe(100); expect(cardsToday(t, "b")).toBe(0); expect(tally(t, "b").next).toEqual({ day: "b", n: 1, paid: 0 }); });
  it("only files real answers", () => { const [st, q] = cardsOf("money.debt", rng("a")); expect(filed(st, null, none)).toBeNull(); expect(filed(q, true, none)).toEqual({ key: "money.debt", right: true }); const b = BITS.find((x) => x.fact === "case/ltcm")!, c = { ...b.make(rng("a")), id: b.fact, skill: b.skill, facts: [b.fact], needs: [] } as Card; expect(filed(c, false, none)).toBeNull(); expect(filed(c, false, far)).toEqual({ key: "risk.leverage", right: false }); });
  it("allow a sponsor only every twelve cards", () => { expect(Array.from({ length: 40 }, (_, i) => i).filter((i) => sponsorAfter(i, false))).toEqual([12, 24, 36]); });
  it("lead to the next lesson that isn't done", () => { expect(lessonFor("money.debt", { "money.debt:1": 1 })).toBe("money.debt:2"); expect(lessonFor("gone.away", {})).toBeNull(); for (const b of BITS) expect(SKILLS.has(b.skill) && !!EASY[b.skill], b.fact).toBe(true); });
});

describe("the wheel", () => {
  const run = (e: [dy: number, at: number][]) => { const g = wheelGate(); return e.map(([d, t]) => g(d, t)).filter(Boolean); };
  it("moves one card for each notch", () => { expect(run([[100, 0], [100, 600], [-100, 1200]])).toEqual([1, 1, -1]); });
  it("moves one card for a trackpad push and ignores the glide", () => { expect(run(Array.from({ length: 60 }, (_, i) => [i < 6 ? 8 + i * 12 : 70 * 0.92 ** (i - 6), i * 16] as [number, number]))).toEqual([1]); });
  it("hears a second push during the glide", () => { const one = Array.from({ length: 30 }, (_, i) => [60 * 0.9 ** i, i * 16] as [number, number]); expect(run([...one, ...one.map(([d, t]) => [d, t + 480] as [number, number])])).toEqual([1, 1]); });
});

describe("what is kept", () => {
  it("counts, pays, saves and starts afresh", async () => {
    const { useFeed, finished, endSitting, keep, seedOf } = await import("../src/feed/store"), { useGame } = await import("../src/store"), { dealNow } = await import("../src/feed/now"), xp = useGame.getState().xp;
    const paid = Array.from({ length: 5 }, finished); expect(paid).toEqual([false, false, false, false, true]); expect(useGame.getState().xp).toBe(xp + 4); expect(useFeed.getState().n).toBe(5);
    const [a, b] = dealNow(), was = seedOf(useFeed.getState()); expect(dealNow(1)[0]).toEqual(a); expect([keep(a), keep(b), keep(a, true), keep(b)]).toEqual([true, true, true, false]); expect(useFeed.getState().saved.map((c) => c.id)).toEqual([a.id]); expect(isWhole(JSON.parse(JSON.stringify(a)))).toBe(true);
    endSitting([]); expect(seedOf(useFeed.getState())).toBe(was); endSitting([a.id]); expect(seedOf(useFeed.getState())).not.toBe(was); expect(useFeed.getState().seen).toEqual([a.id]);
  });
});

describe("on screen", () => {
  it("draws every kind of card, before and after an answer", async () => {
    const { createElement } = await import("react"), { renderToString } = await import("react-dom/server"), { Slide } = await import("../src/feed/Slide"), { sayOf: say } = await import("../src/feed/deck"), kinds = new Map<string, Card>();
    for (const s of SEEDS) for (const c of deal(some, s, 40)) kinds.set(c.k, c); expect(kinds.size).toBe(14);
    for (const c of kinds.values()) for (const mark of [undefined, { right: false, pick: 0 }, { right: true, pick: 1 }]) { const html = renderToString(createElement(Slide, { c, on: true, mark, done: () => {}, onLearn: () => {}, onNext: () => {} })); expect(html, c.k).toContain("Learn this properly"); expect(html, c.k).not.toMatch(/undefined|NaN|\[object/); if (mark && "why" in c) expect(html.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'"), c.k).toContain(c.why); expect(say(c)).toBeTruthy(); }
  });
  it("draws the whole feed and the way in", async () => {
    Object.assign(globalThis, { innerHeight: 800, innerWidth: 360 }); const { createElement } = await import("react"), { renderToString } = await import("react-dom/server"), { Feed } = await import("../src/feed/Feed"), { FeedCard } = await import("../src/feed/FeedCard");
    const html = renderToString(createElement(Feed, { onClose: () => {}, between: () => null })); expect(html.match(/<article/g)).toHaveLength(SITTING + 1); expect(html.match(/fd-foot/g)).toHaveLength(2); expect(renderToString(createElement(FeedCard, { onOpen: () => {} }))).toContain("Scroll to learn");
  });
});
