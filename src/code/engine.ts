import type { Py } from "@micropython/micropython-webassembly-pyscript/micropython.mjs";
import { SETUP, probe } from "./harness";
import { MOST, instrument, readStep, unmap } from "./trace";
import type { Ask, Pic, Told } from "./run";

/** One whole run, from setup to marking. The worker uses it in the browser, and the tests use the very same code. */
const MARK = /[\u0001\u0002\u0003]/;
/** Sorts what Python prints into words for the screen, notes about steps, and pictures. */
export function pipe(tell: (m: Told) => void) {
  let out = "", code = "", over = false; const text = (s: string) => { if (s && out.length < 20_000) { out += s; tell({ t: "out", text: s }); } };
  return { hear: (s: string) => { const at = s.search(MARK); if (at < 0) { text(`${s}\n`); return; } text(s.slice(0, at)); const body = s.slice(at + 1); if (over || s[at] === "\u0003") return; if (s[at] === "\u0002") { try { tell({ t: "pic", pic: JSON.parse(body) as Pic }); } catch { /* a line that only looked like a picture */ } return; } const st = readStep(body, code, out.length); if (st === "more") tell({ t: "more" }); else if (st) tell({ t: "step", step: st }); }, follow: (c: string) => { code = c; }, end: () => { over = true; } };
}
export function perform(py: Py, data: Ask, p: ReturnType<typeof pipe>, tell: (m: Told) => void) {
  // An unfinished line, like print("a", end=""), only comes out once something ends it.
  const flush = () => { try { py.runPython("_lib['say']('\\x03')"); } catch { /* nothing left to show */ } };
  try {
    py.runPython(SETUP); py.globals.set("_raw", data.inputs.join("\n")); py.runPython("_feed = _raw.split('\\n') if _raw else []"); p.follow(data.code);
    const noted = data.trace ? instrument(data.code) : null; let plain = !noted;
    if (noted) { py.runPython(`_watch(${MOST})`); try { py.runPython(noted.code); } catch (e) { const raw = String((e as Error).message ?? e); if (/\n(Syntax|Indentation)Error/.test(raw) && !/in <module>/.test(raw)) plain = true; else throw new Error(unmap(raw, noted.map)); } }
    if (plain) py.runPython(data.code);
    flush(); p.end(); tell({ t: "main" }); const got: Told & { t: "done" } = { t: "done", tests: [] };
    for (const [call, want] of data.tests) { py.runPython(probe(call, want)); const [ok, mine, theirs, err] = JSON.parse(py.globals.get("_json") as string) as [boolean, string, string, string]; got.tests.push({ call, ok, mine, theirs, err }); } flush(); tell(got);
  } catch (e) { flush(); tell({ t: "fail", raw: String((e as Error).message ?? e) }); }
}
