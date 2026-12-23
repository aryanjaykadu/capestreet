import { describe, expect, it } from "vitest";
import { LINES, TASKS, handsFor } from "../src/tracks/hands";
import { TRACKS, buildLevel } from "../src/tracks";
import { calc, parse } from "../src/alpha/lang";
import { rightFormula } from "../src/code/Formula";
import { answerText, grade, isReady } from "../src/components/Exercises";
import { challengeById } from "../src/code/challenges";
import { missionById } from "../src/alpha/missions";
const skills = new Set(TRACKS.flatMap((t) => t.skills.map((s) => s.id)));
describe("formula cards", () => {
  it.each(Object.entries(LINES))("%s works on its own example and rejects a slip", (id, lines) => {
    expect(skills.has(id)).toBe(true); for (const [level, q, vars, a, , why] of lines) { const ex = handsFor(id, level)[0]; if (ex?.t !== "formula") throw new Error("missing"); const eg = Object.fromEntries(vars.map(([n, , v]) => [n, v])), v = calc(parse(a), eg); expect(Number.isFinite(v), `${id} ${a}`).toBe(true); for (const [n, , x] of vars) { expect(a, `${id} uses ${n}`).toMatch(new RegExp(`\\b${n}\\b`)); expect(Number.isFinite(x), `${id} ${n}`).toBe(true); } expect(q.length).toBeLessThan(90); expect(why.length).toBeGreaterThan(8); expect(grade(ex, a)).toBe(true); expect(isReady(ex, a)).toBe(true); expect(answerText(ex)).not.toContain("*"); expect(rightFormula(ex, `(${a}) + 1`)).toBe(false); expect(rightFormula(ex, "")).toBe(false); expect(rightFormula(ex, `${a} +`)).toBe(false); expect(rightFormula(ex, String(v))).toBe(vars.length === 0); }
  });
});
describe("code in lessons", () => {
  it("points at real tasks, early as well as late", () => { const at: number[] = []; for (const [id, list] of Object.entries(TASKS)) { expect(skills.has(id), id).toBe(true); expect(new Set(list.map((t) => t[0])).size).toBe(list.length); for (const [lv, lang, task] of list) { at.push(lv); expect(lang === "py" ? challengeById(task) : missionById(task), task).toBeTruthy(); } } for (const l of Object.values(LINES)) at.push(...l.map((x) => x[0])); expect(at.filter((x) => x <= 5).length).toBeGreaterThan(30); expect(at.filter((x) => x >= 12).length).toBeGreaterThan(12); });
  it("comes after the questions and before the game, so older saved mistakes still match", () => { const l = buildLevel("money.compound", 10); expect(l.ex.slice(0, 7).every((e) => e.t !== "code" && e.t !== "formula" && e.t !== "play")).toBe(true); expect(l.ex.at(-2)).toMatchObject({ t: "code", id: "p5" }); });
  it("a skipped task is never wrong or right enough to pass", () => { const ex = handsFor("money.compound", 10)[0]; expect(grade(ex, { score: 0, note: "" })).toBe(false); expect(grade(ex, { score: 1, note: "" })).toBe(true); expect(isReady(ex, null)).toBe(false); });
});
