import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { VISION_VERSION } from "../src/hero/fromPhoto";
import { canWear, useHero } from "../src/hero/store";
import { hairColorFor, hairStyleFor, skinFor, toLook, type Traits } from "../src/hero/traits";
import { BROWS, DEFAULT_LOOK, EMBLEMS, EYES, GLASSES, HAIR_COLORS, HAIR_STYLES, MOUTHS, SKINS, SUITS, cleanLook, randomLook } from "../src/hero/types";
import { useGame } from "../src/store";

const face: Traits = { skin: "#C08A68", hair: "#241C22", hairAmount: 0.45, hairDrop: -0.6, hairTop: 0.3, hairWide: 1.15, fringe: 0.5, part: 0, rough: 5, faceRatio: 0.78, smile: 0.5, open: 0, blink: 0.1, browLift: 0, browDrop: 0, browDark: 0.3, hat: 0, glasses: 0, dark: 0, lipDark: 0.05, chinDark: 0.05, jawDark: 0.05 };

describe("hero looks", () => {
  it("offers a real range of choices", () => {
    expect([SKINS.length >= 8, HAIR_COLORS.length >= 10, HAIR_STYLES.length >= 10, BROWS.length >= 5, EYES.length >= 6, MOUTHS.length >= 6, GLASSES.length >= 7, SUITS.length >= 12, EMBLEMS.length >= 8]).not.toContain(false);
  });
  it("repairs looks from storage or friends", () => {
    expect(cleanLook(null)).toEqual(DEFAULT_LOOK);
    const l = cleanLook({ skin: "url(evil)", hairStyle: "nope", blush: 99, suit: "tide", pose: "fly", junk: 1 });
    expect(l).toMatchObject({ skin: DEFAULT_LOOK.skin, hairStyle: DEFAULT_LOOK.hairStyle, blush: 1, suit: "tide", pose: "fly" });
    expect(l).not.toHaveProperty("junk");
  });
  it("shuffles into valid looks, using only suits it was given", () => {
    for (let i = 0; i < 60; i++) { const l = randomLook(["rose", "leaf"]); expect(cleanLook(l)).toEqual(l); expect(["rose", "leaf"]).toContain(l.suit); }
  });
});

describe("suits", () => {
  beforeEach(() => { useHero.setState({ look: DEFAULT_LOOK, owned: [] }); useGame.setState({ cheddar: 100, plusUntil: 0 }); });
  it("charges once and only when you can pay", () => {
    expect(useHero.getState().buySuit("cosmic")).toBe(false);
    expect(useGame.getState().cheddar).toBe(100);
    expect(useHero.getState().buySuit("tide")).toBe(true);
    expect(useHero.getState().buySuit("tide")).toBe(false);
    expect(useGame.getState().cheddar).toBe(20);
    expect(useHero.getState().look.suit).toBe("tide");
  });
  it("keeps member suits for members", () => {
    expect(useHero.getState().buySuit("foil")).toBe(false);
    expect(useHero.getState().suitUp("foil")).toBe(false);
    useGame.setState({ plusUntil: Date.now() + 1e6 });
    expect(canWear("foil", [])).toBe(true);
    expect(useHero.getState().suitUp("foil")).toBe(true);
  });
});

describe("photo rules", () => {
  it("reads hair length and texture", () => {
    expect(hairStyleFor({ ...face, hairAmount: 0.01 })).toBe("bald");
    expect(hairStyleFor({ ...face, hairAmount: 0.2, fringe: 0 })).toBe("buzz");
    expect(hairStyleFor(face)).toBe("crop");
    expect(hairStyleFor({ ...face, hairAmount: 1.4, hairDrop: 0.6, fringe: 0.1 })).toBe("long");
    expect(hairStyleFor({ ...face, hairAmount: 1.4, hairDrop: 0.6, fringe: 0.8 })).toBe("bangs");
    expect(hairStyleFor({ ...face, hairAmount: 1.6, hairTop: 0.6, hairWide: 1.8, hairDrop: 0 })).toBe("afro");
  });
  it("tells grey hair from brown", () => {
    const [r, , b] = [1, 3, 5].map((i) => parseInt(hairColorFor("#7a7672").slice(i, i + 2), 16));
    expect(Math.abs(r - b)).toBeLessThan(20);
    const brown = [1, 3, 5].map((i) => parseInt(hairColorFor("#6a4632").slice(i, i + 2), 16));
    expect(brown[0] - brown[2]).toBeGreaterThan(25);
  });
  it("keeps skin believable under warm and cool light", () => {
    const ch = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const plain = ch(skinFor("#d8a185"));
    // The same face, scanned under an orange tint and a blue tint.
    for (const tinted of ["#e8905a", "#a39897"]) { const raw = ch(tinted), out = ch(skinFor(tinted)); const off = (c: number[]) => Math.abs(c[0] / c[2] - plain[0] / plain[2]); expect(off(out)).toBeLessThan(off(raw)); expect(out[0]).toBeGreaterThan(out[2] * 1.3); }
  });
  it("picks glasses, hat and beard, and always gives a valid look", () => {
    expect(toLook({ ...face, glasses: 0.9 }).look.glasses).toBe("clear");
    expect(toLook({ ...face, glasses: 0.9, dark: 0.8 }).look.glasses).toBe("shades");
    expect(toLook({ ...face, hat: 0.9 }).look.extra).toBe("cap");
    expect(toLook({ ...face, jawDark: 0.5, chinDark: 0.5, lipDark: 0.5 }).look.facial).toBe("beard");
    const l = { ...DEFAULT_LOOK, ...toLook(face).look };
    expect(cleanLook(l)).toEqual(l);
  });
  it("loads the same vision runtime version as the installed package", () => {
    expect(JSON.parse(readFileSync("node_modules/@mediapipe/tasks-vision/package.json", "utf8")).version).toBe(VISION_VERSION);
  });
});
