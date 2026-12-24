import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK } from "../src/hero/types";
import { dayKey } from "../src/store";
import { POOL, ROUNDS, ROUND_MS, addMessage, duelQuestions, makeCode, makeId, makeSecret, markDelivered, outbox, outcome, points, readCode, readLook, readMsg, readWire, readWord, type Chat } from "../src/squad/protocol";

const profile = (over = {}) => ({ code: "CAPE-7K2P-9QXM", name: "Nova", look: DEFAULT_LOOK, level: 3, xp: 200, streak: 2, ...over });
const chat = (over: Partial<Chat> = {}): Chat => ({ id: makeId(), kind: "text", text: "hi", at: 1, mine: true, delivered: false, reacts: {}, ...over });

describe("friend codes", () => {
  it("makes codes that read back, and never repeats in practice", () => {
    const seen = new Set(Array.from({ length: 2000 }, () => makeCode()));
    expect(seen.size).toBe(2000);
    for (const c of seen) { expect(c).toMatch(/^CAPE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/); expect(readCode(c)).toBe(c); }
  });
  it("reads what people paste", () => {
    for (const s of ["cape-7k2p-9qxm", "7K2P9QXM", " CAPE 7K2P 9QXM ", "https://x.app/?add=CAPE-7K2P-9QXM#squad"]) expect(readCode(s)).toBe("CAPE-7K2P-9QXM");
    for (const s of ["", "CAPE", "CAPE-7K2P-9QX", "CAPE-0000-1111", "<script>"]) expect(readCode(s)).toBeNull();
    expect(readWord("bull rush!")).toBe("BULLRUSH"); expect(readWord("abc")).toBeNull();
  });
});

describe("incoming messages", () => {
  it("rejects junk", () => {
    for (const v of [null, 1, "x", [], {}, { t: "nope" }, { t: "msg", m: { id: "x" } }, { t: "hello", card: {} }, { t: "ok", card: profile(), secret: "short" }, { t: "react", id: makeId(), emoji: "<b>" }]) expect(readWire(v)).toBeNull();
  });
  it("limits length and strips control characters", () => {
    const m = readMsg({ id: makeId(), kind: "text", text: "a\u0000\u202e" + "b".repeat(5000), at: Date.now() + 1e12 })!;
    expect(m.text.length).toBe(600); expect(m.text.startsWith("ab")).toBe(true); expect(m.at).toBeLessThanOrEqual(Date.now());
    expect(readMsg({ id: makeId(), kind: "text", text: "   " })).toBeNull();
    const w = readWire({ t: "hello", card: profile({ name: "x".repeat(99), level: 1e9, xp: NaN }) });
    expect(w).toMatchObject({ card: { level: 999, xp: 0 } }); expect((w as { card: { name: string } }).card.name.length).toBe(24);
  });
  it("only lets known hero settings through", () => {
    const l = readLook({ ...DEFAULT_LOOK, skin: "url(https://evil.test)", hairStyle: "a\"><script>", headW: 99, extra: "none", nasty: 1 }) as unknown as Record<string, unknown>;
    expect(l.skin).toBe(DEFAULT_LOOK.skin); expect(l.hairStyle).toBe(DEFAULT_LOOK.hairStyle); expect(l.headW).toBe(1); expect("nasty" in l).toBe(false);
  });
  it("reads profiles from older and newer versions of the app", () => {
    const old = readWire({ t: "hello", card: profile() }) as { card: { day?: unknown } }; expect(old.card.day).toBeUndefined(); expect(old).toMatchObject({ card: { xp: 200, streak: 2 } });
    const d = dayKey(); expect(readWire({ t: "hello", card: profile({ day: { d, today: 30, week: 90 }, later: 1 }) })).toMatchObject({ card: { day: { d, today: 30, week: 90 } } });
    expect(readWire({ t: "hello", card: profile({ day: "junk" }) })).toMatchObject({ card: { xp: 200 } });
  });
  it("reads gifts, and drops a proof that isn't one", () => {
    expect(readWire({ t: "gift", g: { id: makeId(), kind: "cheddar", n: 10, at: 1 } })).toMatchObject({ t: "gift", g: { n: 10 } }); expect(readWire({ t: "gift", g: { id: makeId(), kind: "cheddar", n: 5000, at: 1 } })).toBeNull();
    expect(readWire({ t: "req", card: profile(), proof: "a".repeat(64) })).toMatchObject({ proof: "a".repeat(64) }); expect(readWire({ t: "req", card: profile(), proof: "nope" })).not.toHaveProperty("proof");
  });
  it("caps a duel score at what the marks allow", () => {
    expect(readWire({ t: "duel", op: "progress", id: makeId(), marks: [1, 0, 1], score: 99999 })).toMatchObject({ score: 400 });
    expect(readWire({ t: "duel", op: "progress", id: makeId(), marks: Array(9).fill(1), score: 1 })).toBeNull();
  });
  it("accepts a real handshake", () => expect(readWire({ t: "ok", card: profile(), secret: makeSecret() })).toMatchObject({ t: "ok" }));
});

describe("offline outbox", () => {
  it("keeps unsent messages in order until they are confirmed", () => {
    const a = chat({ text: "one" }), b = chat({ text: "two" }), theirs = chat({ mine: false, text: "yo" });
    let list = [a, theirs, b].reduce<Chat[]>(addMessage, []);
    expect(outbox(list).map((m) => m.text)).toEqual(["one", "two"]);
    expect(outbox(list).every((m) => readMsg(m))).toBe(true);
    list = markDelivered(list, [a.id, theirs.id]);
    expect(outbox(list).map((m) => m.text)).toEqual(["two"]);
    expect(addMessage(list, b)).toBe(list);
  });
});

describe("duels", () => {
  it("gives both players the same questions from one seed", () => {
    expect(POOL.length).toBeGreaterThan(20);
    for (const q of POOL) { expect(q.opts.length).toBeGreaterThan(1); expect(q.opts[q.a]).toBeTruthy(); }
    const seed = makeId(), a = duelQuestions(seed), b = duelQuestions(seed);
    expect(a).toEqual(b); expect(a.length).toBe(ROUNDS); expect(new Set(a.map((q) => q.q)).size).toBe(ROUNDS);
    expect(duelQuestions(makeId())).not.toEqual(a);
  });
  it("pays for being right and quick", () => {
    expect(points(false, ROUND_MS)).toBe(0); expect(points(true, ROUND_MS)).toBe(200); expect(points(true, 0)).toBe(100); expect(points(true, 6000)).toBe(150);
    expect([outcome(2, 1), outcome(1, 2), outcome(1, 1)]).toEqual(["win", "lose", "draw"]);
  });
});
