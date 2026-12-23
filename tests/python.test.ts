import { describe, expect, it } from "vitest";
import { loadMicroPython } from "@micropython/micropython-webassembly-pyscript/micropython.mjs";
import { fileURLToPath } from "node:url";
import { CHALLENGES } from "../src/code/challenges";
import { SETUP, kindly, probe } from "../src/code/harness";
import { TRACKS } from "../src/tracks";
const url = fileURLToPath(new URL("../node_modules/@micropython/micropython-webassembly-pyscript/micropython-ulab.wasm", import.meta.url));
async function run(code: string, tests: [string, string][], feed: string[] = []) { let out = ""; const py = await loadMicroPython({ url, stdout: (s) => { out += `${s}\n`; }, linebuffer: true, heapsize: 16 << 20 }); py.runPython(SETUP); py.globals.set("_raw", feed.join("\n")); py.runPython("_feed = _raw.split('\\n') if _raw else []"); py.runPython(code); return { out, marks: tests.map(([c, w]) => { py.runPython(probe(c, w)); return JSON.parse(py.globals.get("_json") as string) as [boolean, string, string, string]; }) }; }
const fails = async (code: string) => { try { await run(code, []); return { text: "", line: null }; } catch (e) { return kindly((e as Error).message, code); } };

describe("python challenges", () => {
  it.each(CHALLENGES.map((c) => [c.id, c] as const))("%s: the answer passes and the starter doesn't", async (_, c) => {
    const feed = c.id === "p4" ? ["500", "120"] : [], good = await run(c.answer, c.tests, feed); expect(good.marks.map((m) => m[0]), JSON.stringify(good.marks)).toEqual(c.tests.map(() => true));
    let ok = false; try { ok = (await run(c.start, c.tests, feed)).marks.every((m) => m[0]); } catch { /* an unfinished program may not run at all */ } expect(ok).toBe(false);
  });
  it("point at real lessons", () => { const s = new Set(TRACKS.flatMap((t) => t.skills.map((x) => x.id))); for (const c of CHALLENGES) expect(s.has(c.skill), c.skill).toBe(true); expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length); });
});
describe("mistakes", () => {
  it("come back in plain words with the line", async () => { expect(await fails("x = (1\ny = 2\n")).toMatchObject({ text: expect.stringContaining("bracket") }); expect((await fails("a = 1\nprint(b)\n")).text).toContain("\"b\" doesn't exist"); expect((await fails("a = 1\nprint(b)\n")).line).toBe(2); expect((await fails("1/0")).text).toContain("zero"); expect((await fails("[1][5]")).text).toContain("isn't in the list"); expect((await fails("def f():\nreturn 1\n")).text).toContain("four spaces"); expect((await fails("input()")).text).toContain("input box"); });
  it("prints, reads input and has numpy and prices", async () => { const r = await run("import numpy as np\nfrom market import prices\nname = input('Name? ')\nprint('hi', name, len(prices), float(np.mean(np.array([1,2,3]))))", [], ["Maya"]); expect(r.out).toBe("Name? Maya\nhi Maya 20 2.0\n"); });
});
