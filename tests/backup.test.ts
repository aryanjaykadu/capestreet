import { describe, expect, it } from "vitest";
import { pack, putBack, replaced, swapIn, unpack } from "../src/look/backup";
import { fresh } from "../src/store";

const store = (over: object = {}) => ({ "capestreet-v1": JSON.stringify({ state: { ...fresh(), xp: 640, streak: 4, done: { "money.inflation:1": 1, "stocks.pe:3": 0.9 }, ...over }, version: 0 }), "capestreet-hero": JSON.stringify({ state: { name: "Nova" }, version: 0 }), "capestreet-squad": JSON.stringify({ state: { secret: "do not share" } }) }) as Record<string, string>;
const save = (over?: object) => { const s = store(over); return pack((k) => s[k] ?? null, 1_798_000_000_000); };

describe("backups", () => {
  it("come back exactly as they went out", () => { const s = store(), b = unpack(pack((k) => s[k] ?? null, 1))!; expect(b.backup.saved["capestreet-v1"]!.state).toEqual(JSON.parse(s["capestreet-v1"]).state); expect(b.about).toMatchObject({ name: "Nova", cleared: 2, streak: 4 }); });
  it("leave friends and chats out", () => { expect(save()).not.toContain("do not share"); });
  it("refuse files that aren't backups", () => { for (const t of ["", "hello", "[]", "null", '{"app":"other","saved":{}}', '{"app":"cape-street"}', '{"app":"cape-street","saved":{"capestreet-v1":{"state":{"done":[]}}}}']) expect(unpack(t)).toBeNull(); });
  it("drop fields of the wrong kind and ones the app doesn't know", () => { const s = unpack(save({ mem: "broken", evil: 1, badges: [] }))!.backup.saved["capestreet-v1"]!.state; expect("mem" in s || "evil" in s || "badges" in s).toBe(false); expect(s.xp).toBe(640); });
  it("refuse numbers that aren't numbers", () => { expect(unpack(save().replace('"xp":640', '"xp":1e999'))).toBeNull(); });
});

describe("restoring", () => {
  const disk = (from: Record<string, string>, room = Infinity) => { const m = new Map(Object.entries(from)); return { m, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), setItem: (k: string, v: string) => { const used = [...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (used + v.length > room) throw new Error("full"); m.set(k, v); } }; };
  const mine = store({ xp: 10 }) as Record<string, string>, file = unpack(save({ xp: 900 }))!.backup, xp = (d: ReturnType<typeof disk>) => JSON.parse(d.getItem("capestreet-v1")!).state.xp;
  it("can be undone for a day", () => {
    const d = disk(mine); expect(swapIn(file, d, 1000)).toBe(true); expect(xp(d)).toBe(900);
    putBack(replaced(d, 2000)!, d); expect(xp(d)).toBe(10); expect(replaced(d, 2000)).toBeNull();
    swapIn(file, d, 1000); expect(replaced(d, 1000 + 86_400_000)).toBeNull();
  });
  it("changes nothing when the device runs out of room", () => { const size = Object.values(mine).reduce((n, v) => n + v.length, 0); for (const extra of [10, size, size + 5]) { const d = disk(mine, size + extra), ok = swapIn({ ...file, saved: { ...file.saved, "capestreet-lab": { state: { big: "x".repeat(9000) } } } }, d, 1); expect(ok).toBe(false); expect(Object.fromEntries(d.m)).toEqual(mine); } });
});
