import { describe, expect, it } from "vitest";
import { SR, loudness } from "../src/lib/foley/dsp";
import { NAMES, PLAYERS, RECIPES, render, renderPlayer, type Kit, type Player } from "../src/lib/foley/kits";
import { FEELS } from "../src/lib/haptics";

const KITS: Kit[] = ["toybox", "glass", "arcade"], peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
describe("sound effects", () => {
  for (const kit of KITS) it(`every ${kit} sound is clean: real numbers, no clipping, silent at the end`, () => {
    for (const n of NAMES) for (let i = 0; i < (RECIPES[n].takes ?? 1); i++) { const b = render(n, kit, i); expect(b.L.every(Number.isFinite) && b.R.every(Number.isFinite), n).toBe(true); expect(Math.max(peak(b.L), peak(b.R)), n).toBeLessThan(0.97); expect(peak(b.L.slice(-20)), n).toBeLessThan(0.01); expect(b.L.length, n).toBe(Math.ceil(RECIPES[n].len * SR)); }
  });
  it("small sounds stay well under big ones", () => { const l = (n: (typeof NAMES)[number]) => loudness(render(n, "toybox")); expect(l("tick")).toBeLessThan(l("tap")); expect(l("tap")).toBeLessThan(l("right")); expect(l("right")).toBeLessThan(l("level")); });
  it("a finger's sound arrives at once", () => { for (const n of ["tap", "tick", "key", "pop", "drop"] as const) { const { L } = render(n, "toybox"), top = peak(L); expect(L.findIndex((v) => Math.abs(v) > top * 0.4) / SR, n).toBeLessThan(0.012); } });
  it("takes of the same sound really differ", () => { const a = render("tap", "toybox", 0).L, b = render("tap", "toybox", 1).L; expect(a.some((v, i) => Math.abs(v - b[i]) > 0.01)).toBe(true); });
  it("every sound has a feel of the same name", () => { for (const n of NAMES) expect(FEELS, n).toHaveProperty(n); });
  it("the feel lands with the sound", () => { for (const n of ["right", "buy", "foe", "win", "level", "rank"] as const) expect(Math.max(...FEELS[n].map((x) => x.at)) / 1000, n).toBeLessThan(RECIPES[n].len); });
  it("the band is in tune", () => { for (const p of Object.keys(PLAYERS) as Player[]) { const f = PLAYERS[p].base, { L } = renderPlayer(p); expect(L.every(Number.isFinite), p).toBe(true); if (!f) continue; const at = (hz: number) => { let a = 0, b = 0; for (let i = 0; i < SR * 0.4; i++) { a += L[i + 2000] * Math.cos((2 * Math.PI * hz * i) / SR); b += L[i + 2000] * Math.sin((2 * Math.PI * hz * i) / SR); } return Math.hypot(a, b); }; expect(at(f), p).toBeGreaterThan(at(f * 1.03) * 2); expect(at(f), p).toBeGreaterThan(at(f * 0.97) * 2); } });
});
