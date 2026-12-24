import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FILMS, average, bondPrice, filmFor, flips, indexEnds } from "../src/film/films";
import { beatAt, spring } from "../src/film/engine";
import { SKILLS } from "../src/tracks";

const knobs = (f: (typeof FILMS)[number]) => [f.knob.min, f.knob.start, f.knob.max, f.knob.min + f.knob.step];
describe("films", () => {
  it("each belong to a real topic, once", () => { for (const f of FILMS) expect(SKILLS.has(f.skill), f.skill).toBe(true); expect(new Set(FILMS.map((f) => f.skill)).size).toBe(FILMS.length); expect(filmFor("nothing")).toBeUndefined(); });
  it("draw something sound at any moment and any knob", () => { for (const f of FILMS) for (const k of knobs(f)) for (let t = 0; t <= f.secs; t += 0.23) { const s = renderToStaticMarkup(<svg>{f.draw(t, k)}</svg>); expect(s, `${f.id} ${t} ${k}`).not.toMatch(/NaN|Infinity|undefined/); expect(s).not.toMatch(/(width|height|r)="-/); } });
  it("tell their story in short lines that leave time to read", () => { for (const f of FILMS) for (const k of knobs(f)) { const b = f.beats(k); expect(b[0].at).toBe(0); expect(b.length).toBeGreaterThan(2); b.forEach((x, i) => { expect(x.say.length, x.say).toBeLessThan(118); expect(x.say).not.toMatch(/NaN|undefined|[–—]/); const len = (b[i + 1]?.at ?? f.secs) - x.at; expect(len, `${f.id}: ${x.say}`).toBeGreaterThan(1.2); }); } });
  it("say numbers that are true", () => {
    const last = (id: string, k: number) => FILMS.find((f) => f.id === id)!.beats(k).map((b) => b.say).join(" ");
    expect(last("compound", 8)).toContain("$1,006"); expect(last("compound", 8)).toContain("$666"); expect(last("inflation", 6)).toContain("$8.95"); expect(last("dcf", 10)).toContain("$379"); expect(Math.round(bondPrice(7))).toBe(86); expect(bondPrice(5)).toBeCloseTo(100, 6); expect(last("bond", 7)).toContain("$86"); expect(last("loss", 50)).toContain("100%"); expect(last("loss", 50)).toContain("$75"); expect(last("lever", 10)).toContain("you still owe $200"); expect(last("short", 260)).toContain("lose $160"); expect(last("call", 130)).toContain("make $22"); expect(last("call", 105)).toContain("lose $3");
    expect(average([1, 2, 3, 4], 2)).toEqual([1, 1.5, 2.5, 3.5]); expect(flips(400).at(-1)!).toBeGreaterThan(0.2); expect(flips(400).at(-1)!).toBeLessThan(0.8); expect(indexEnds(20)).toBeGreaterThan(0);
  });
  it("know which line is on, and settle where they should", () => { const b = [{ at: 0, say: "a" }, { at: 2, say: "b" }]; expect([beatAt(b, 0), beatAt(b, 1.99), beatAt(b, 2), beatAt(b, 99)]).toEqual([0, 0, 1, 1]); expect(spring(0)).toBe(0); expect(spring(1)).toBe(1); });
  it.runIf(process.env.SHEET)("sheet", () => { const css = "svg{background:#eef;border-radius:12px;width:228px;margin:3px}.x{font:11px sans-serif}"; writeFileSync(process.env.SHEET!, `<link rel=stylesheet href="http://localhost:5173/src/film/film.css?direct"><style>:root{--ink:#1a1230;--mute:#667;--accent:#0b6b74;--onaccent:#fff;--card:#fff;--card2:#dde8ea;--line:#b9c8cc;--up:#1b7f3b;--down:#c0342b;--font:sans-serif}${css}</style>${FILMS.map((f) => `<div style="white-space:nowrap">${[0.12, 0.35, 0.55, 0.75, 1].map((u) => renderToStaticMarkup(<svg viewBox="0 0 360 250">{f.draw(f.secs * u, f.knob.start)}</svg>)).join("")}</div>`).join("")}`); });
});
