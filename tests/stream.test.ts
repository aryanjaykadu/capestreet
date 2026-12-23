import { describe, expect, it } from "vitest";
import { shareOut, unpack } from "../src/trade/stream";
import { freshness } from "../src/trade/format";
import type { Quote } from "../src/trade/feed";

/** A real message, saved on 23 December 2026. */
const REAL = "CgdCVEMtVVNEFcVKOEcYoP+cqtRoIgNVU0QqA0NDQzApOAFF+0SKQEiAgNyP5AFVg2U7R129izZHZeBD9ER9g2U7R7ABgIDcj+QB2AEE4AGAgNyP5AHoAYCA3I/kAfIBA0JUQ4ECAAAAIFEyc0GJAgAAioF4oWtC9QLgQ/RE/QL7RIpA";
describe("streamed prices", () => {
  it("reads a real message", () => { const t = unpack(REAL)!; expect(t.symbol).toBe("BTC-USD"); expect(t.price).toBeCloseTo(47178.77, 1); expect(new Date(t.at).toISOString().slice(0, 10)).toBe("2026-12-23"); expect(t.hours).toBe(1); expect(t.hi!).toBeGreaterThanOrEqual(t.price); expect(t.lo!).toBeLessThanOrEqual(t.price); });
  it("drops anything broken instead of guessing", () => { for (const x of ["", "not base64!", REAL.slice(0, 20), btoa("hello"), btoa("\x0a\x7fAB")]) expect(unpack(x), x).toBeNull(); });
  it("never puts more than 95 on one line, keeps what was there, and drops the overflow to the regular check", () => { const want = Array.from({ length: 320 }, (_, i) => `S${i}`), a = shareOut(want, []); expect(a.map((l) => l.length)).toEqual([95, 95, 95]); const b = shareOut(want.slice(50, 120), a); expect(b.flat().sort()).toEqual(want.slice(50, 120).sort()); expect(b[0][0]).toBe("S50"); expect(shareOut([], a).flat()).toEqual([]); });
  it("only says Live while trades are arriving", () => { const now = Date.now(), q = { symbol: "TCS.NS", name: "TCS", price: 1, prevClose: 1, changePct: 0, currency: "INR", at: now - 5000, source: "Yahoo Finance", live: false, open: true } as Quote; expect(freshness({ ...q, flow: now - 4000 }, false, now).label).toBe("Live"); expect(freshness(q, false, now).label).toBe("Open"); expect(freshness({ ...q, flow: now - 200_000 }, false, now).label).toBe("Open"); expect(freshness({ ...q, flow: now - 4000, open: false }, false, now).label).toBe("Closed"); });
});
