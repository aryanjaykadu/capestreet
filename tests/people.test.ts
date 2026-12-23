import { describe, expect, it } from "vitest";
import { PARTS, add, adopt, change, cleanHandle, cleanName, forget, goodEmail, newPerson, read } from "../src/people/people";
import { ADS_A_DAY, adsLeft, payFor } from "../src/ads/engine";
import { MAX_HEARTS, dayKey, fresh, useGame } from "../src/store";

const disk = (room = Infinity) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), setItem: (k: string, v: string) => { const used = [...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (used + v.length > room) throw new Error("full"); m.set(k, v); } }; };
const play = (d: ReturnType<typeof disk>, xp: number) => d.setItem("capestreet-v1", JSON.stringify({ state: { onboarded: true, xp } })), xp = (d: ReturnType<typeof disk>) => JSON.parse(d.getItem("capestreet-v1")!).state.xp;

describe("profiles", () => {
  it("someone who played before keeps everything", () => { const d = disk(); play(d, 640); d.setItem("capestreet-hero", JSON.stringify({ state: { name: "Nova" } })); const p = adopt(d, 5000); expect(p.list).toHaveLength(1); expect(p.list[0]).toMatchObject({ name: "Nova", handle: "nova", guest: true }); expect(p.now).toBe(p.list[0].id); expect(xp(d)).toBe(640); expect(adopt(d, 9000)).toEqual(p); });
  it("a new device starts with nobody", () => { expect(adopt(disk(), 1)).toEqual({ now: "", list: [] }); });
  it("two people never see each other's progress", () => {
    const d = disk(), a = newPerson({ name: "Asha" }), b = { ...newPerson({ name: "Ben" }), id: "other" };
    add(d, a); play(d, 100); d.setItem("capestreet-squad", "secret-a"); add(d, b); expect(d.getItem("capestreet-v1")).toBeNull(); expect(d.getItem("capestreet-squad")).toBeNull(); play(d, 7);
    change(d, a.id, 2); expect(xp(d)).toBe(100); expect(d.getItem("capestreet-squad")).toBe("secret-a"); change(d, "other", 3); expect(xp(d)).toBe(7); expect(d.getItem("capestreet-squad")).toBeNull();
    change(d, "", 4); for (const k of PARTS) expect(d.getItem(k)).toBeNull(); expect(read(d).now).toBe(""); change(d, a.id, 5); expect(xp(d)).toBe(100);
  });
  it("a full device changes nothing", () => { const d = disk(900), a = newPerson({ name: "Asha" }); add(d, a); d.setItem("capestreet-v1", JSON.stringify({ state: { xp: 1, pad: "x".repeat(300) } })); const small = disk([...d.m.values()].join("").length + 5); for (const [k, v] of d.m) small.m.set(k, v); expect(change(small, "", 9)).toBe(false); expect(xp(small)).toBe(1); expect(read(small).now).toBe(a.id); });
  it("deleting one person leaves the others", () => { const d = disk(), a = newPerson({ name: "Asha" }), b = { ...newPerson({ name: "Ben" }), id: "other" }; add(d, a); play(d, 100); add(d, b); play(d, 7); forget(d, "other"); expect(read(d)).toMatchObject({ now: "", list: [{ id: a.id }] }); change(d, a.id, 5); expect(xp(d)).toBe(100); });
  it("cleans names and usernames", () => { expect(cleanHandle("  Máya R@o! ")).toBe("mayaro"); expect(cleanName("<b>Hi</b>\u0007 there")).toBe("bHi/b there"); expect(goodEmail("a@b.co")).toBe(true); expect(goodEmail("a@b")).toBe(false); });
});

describe("watching an ad", () => {
  it("fills hearts, and stops at the daily limit", () => { useGame.setState({ ...fresh(), hearts: 0, heartsAt: Date.now() }); expect(payFor("hearts")).toBe(true); expect(useGame.getState().hearts).toBe(MAX_HEARTS); const c = useGame.getState().cheddar; for (let i = 1; i < ADS_A_DAY; i++) expect(payFor("cheddar")).toBe(true); expect(useGame.getState().cheddar).toBe(c + 25 * (ADS_A_DAY - 1)); expect(adsLeft(useGame.getState())).toBe(0); expect(payFor("cheddar")).toBe(false); });
  it("starts fresh the next day", () => { expect(adsLeft({ ads: { day: "2020-01-01", n: 6 } }, dayKey())).toBe(ADS_A_DAY); });
});
