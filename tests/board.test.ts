import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK } from "../src/hero/types";
import { madeUp } from "../src/clash/store";
import { dayKey } from "../src/store";
import { DAY_CAP, moves, ranked, readDay, scoreOf, weekCap, weekOf, weekXp } from "../src/board/score";
import { DAILY, count, fits, noTally, readGift, receive, type Gift, type Shelf } from "../src/board/gift";
import { KEEP, ROWS, current, gate, place, readWorld, savedRows, worldNote } from "../src/board/world";
import { readName } from "../src/board/names";
import { ASKS, CROWD, WAIT, hear, hereNote, hide, newMeet, readMeet, tidy, type Meet } from "../src/board/meet";
import { mayMeet, mayRank } from "../src/board/who";
import { makeKeys, proofOf, seal, unseal } from "../src/board/seal";
import { makeId } from "../src/squad/protocol";
import { openGift, remove, sendGift } from "../src/squad/net";
import { useSquad } from "../src/squad/store";
import { usePeople, type Age, type Person } from "../src/people/people";
import { startLooking, useMeet } from "../src/board/meetLive";
import { joinWorld, startWorld, useWorld } from "../src/board/worldLive";
import { MAX_HEARTS, useGame } from "../src/store";

const id = (n: number) => n.toString(16).padStart(64, "0"), name = madeUp(() => 0.3), key = "A".repeat(87), now = Date.now(), today = dayKey(now);

describe("days and weeks", () => {
  it("starts the week on Monday, across a new year too", () => {
    expect(weekOf("2026-12-24")).toBe("2026-12-21"); expect(weekOf("2026-12-21")).toBe("2026-12-21"); expect(weekOf("2027-01-03")).toBe("2026-12-28");
    expect(weekXp({ "2026-12-20": 99, "2026-12-21": 10, "2026-12-24": 5, "2026-12-25": 7 }, "2026-12-24")).toBe(15); expect(weekXp({}, "2026-12-24")).toBe(0);
    expect(weekCap("2026-12-21")).toBe(DAY_CAP); expect(weekCap("2026-12-27")).toBe(7 * DAY_CAP);
  });
  it("reads a friend's day and cuts impossible numbers down", () => {
    expect(readDay({ d: today, today: 40, week: 90 }, 500)).toEqual({ d: today, today: 40, week: 90 });
    expect(readDay({ d: today, today: 1e9, week: 1e9 }, 300)).toEqual({ d: today, today: 300, week: 300 });
    expect(readDay({ d: today, today: 50, week: 2 }, 300)?.week).toBe(50); expect(readDay({ d: today, today: NaN, week: "x" }, 300)).toMatchObject({ today: 0, week: 0 });
    for (const v of [undefined, null, 1, {}, { d: "2026-02-31" }, { d: "2001-01-01", today: 1, week: 1 }, { d: "2999-01-01", today: 1 }, { d: `${today}x` }]) expect(readDay(v, 500)).toBeUndefined();
  });
  it("never counts yesterday's XP as today's", () => {
    const yesterday = dayKey(now - 86_400_000), c = { level: 1, xp: 100, streak: 3, day: { d: yesterday, today: 60, week: 80 } };
    expect(scoreOf(c, "today", { live: false, at: now - 40_000_000 }, now)).toBeNull(); expect(scoreOf(c, "today", { live: true, at: 0 }, now)).toBe(60);
    expect(scoreOf({ level: 1, xp: 100, streak: 3 }, "today", { live: true, at: now }, now)).toBeNull(); expect(scoreOf(c, "all", { live: false, at: 0 })).toBe(100); expect(scoreOf(c, "streak", { live: false, at: 0 })).toBe(3);
  });
  it("ranks with ties, unknowns last, and shows who moved", () => {
    const r = ranked([{ id: "a", value: null }, { id: "b", value: 5 }, { id: "c", value: 9 }, { id: "d", value: 5 }]);
    expect(r.map((x) => x.id + x.place)).toEqual(["c1", "b2", "d2", "a4"]); expect(ranked([])).toEqual([]);
    expect(moves(["a", "b", "c"], ["c", "new", "a", "b"])).toEqual({ c: 2, a: -1, b: -1 }); expect(moves([], ["a"])).toEqual({});
  });
});

describe("gifts", () => {
  const g = (over: Partial<Gift> = {}): Gift => ({ id: makeId(), kind: "cheddar", n: 5, at: now, ...over }), shelf = (): Shelf => ({ gifts: [], giftGot: [], giftIn: noTally() });
  it("only reads real gifts", () => {
    expect(readGift(g())).toMatchObject({ kind: "cheddar", n: 5 }); expect(readGift({ ...g(), kind: "heart", n: 999 })?.n).toBe(1);
    for (const v of [null, {}, { ...g(), n: 1_000_000 }, { ...g(), n: -5 }, { ...g(), n: 7 }, { ...g(), kind: "cape" }, { ...g(), kind: "cheer", n: 99 }, { ...g(), kind: "cheer", n: 0.5 }, { ...g(), id: "<b>" }]) expect(readGift(v)).toBeNull();
  });
  it("counts a resent gift once and still confirms it", () => {
    const one = g(), a = receive(shelf(), "A", "Ann", one, today), b = receive(a.next, "A", "Ann", one, today);
    expect([a.ack, a.fresh, b.ack, b.fresh]).toEqual([true, true, true, false]); expect(b.next.gifts.length).toBe(1);
    // Opened already, and resent the next day after a dropped connection.
    expect(receive({ ...a.next, gifts: [] }, "A", "Ann", one, "2030-01-01")).toMatchObject({ ack: true, fresh: false });
  });
  it("caps what forged gifts can create in a day", () => {
    let s = shelf(); const flood = (code: string) => { for (let i = 0; i < 50; i++) s = receive(s, code, code, g({ n: 20 }), today).next; };
    flood("A"); expect(s.gifts.length).toBe(1);
    for (const c of "BCDEFGHIJKL") flood(c);
    expect(s.gifts.reduce((n, p) => n + p.g.n, 0)).toBe(DAILY.allCheddar);
    for (const c of "MNOPQRSTUVWXYZ") for (let i = 0; i < 9; i++) s = receive(s, c, c, g({ kind: "heart", n: 1 }), today).next;
    expect(s.giftIn.hearts).toBe(DAILY.hearts);
    for (const c of "MNOPQRSTUVWXYZ") for (let i = 0; i < 9; i++) s = receive(s, c, c, g({ kind: "cheer", n: 1 }), today).next;
    expect(s.gifts.length).toBe(DAILY.all);
    expect(receive(s, "A", "A", g(), today).ack).toBe(false); expect(receive(s, "A", "A", g(), "2030-01-01").ack).toBe(true);
  });
  it("limits the sender to a few a day for each friend", () => {
    let t = noTally(); const c = g({ kind: "cheer", n: 0 }); for (let i = 0; i < DAILY.each; i++) { expect(fits(t, today, "A", c)).toBe(true); t = count(t, today, "A", c); }
    expect(fits(t, today, "A", c)).toBe(false); expect(fits(t, today, "B", c)).toBe(true); expect(fits(t, "2030-01-01", "A", c)).toBe(true);
  });
});

describe("world board", () => {
  const note = (over = {}) => ({ ...worldNote({ name, look: DEFAULT_LOOK, streak: 3, xp: 120 }), ...over });
  it("sends six fields and nothing that says who you are", () => { expect(Object.keys(note()).sort()).toEqual(["l", "n", "s", "v", "w", "x"]); });
  it("reads a fair row and caps an impossible one", () => {
    expect(readWorld(note(), id(1), now)).toMatchObject({ name, xp: 120, streak: 3 });
    expect(readWorld(note({ x: 1e12, s: 1e12 }), id(1), now)).toMatchObject({ xp: weekCap(today), streak: 2000 }); expect(readWorld(note({ x: -5 }), id(1), now)?.xp).toBe(0);
  });
  it("drops forged, oversized and out of date rows", () => {
    for (const v of [null, [], "x", {}, note({ v: 2 }), note({ n: "Send Money 11" }), note({ n: "<img>" }), note({ n: `${name}\n` }), note({ w: "2020-01-06" }), note({ w: "nope" }), note({ junk: "x".repeat(5000) })]) expect(readWorld(v, id(1), now)).toBeNull();
    expect(readWorld(note(), "short", now)).toBeNull(); const loop: Record<string, unknown> = note(); loop.me = loop; expect(readWorld(loop, id(1), now)).toBeNull();
  });
  it("allows only our own words in names", () => { for (let i = 0; i < 300; i++) { const n = madeUp(); expect(readName(n)).toBe(n); } for (const n of ["Swift Idiot 22", "Swift Candle 5", "swift Candle 22", 5, "constructor Candle 22"]) expect(readName(n)).toBeNull(); });
  it("keeps one row per person, a sensible number, and nobody hidden or stale", () => {
    const r = readWorld(note(), id(1), now)!; let rows = place(place([], r), { ...r, xp: 130 }); expect(rows.length).toBe(1); expect(rows[0].xp).toBe(130);
    expect(place(rows, { ...r, id: id(2), at: now + 1000 }).length).toBe(2); expect(place(rows, { ...r, id: id(2), at: now + 200_000 }).length).toBe(1);
    for (let i = 3; i < 400; i++) rows = place(rows, { ...r, id: id(i) }); expect(rows.length).toBe(ROWS);
    expect(current([r], {}, now).length).toBe(1); expect(current([r], { [name]: 1 }, now)).toEqual([]); expect(current([r], {}, now + KEEP + 1)).toEqual([]);
    expect(savedRows("junk")).toEqual([]); expect(savedRows([null, {}, r]).length).toBe(1);
  });
  it("lets only so many newcomers in", () => { const g = gate(3); expect([g(0), g(1), g(2), g(3), g(10_001)]).toEqual([true, true, true, false, true]); });
});

describe("who may do what", () => {
  it("goes by the age people gave", () => {
    for (const age of ["u10", "10"] as const) { expect(mayRank({ age }, false)).toBe(false); expect(mayMeet({ age }, false)).toBe(false); }
    expect(mayRank({ age: "13" }, false)).toBe(true); expect(mayMeet({ age: "13" }, false)).toBe(false);
    for (const age of ["18", "25"] as const) { expect(mayMeet({ age }, false)).toBe(true); expect(mayMeet({ age }, true)).toBe(false); expect(mayRank({ age }, true)).toBe(false); }
    expect(mayMeet({}, false)).toBe(false); expect(mayMeet(undefined, false)).toBe(false); expect(mayRank(undefined, false)).toBe(false);
  });
  it("can't even build an announcement for anyone under 18", () => {
    const o = { name, look: DEFAULT_LOOK, level: 4, key, langs: ["en", "zz"], region: "mars", topic: "" };
    for (const w of [{ age: "u10" }, { age: "10" }, { age: "13" }, {}, undefined] as const) expect(hereNote(w, false, o)).toBeNull();
    expect(hereNote({ age: "18" }, true, o)).toBeNull(); const n = hereNote({ age: "18" }, false, o)!; expect(n.g).toEqual(["en"]); expect("r" in n).toBe(false); expect(JSON.stringify(n)).not.toContain("CAPE-");
  });
});

describe("meeting someone", () => {
  const card = (over = {}) => ({ ...hereNote({ age: "25" }, false, { name, look: DEFAULT_LOOK, level: 4, key, langs: [], region: "", topic: "" })!, ...over });
  const me = id(5), c = { me, now, hidden: {} }, say = (s: Meet, from: string, body: unknown, ctx = c) => { const n = readMeet(body, from, now); return n ? hear(s, from, n, ctx) : { next: s }; };
  it("drops wrong ages, junk and oversized notes", () => {
    expect(readMeet({ t: "here", ...card() }, id(1))).toMatchObject({ t: "here" });
    for (const v of [{ t: "here", ...card({ a: 13 }) }, { t: "here", ...card({ a: "18" }) }, { t: "here", ...card({ a: undefined }) }, { t: "here", ...card({ n: "Hi There 12" }) }, { t: "here", ...card({ k: "x" }) }, { t: "here", ...card(), pad: "x".repeat(4000) }, { t: "ask", ...card() }, { t: "ask", to: "me", ...card() }, { t: "yes", v: 1, a: 18, to: me, b: "<script>" }, { t: "yes", v: 1, a: 13, to: me, b: "a".repeat(60) }, { t: "bye" }, null, 4]) expect(readMeet(v, id(1))).toBeNull();
  });
  it("only opens a yes from someone I asked, and only when it's for me", () => {
    const yes = (to = me) => ({ t: "yes", v: 1, a: 18, to, b: "a".repeat(60) }); let s = say(newMeet(), id(1), { t: "here", ...card() }).next;
    expect(say(s, id(1), yes()).act).toBeUndefined(); s = { ...s, asked: { [id(1)]: now } };
    expect(say(s, id(1), yes(id(9))).act).toBeUndefined(); expect(say(s, id(2), yes()).act).toBeUndefined();
    expect(say(s, id(1), yes()).act).toMatchObject({ do: "open", id: id(1) }); expect(say({ ...s, met: { [id(1)]: true } }, id(1), yes()).act).toBeUndefined();
  });
  it("knocks once, answers only after a yes, and forgets hidden people", () => {
    const ask = { t: "ask", to: me, ...card() }, a = say(newMeet(), id(1), ask); expect(a.act).toEqual({ do: "knock", id: id(1) }); expect(say(a.next, id(1), ask).act).toBeUndefined();
    expect(say({ ...a.next, agreed: { [id(1)]: now } }, id(1), ask).act).toEqual({ do: "answer", id: id(1) });
    const gone = hide(a.next, id(1)); expect(gone.asks).toEqual({}); expect(say(gone, id(1), ask)).toEqual({ next: gone });
    expect(say(newMeet(), id(1), ask, { ...c, hidden: { [name]: 1 } }).next.people).toEqual({}); expect(say(newMeet(), id(1), { ...ask, to: id(8) }).act).toBeUndefined();
  });
  it("treats two people asking each other as a yes from both, and only one of them knocks", () => {
    const s = { ...say(newMeet(), id(1), { t: "here", ...card() }).next, asked: { [id(1)]: now } }, a = say(s, id(1), { t: "ask", to: me, ...card() }); expect(a.act).toEqual({ do: "answer", id: id(1) });
    const yes = { t: "yes", v: 1, a: 18, to: me, b: "a".repeat(60) }; expect(say(a.next, id(1), yes).act).toBeUndefined(); expect(say(a.next, id(1), yes, { ...c, me: id(0) }).act).toBeUndefined();
    const low = say({ ...s }, id(1), { t: "ask", to: id(0), ...card() }, { ...c, me: id(0) }); expect(say(low.next, id(1), { ...yes, to: id(0) }, { ...c, me: id(0) }).act).toMatchObject({ do: "open" });
  });
  it("refuses a swapped key and survives a flood", () => {
    let s = say(newMeet(), id(1), { t: "here", ...card() }).next; expect(say(s, id(1), { t: "here", ...card({ k: "B".repeat(87) }) }).next.people[id(1)].key).toBe(key);
    for (let i = 10; i < 500; i++) s = say(s, id(i), { t: "ask", to: me, ...card() }, { ...c, now: now + i * 1000 }).next;
    expect(Object.keys(s.people).length).toBeLessThanOrEqual(CROWD); expect(Object.keys(s.asks).length).toBe(ASKS); expect(tidy(s, now + 500_000 + WAIT)).toMatchObject({ asks: {}, people: {} });
    let q = newMeet(); for (let i = 10; i < 200; i++) q = say(q, id(i), { t: "here", ...card() }).next; expect(Object.keys(q.people).length).toBe(20);
  });
});

describe("sealed codes", () => {
  it("open only for the right pair, and never when changed", async () => {
    const [a, b, eve] = await Promise.all([makeKeys(), makeKeys(), makeKeys()]); expect(a.pub.length).toBe(87);
    const box = await seal(a, b.pub, "a", "b", JSON.stringify({ c: "CAPE-7K2P-9QXM", p: "A".repeat(32) })); expect(box).toMatch(/^[\w-]{40,400}$/); expect(box).not.toContain("CAPE");
    expect(await unseal(b, a.pub, "a", "b", box)).toContain("CAPE-7K2P-9QXM"); expect(await unseal(eve, a.pub, "a", "b", box)).toBeNull(); expect(await unseal(b, a.pub, "x", "b", box)).toBeNull(); expect(await unseal(b, eve.pub, "a", "b", box)).toBeNull();
    expect(await unseal(b, a.pub, "a", "b", (box[0] === "A" ? "B" : "A") + box.slice(1))).toBeNull(); expect(await unseal(b, a.pub, "a", "b", "AA")).toBeNull(); expect(await unseal(b, "A".repeat(87), "a", "b", box)).toBeNull();
  });
  it("makes a proof that's no use to anyone else", async () => {
    const p = await proofOf("PASS", "me", "you", "CAPE-1"); expect(p).toMatch(/^[0-9a-f]{64}$/); expect(await proofOf("PASS", "me", "you", "CAPE-1")).toBe(p);
    for (const o of [["OTHER", "me", "you", "CAPE-1"], ["PASS", "eve", "you", "CAPE-1"], ["PASS", "me", "eve", "CAPE-1"], ["PASS", "me", "you", "CAPE-2"]]) expect(await proofOf(o[0], o[1], o[2], o[3])).not.toBe(p);
  });
});

describe("gifts in the real stores", () => {
  const code = "CAPE-7K2P-9QXM", friend = () => useSquad.setState({ giftsOut: [], giftSent: noTally(), gifts: [], friends: { [code]: { secret: "S".repeat(32), card: { code, name: "Nova", look: DEFAULT_LOOK, level: 1, xp: 0, streak: 0 }, since: 0, seen: 0, won: 0, lost: 0 } } });
  it("takes cheddar from the sender, waits while they're offline, and gives it back if it never left", () => {
    friend(); useGame.setState({ cheddar: 25 });
    expect(sendGift(code, "cheddar", 10)).toBe("waiting"); expect(useGame.getState().cheddar).toBe(15); expect(useSquad.getState().giftsOut).toMatchObject([{ tried: false }]);
    expect(sendGift(code, "cheddar", 20)).toBe("enough"); expect(sendGift("CAPE-2222-2222", "heart", 1)).toBe("gone"); expect(useGame.getState().cheddar).toBe(15);
    remove(code); expect(useGame.getState().cheddar).toBe(25); expect(useSquad.getState().giftsOut).toEqual([]);
    friend(); useGame.setState({ cheddar: 4 }); expect(sendGift(code, "cheddar", 5)).toBe("poor");
    useGame.setState({ cheddar: 25 }); sendGift(code, "cheddar", 10); useSquad.setState((q) => ({ giftsOut: q.giftsOut.map((o) => ({ ...o, tried: true })) })); remove(code); expect(useGame.getState().cheddar).toBe(15);
  });
  it("opens each gift once, and keeps a heart wrapped while hearts are full", () => {
    const cheese = { code, name: "Nova", g: { id: makeId(), kind: "cheddar" as const, n: 5, at: now } }, heart = { code, name: "Nova", g: { id: makeId(), kind: "heart" as const, n: 1, at: now } };
    useSquad.setState({ gifts: [cheese, heart] }); useGame.setState({ cheddar: 0, hearts: MAX_HEARTS, heartsAt: Date.now() });
    expect([openGift(cheese), openGift(cheese)]).toEqual(["opened", "gone"]); expect(useGame.getState().cheddar).toBe(5);
    expect(openGift(heart)).toBe("full"); expect(useSquad.getState().gifts.length).toBe(1); useGame.setState({ hearts: 2, heartsAt: Date.now() }); expect(openGift(heart)).toBe("opened"); expect(useGame.getState().hearts).toBe(3);
  });
});
describe("the running side", () => {
  it("won't start for the wrong age, even when it's called directly", async () => {
    const as = (age?: Age) => usePeople.setState({ now: "p", list: [{ id: "p", age } as Person] });
    for (const age of ["u10", "10", "13", undefined] as const) { as(age); await startLooking(); expect(useMeet.getState().on).toBe(false); }
    as("10"); joinWorld(true); expect(useSquad.getState().world).toBe(false); useSquad.setState({ world: true }); startWorld(); expect(useWorld.getState().since).toBe(0); useSquad.setState({ world: false });
  });
});
