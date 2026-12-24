import { describe, expect, it } from "vitest";
import BAKED from "../src/look/looks.json";
import { bake } from "../src/look/mix";
import { hueSet, rolesFor } from "../src/theme";

/** How readable one colour is on another, from 1 to 21. */
const light = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
describe("the baked colours", () => {
  it("are up to date. If this fails, run npm run looks", () => { expect(BAKED).toEqual(JSON.parse(JSON.stringify(bake()))); });
  it("keep text readable on every subject colour, in light and dark", () => { for (const h of Object.keys(BAKED.hues) as (keyof typeof BAKED.hues)[]) for (const dark of [false, true]) { const c = hueSet(h, dark); expect(contrast(c.b, c.bt), `${h} ${dark} block`).toBeGreaterThan(4.4); expect(contrast(c.s, c.d), `${h} ${dark} soft`).toBeGreaterThan(4.4); expect(contrast(c.h, c.ht), `${h} ${dark} line`).toBeGreaterThan(4.4); } });
  it("always give a full set of roles, even before an own colour is mixed", () => { for (const p of ["sorbet", "blueberry", "own"] as const) expect(Object.keys(rolesFor(p, 42, true)).length).toBeGreaterThan(30); });
});
