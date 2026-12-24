import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadMicroPython } from "@micropython/micropython-webassembly-pyscript/micropython.mjs";
import { fileURLToPath } from "node:url";
import { perform, pipe } from "../src/code/engine";
import { gather, type Ask, type Ran, type Told } from "../src/code/run";
import { plan, short } from "../src/code/chart";
import { apart, kindly, meant } from "../src/code/explain";
import { inText, nextPad, pairPy, putSnippet, SNIPPETS, insertPy } from "../src/code/pyedit";
import { scan } from "../src/code/scan";
import { useCode, winStep } from "../src/code/store";
import { MOST, changed, instrument, looking, quizzes, tell } from "../src/code/trace";
import { after, countDone, ids, isOpen, nextStep } from "../src/code/path/progress";
import { Chart, ListBars } from "../src/code/Pics";
import { CodeBox } from "../src/code/CodeBox";
import { CodePath, CodePathCard, StepCard } from "../src/code/path/CodePath";
import { Watch } from "../src/code/Watch";
import { useGame } from "../src/store";
vi.mock("react-dom", async (real) => ({ ...(await real<typeof import("react-dom")>()), createPortal: (x: ReactNode) => x }));
import { CHAPTERS, STEPS } from "../src/code/path/steps";
import { answerOf, askFor, codeOf, judge, startOf, type Work } from "../src/code/path/judge";
const url = fileURLToPath(new URL("../node_modules/@micropython/micropython-webassembly-pyscript/micropython-ulab.wasm", import.meta.url));
/** The same steps the worker takes, without the worker. */
async function run(a: Partial<Ask> & { code: string }): Promise<Ran> { const g = gather(a.code), tell = (m: Told) => void g.take(m), p = pipe(tell), py = await loadMicroPython({ url, stdout: p.hear, stderr: p.hear, linebuffer: true, heapsize: 16 << 20 }); perform(py, { inputs: [], tests: [], ...a }, p, tell); return g.r; }

describe("the Python path", () => {
  it("has 40 to 60 steps with their own names", () => { expect(STEPS.length).toBeGreaterThanOrEqual(40); expect(STEPS.length).toBeLessThanOrEqual(60); expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length); for (const c of CHAPTERS) { expect(new Set(c.steps.map((s) => s.kind)).size, c.id).toBeGreaterThan(2); expect(c.steps[c.steps.length - 1].kind).toBe("write"); } });
  it.each(STEPS.map((s) => [s.id, s] as const))("%s: the answer passes and the start doesn't", async (_, s) => {
    const try_ = async (w: Work) => { const r = await run(askFor(s, w)); return { r, j: judge(s, w, r) }; };
    const good = await try_(answerOf(s)); if (process.env.SHOW) console.log(s.id, JSON.stringify(good.r.main), good.r.pics.length, s.kind === "trace" ? JSON.stringify(quizzes(good.r.steps, s.watch)) : ""); expect(good.r.error, JSON.stringify(good.r.error)).toBeNull(); expect(good.j.ok, JSON.stringify([good.j, good.r.main])).toBe(true);
    if (s.kind === "trace") { const q = quizzes(good.r.steps, s.watch); expect(q.length).toBeGreaterThan(1); for (const x of q) { expect(x.options).toHaveLength(3); expect(new Set(x.options.map(Number)).size).toBe(3); expect(x.options.filter((o) => o === x.right)).toHaveLength(1); } return; }
    expect((await try_(startOf(s))).j.ok).toBe(false);
    const others = s.kind === "predict" ? s.options.map((_, i) => i) : s.kind === "blank" ? s.chips.map((_, i) => i) : []; for (const i of others) if (i !== answerOf(s)) expect((await try_(i)).j.ok, `choice ${i}`).toBe(false);
    if (s.kind === "tweak") { const k = s.knob; for (const v of [k.from, k.win]) expect((v - k.min) % k.step).toBe(0); expect(k.win).toBeLessThanOrEqual(k.max); const wins: number[] = []; for (let v = k.min; v <= k.max; v += k.step) if ((await try_(v)).j.ok) wins.push(v); if (process.env.SHOW) console.log("  wins", wins); expect(wins).toContain(k.win); expect(wins).not.toContain(k.from); }
    if (s.kind === "order") expect([...s.mix].sort((a, b) => a - b)).toEqual(s.lines.map((_, i) => i));
  });
  it("runs the same with and without watching", async () => { for (const s of STEPS) { const w = answerOf(s), a = await run(askFor(s, w)), b = await run(askFor(s, w, true)); expect(b.error, s.id).toBeNull(); expect(b.main, s.id).toBe(a.main); expect(b.tests, s.id).toEqual(a.tests); expect(b.pics, s.id).toEqual(a.pics); expect(b.steps.length, s.id).toBeGreaterThan(0); const n = codeOf(s, w).split("\n").length; for (const x of b.steps) { expect(x.line).toBeGreaterThan(0); expect(x.line).toBeLessThanOrEqual(n); } } });
});

const L = (...l: string[]) => l.join("\n");
describe("watching a run", () => {
  const code = L("def total(xs):", "    t = 0", "    for x in xs:", "        if x > 1:", "            t = t + x", "        else:", "            t = t + 0", "    return t", "", "nums = [1, 2, 3]", "ans = total(nums)", 'print("got", ans)');
  it("notes each line, the boxes and what was printed", async () => {
    const r = await run({ code, trace: true }), s = r.steps; expect(r.error).toBeNull(); expect(r.out).toBe("got 5\n"); expect(s[0]).toMatchObject({ line: 1, kind: "learn" }); expect(s.map((x) => x.line)).toEqual([1, 10, 1, 2, 3, 4, 6, 7, 3, 4, 5, 3, 4, 5, 8, 11, 12]);
    expect(s[2]).toMatchObject({ kind: "call", fn: "total" }); expect(s[s.length - 1].boxes.map((b) => [b.name, b.show])).toEqual([["nums", "[1, 2, 3]"], ["ans", "5"]]); expect(s[s.length - 1].out).toBe(6); expect(s[s.length - 2].out).toBe(0);
    expect(looking(s, 9, code)).toEqual({ xs: 1 }); expect(changed(s, 10)).toEqual(["t"]); expect(tell(s, 10, code)).toBe("t went from 0 to 2."); for (let i = 0; i < s.length; i++) expect(tell(s, i, code)).toMatch(/\.$/);
  });
  it("follows prices[i] too", async () => { const c = L("prices = [5, 6, 7]", "for i in range(3):", "    p = prices[i]"), r = await run({ code: c, trace: true }); expect(looking(r.steps, r.steps.length - 1, c)).toEqual({ prices: 2 }); });
  it("stops taking notes after a while but lets the program finish", async () => { const r = await run({ code: "n = 0\nfor i in range(5000):\n    n = n + 1\nprint(n)", trace: true }); expect(r.steps).toHaveLength(MOST); expect(r.more).toBe(true); expect(r.main).toBe("5000\n"); });
  it("handles awkward code the same way as a plain run", async () => {
    for (const c of ["x = 1; y = 2\nif x: print(y)\nelse: print(0)", 'a = """one\n  two:\n"""\nprint(a)', "a = [1,\n  2]  # note: here\nprint(sum(a))", "class A:\n    n = 1\n    def go(self, k=2, *r):\n        return self.n + k\nprint(A().go())", "try:\n    1/0\nexcept ZeroDivisionError as e:\n    print('no')\nfinally:\n    print('end')", "c = 0\ndef up():\n    global c\n    c += 1\nup()\nprint(c)", "while True:\n    break\nprint(1)", "f = lambda a: a + 1\nprint(f(1), [q for q in range(3)])", "max = 5\nlen = 2\nprint(max + len)", "print('a', end='')", "def g():\n    for k in range(2):\n        yield k\nprint(list(g()))", "def deep(n):\n    if n == 0:\n        return 0\n    return deep(n - 1)\nprint(deep(5))", "# only a note", "", "x = float('inf')\nprint(x)"]) { const a = await run({ code: c }), b = await run({ code: c, trace: true }); expect(b.error, c).toEqual(a.error); expect(b.out, c).toBe(a.out); }
  });
  it("keeps the learner's own line numbers when something breaks", async () => { const c = L("a = [1, 2]", "for i in range(3):", "    print(a[i])"), r = await run({ code: c, trace: true }); expect(r.error).toMatchObject({ line: 3 }); expect(r.main).toBe("1\n2\n"); expect(r.steps.length).toBeGreaterThan(3); expect((await run({ code: "a = 1\nif a\n    a = 2", trace: true })).error).toMatchObject({ line: 2, fix: "if a:" }); });
  it("gives up quietly on code it can't follow", () => { expect(instrument("x = (1")).toBeNull(); expect(instrument('x = "a')).toBeNull(); expect(instrument("")).toBeNull(); expect(scan("a = 1 # b").rows).toEqual([{ from: 1, to: 1, pad: "", text: "a = 1" }]); });
});
describe("pictures from code", () => {
  it("come from plot, with gaps, bars and labels", async () => { const r = await run({ code: 'plot([1, None, 3], (4, 5))\nplot([1, -2], kind="bars", labels=["a", "b"])' }); expect(r.error).toBeNull(); expect(r.out).toBe(""); expect(r.pics).toEqual([{ kind: "line", lines: [[1, null, 3], [4, 5]], labels: [], cut: false }, { kind: "bars", lines: [[1, -2]], labels: ["a", "b"], cut: false }]); });
  it("say what's wrong, on the right line, and never flood the page", async () => { for (const [c, w] of [["a = 1\nplot(5)", "list of numbers"], ["a = 1\nplot(['x'])", "only draw numbers"], ["a = 1\nplot([])", "empty"], ["a = 1\nplot()", "list of numbers"]]) { const r = await run({ code: c }); expect(r.error?.text, c).toContain(w); expect(r.error?.line, c).toBe(2); } const r = await run({ code: "for i in range(50):\n    plot(list(range(1000)))" }); expect(r.pics).toHaveLength(6); expect(r.pics[0].cut).toBe(true); expect(r.pics[0].lines[0]).toHaveLength(400); });
  it("have a plan for odd shapes", () => { expect(plan({ kind: "line", lines: [[]] }).high).toBeNull(); expect(plan({ kind: "line", lines: [[null]] }).runs).toEqual([]); const one = plan({ kind: "line", lines: [[5]] }); expect(one.runs[0][0]).toHaveLength(1); expect(Number.isFinite(one.high!.y)).toBe(true); expect(plan({ kind: "line", lines: [[1, null, 2, 3]] }).runs[0].map((r) => r.length)).toEqual([1, 2]); const b = plan({ kind: "bars", lines: [[2, -1]] }); expect(b.bars[0].y + b.bars[0].h).toBeCloseTo(b.zero!); expect(b.bars[1].y).toBeCloseTo(b.zero!); expect(short(-1234.5)).toBe("−1,235"); expect(short(0.05)).toBe("0.05"); });
});
describe("mistakes in plain words", () => {
  const say = async (code: string) => (await run({ code })).error!;
  it.each([
    ["for x in [1]\n    print(x)", 1, "colon", "for x in [1]:"], ["if 1 = 1:\n    print(1)", 1, "use two", "if 1 == 1:"], ["a = 1\nif a = 1\n    print(1)", 2, "colon", "if a == 1:"], ["for a in [1]:\nprint(a)", 2, "four spaces", "    print(a)"], ["x = 1\n  y = 2", 2, "don't line up", "y = 2"], ["for a in [1]:\n    b = 1\n  c = 2", 3, "don't line up", undefined], ["a = 1\nx = [1, 2\nb = 3", 2, "bracket", undefined], ['print("hi)', 1, "quote", undefined], ["print 5", 1, "brackets", "print(5)"], ["print(“hi”)", 1, "curly", 'print("hi")'],
    ["prices = [1]\nprint(prcies)", 2, "Did you mean prices?", "print(prices)"], ["Print(5)", 1, "Did you mean print?", "print(5)"], ["print(b)\nb = 1", 1, "line 2", undefined], ["print('a' + 1)", 1, "add text and a number", undefined], ["def f():\n    pass\nf() + 1", 3, "None", undefined], ["1 / 0", 1, "divided by zero", undefined], ["a = [1]\na[1]", 2, "isn't in the list", undefined], ["float('price')", 1, "read as a number", undefined], ["def f(a):\n    return a\nf()", 3, "wants 1 thing", undefined], ["for i in 5:\n    pass", 1, "range(", undefined], ["import pandas", 1, "pandas", undefined], ["x = 1\nx.append(2)", 2, "has no .append", undefined], ["else:\n    1", 1, "belongs to an if", undefined], ["def f():\n    print(q)\n    q = 1\nf()", 2, "before it has a value", undefined], ["return 1", 1, "inside a function", undefined],
  ] as [string, number, string, string | undefined][])("%j", async (code, line, text, fix) => { const e = await say(code); expect(e.text).toContain(text); expect(e.line).toBe(line); expect(e.fix).toBe(fix); expect(e.raw).toContain("Error"); expect(e.text).not.toMatch(/[—–]/); });
  it("copes with nothing and nonsense", () => { expect(kindly("").text).toBe("Something went wrong."); expect(kindly("boom", "x").text).toContain("boom"); expect(apart("prnit", "print")).toBe(1); expect(meant("b", "a = 1")).toBeNull(); });
});
describe("typing help", () => {
  const type = (text: string, c: string) => { const at = text.indexOf("|"), was = text.replace("|", ""), now = was.slice(0, at) + c + was.slice(at), e = pairPy(was, now, at + 1); return e ? `${e.text.slice(0, e.caret)}|${e.text.slice(e.caret)}` : null; };
  it("closes brackets and quotes, and steps over them", () => { expect(type("print|", "(")).toBe("print(|)"); expect(type("a = |", "[")).toBe("a = [|]"); expect(type("print(|)", ")")).toBe("print()|"); expect(type("print(|)", '"')).toBe('print("|")'); expect(type('print("a|")', '"')).toBe('print("a"|)'); expect(type("|abc", "(")).toBeNull(); expect(type('"it|"', "'")).toBeNull(); expect(type("# hi |", "(")).toBeNull(); expect(type("print(|)", "“")).toBe('print("|")'); });
  it("moves new lines in, and else back out", () => { expect(type("for x in y:|", "\n")).toBe("for x in y:\n    |"); expect(type("    a = 1|", "\n")).toBe("    a = 1\n    |"); expect(type("    return 1|", "\n")).toBeNull(); expect(type("a|", "\n")).toBeNull(); expect(type("if a:\n    b\n    else|", ":")).toBe("if a:\n    b\nelse:|"); expect(type("if a:\n    if b:\n        c\n    else|", ":")).toBeNull(); expect(nextPad('x = "a:"')).toBe(0); expect(inText('a = "b')).toBe(true); });
  it("takes an empty pair away together", () => { expect(pairPy("f()", "f)", 1)).toEqual({ text: "f", caret: 1 }); expect(pairPy("f(a)", "fa)", 1)).toBeNull(); expect(pairPy("abc", "abXYc", 4)).toBeNull(); });
  it("drops in snippets at the right depth", () => { const put = (name: string, t: string) => { const at = t.indexOf("|"), e = putSnippet(t.replace("|", ""), at, SNIPPETS.find((s) => s.show === name)!.put); return `${e.text.slice(0, e.caret)}|${e.text.slice(e.caret)}`; }; expect(put("for", "|")).toBe("for x in |:\n    "); expect(put("if", "for x in y:\n    |")).toBe("for x in y:\n    if |:\n        "); expect(put("if", "for x in y:|")).toBe("for x in y:\n    if |:\n        "); expect(put("else", "if a:\n    b|")).toBe("if a:\n    b\nelse:\n    |"); expect(put("else", "if a:\n    b\n    |")).toBe("if a:\n    b\nelse:\n    |"); expect(put("append", "a|")).toBe("a.append(|)"); expect(insertPy("abc", 0, 3, "(")).toEqual({ text: "(abc)", caret: 5 }); });
});
describe("progress", () => {
  beforeEach(() => useCode.setState({ path: {} }));
  it("pays each step once, less when the answer was shown, and a bonus for the chapter", () => { const c = CHAPTERS[0], xp = () => useGame.getState().xp, was = xp(); expect(winStep(c.steps[0].id, true, ids(c))).toEqual({ xp: 6, cheddar: 4, chapter: false }); expect(winStep(c.steps[0].id, true, ids(c))).toBeNull(); expect(winStep(c.steps[1].id, false, ids(c))).toMatchObject({ xp: 3 }); for (const s of c.steps.slice(2, -1)) winStep(s.id, true, ids(c)); expect(winStep(c.steps[c.steps.length - 1].id, true, ids(c))).toEqual({ xp: 26, cheddar: 14, chapter: true }); expect(xp() - was).toBe(6 + 3 + 6 * (c.steps.length - 3) + 26); });
  it("opens one step at a time, but any chapter", () => { const [a, b] = CHAPTERS; expect(isOpen({}, a.steps[0].id)).toBe(true); expect(isOpen({}, a.steps[1].id)).toBe(false); expect(isOpen({}, b.steps[0].id)).toBe(true); expect(isOpen({ [a.steps[0].id]: 1 }, a.steps[1].id)).toBe(true); expect(isOpen({}, "nope")).toBe(false); expect(nextStep({})).toBe(STEPS[0]); expect(countDone({ gone: 1 })).toBe(0); expect(after(STEPS[STEPS.length - 1].id)).toBeUndefined(); expect(after(a.steps[a.steps.length - 1].id)).toBe(b.steps[0]); });
  it("only says things in the house style", () => { for (const s of STEPS) for (const t of [s.name, s.say, s.hint, s.learn]) { expect(t, s.id).not.toMatch(/[—–]|guaranteed|easy money/i); expect(t.split("`").length % 2, `${s.id}: ${t}`).toBe(1); } });
});
describe("screens", () => {
  it("draw without falling over", async () => {
    Object.assign(globalThis, { innerWidth: 360, innerHeight: 740, document: { body: {} } }); const r = await run({ code: "prices = [3, 5, 4]\nfor p in prices:\n    print(p)\nplot(prices)", trace: true }), seen = html(h(Watch, { code: "prices = [3, 5, 4]\nfor p in prices:\n    print(p)\nplot(prices)", steps: r.steps, out: r.out })); expect(seen).toContain("wt-bars"); expect(html(h(Watch, { code: "", steps: [], out: "" }))).toContain("nothing to step through"); expect(html(h(Chart, { pic: r.pics[0] }))).toContain("highest 5, lowest 3"); expect(html(h(ListBars, { box: r.steps[0].boxes[0], at: 1 }))).toContain('class="on"');
    expect(html(h(CodeBox, { value: "a", onChange: () => {}, lang: "py", label: "x", smart: true, snippets: SNIPPETS }))).toContain("Pieces of code"); expect(html(h(CodeBox, { value: "a", onChange: () => {}, lang: "py", label: "x" }))).not.toContain("Undo");
    expect(html(h(CodePathCard, { onOpen: () => {} }))).toContain("Python for money"); const map = html(h(CodePath, { onClose: () => {} })); for (const c of CHAPTERS) expect(map).toContain(c.name);
    for (const s of STEPS) { const page = html(h(StepCard, { step: s, onNext: () => {}, onMap: () => {} })); expect(page, s.id).toContain("<h1"); expect(page, s.id).toContain("Hint"); expect(page, s.id).not.toContain("undefined"); }
  });
});
