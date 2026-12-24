import { describe, expect, it } from "vitest";
import { LINES, PICS, pairs } from "../src/components/Pic";
import { answerText, stepsOf } from "../src/components/Exercises";
import { UNITS, type Exercise } from "../src/data/course";
import { findLesson } from "../src/mind/review";
import { SKILLS, TRACKS, buildLevel } from "../src/tracks";
import { EASY } from "../src/tracks/easy";
import { isGentle } from "../src/tracks/gentle";
import { effort } from "../src/tracks/effort";
import { guide, nudge, wordsIn, workedFor } from "../src/tracks/guide";

const skills = TRACKS.flatMap((t) => t.skills.map((s) => s.id)), early = skills.flatMap((s) => [1, 2, 3, 4, 5, 6].map((l) => `${s}:${l}`)), tower = UNITS.flatMap((u) => u.lessons.map((l) => l.id));

describe("the picture stories", () => {
  it("cover every topic with three pictures and two warm-up questions", () => {
    expect(Object.keys(EASY).sort()).toEqual([...skills].sort());
    for (const [id, e] of Object.entries(EASY)) { expect(e.steps, id).toHaveLength(3); expect(e.ask, id).toHaveLength(2); }
  });
  it("use short, plain sentences", () => {
    for (const [id, e] of Object.entries(EASY)) for (const [text] of e.steps) { expect(text.split(" ").length, `${id}: ${text}`).toBeLessThanOrEqual(17); expect(text, id).not.toMatch(/[—–;]|\p{Extended_Pictographic}/u); expect(text, id).toMatch(/[.!?"]$/); }
  });
  it("only ask for pictures that can be drawn", () => {
    for (const [id, e] of Object.entries(EASY)) for (const [, pic] of e.steps) {
      const [kind] = pic.split(" "), of = pic.slice(kind.length + 1); expect(PICS as readonly string[], id).toContain(kind);
      if (kind === "line") expect(LINES, `${id} ${of}`).toHaveProperty(of);
      if (kind === "bar") { const p = pairs(of); expect(p.length, id).toBeGreaterThan(1); for (const [label, value, n] of p) { expect(label && value, `${id}: ${of}`).toBeTruthy(); expect(Number.isFinite(n), id).toBe(true); } }
      if (kind === "split") { const all = pairs(of.slice(of.indexOf(": ") + 2)), total = Number(of.slice(0, of.indexOf(": ")).replace(/[^\d.]/g, "")); expect(all.reduce((a, x) => a + x[2], 0), `${id}: ${of}`).toBe(total); }
      if (kind === "pie" || kind === "dots") { const [a, b] = of.split(/[/ ]/).map(Number); expect(kind === "pie" ? a <= b : b <= a, `${id}: ${of}`).toBe(true); }
      if (kind === "scale") expect(of, id).toMatch(/ [<=>] /); if (kind === "swap") expect(of.split(" -> "), id).toHaveLength(2); if (kind === "candle") { const [o, h, l, c] = of.split(" ").map(Number); expect(h >= Math.max(o, c) && l <= Math.min(o, c), id).toBe(true); }
    }
  });
  it("have one right answer and always say why", () => { for (const [id, e] of Object.entries(EASY)) for (const a of e.ask) { expect(a.wrong.length, `${id}: ${a.q}`).toBeGreaterThan(0); expect(new Set([a.right, ...a.wrong]).size).toBe(a.wrong.length + 1); expect(a.why.length, id).toBeGreaterThan(8); expect(a.q, id).toMatch(/\?$/); } });
});

describe("gentle lessons", () => {
  const right = (e: Exercise) => (e.t === "pick" ? e.a >= 0 && e.a < e.opts.length && new Set(e.opts).size === e.opts.length : true);
  it("start with the story, stay short, and never ask a broken question", () => {
    for (const id of [...early, ...tower]) { const g = guide(findLesson(id)!); expect(g.length, id).toBeLessThanOrEqual(14); expect(g.every((s) => right(s.ex)), id).toBe(true); if (id.endsWith(":1") || tower.includes(id)) { const f = g[0].ex; expect(f.t === "teach" && f.prime?.k, id).toBe("show"); expect(g[1].ex.t).toBe("pick"); } }
  });
  it("explain a word before a question uses it", () => {
    for (const s of skills) { const met = new Set<string>(); for (let l = 1; l <= 5; l++) for (const { ex } of guide(findLesson(`${s}:${l}`)!)) { if (ex.t === "teach") { if (ex.prime?.k === "words") ex.prime.words.forEach(([w]) => met.add(w)); continue; } if (ex.t === "pick" && EASY[s].ask.some((a) => a.q === ex.q)) continue; for (const [w] of wordsIn(s, ex)) expect(met.has(w), `${s}:${l} uses "${w}" first`).toBe(true); } }
  });
  it("show a sum worked out before asking for one", () => {
    let shown = 0; for (const id of early.filter((x) => /:[1-5]$/.test(x))) { const g = guide(findLesson(id)!), at = g.findIndex((s) => s.ex.t === "teach" && s.ex.prime?.k === "watch"), first = g.findIndex((s) => s.i !== null && (s.ex.t === "pick" || s.ex.t === "num") && /\d/.test(s.ex.q) && !!workedFor(s.ex)); if (first >= 0) { expect(at >= 0 && at < first, id).toBe(true); shown++; const w = g[at].ex; if (w.t === "teach" && w.prime?.k === "watch") { expect(w.prime.q).not.toBe((g[first].ex as { q: string }).q); expect(w.prime.lines.length).toBeGreaterThan(0); expect(stepsOf(w)).toBe(w.prime.lines.length + 1); } } } expect(shown).toBeGreaterThan(300);
  });
  it("offer three answers and no typing in the first three levels, and rounder numbers", () => {
    let before = 0, after = 0; for (const id of early.filter((x) => /:[1-3]$/.test(x))) { const l = findLesson(id)!; for (const { ex, i } of guide(l)) { if (ex.t === "pick") expect(ex.opts.length, id).toBeLessThanOrEqual(3); if (i !== null) { before += effort(l.ex[i]); after += effort(ex); } } } expect(after).toBeLessThan(before * 0.8);
  });
  it("keep saved mistakes pointing at the same kind of question", () => { for (const id of early) { const l = findLesson(id)!; for (const { ex, i } of guide(l)) if (i !== null) expect(ex.t, id).toBe(l.ex[i].t); } });
  it("give hints that never contain the answer", () => {
    for (const id of [...early, ...tower]) for (const { ex } of guide(findLesson(id)!)) { if (ex.t === "teach" || ex.t === "play" || ex.t === "code") continue; const h = nudge(ex, id); expect(h, id).not.toMatch(/NaN|undefined/); if (ex.t === "num") expect(h.includes(` ${answerText(ex)}.`), `${id}: ${h}`).toBe(false); }
  });
  it("cost no hearts early on", () => { expect(isGentle("stocks.pe:1")).toBe(true); expect(isGentle("stocks.pe:3")).toBe(true); expect(isGentle("stocks.pe:4")).toBe(false); expect(isGentle("u1l1")).toBe(true); expect(isGentle("u2l1")).toBe(false); });
  it("still leave level 6 and up as they were", () => { const l = buildLevel("stocks.pe", 9), g = guide(l).filter((s) => s.i !== null); expect(g.map((s) => s.ex)).toEqual(l.ex); expect(SKILLS.size).toBe(skills.length); });
});
