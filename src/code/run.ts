import { kindly, type Oops } from "./harness";
import type { Step } from "./trace";
export interface Ask { code: string; inputs: string[]; tests: [string, string][]; /** Keeps a note of every line as it runs. */ trace?: boolean; }
export interface Mark { call: string; ok: boolean; mine: string; theirs: string; err: string; }
/** A chart the learner's code asked for. */
export interface Pic { kind: "line" | "bars"; lines: (number | null)[][]; labels: string[]; /** Only the first 400 points are drawn. */ cut: boolean; }
export type Told = { t: "ready" } | { t: "out"; text: string } | { t: "step"; step: Step } | { t: "more" } | { t: "pic"; pic: Pic } | { t: "main" } | { t: "done"; tests: Mark[] } | { t: "fail"; raw: string };
export interface Ran { out: string; /** What the program itself printed, before any marking. */ main: string; tests: Mark[]; error: Oops | null; steps: Step[]; /** It ran for more steps than were kept. */ more: boolean; pics: Pic[]; }
/** Gathers what a run says into one result. */
export function gather(code: string) { const r: Ran = { out: "", main: "", tests: [], error: null, steps: [], more: false, pics: [] }; let main = true; return { r, /** True once the run is over. */ take: (m: Told): boolean => { if (m.t === "out") { r.out += m.text; if (main) r.main = r.out; } else if (m.t === "step") r.steps.push(m.step); else if (m.t === "more") r.more = true; else if (m.t === "pic") r.pics.push(m.pic); else if (m.t === "main") main = false; else if (m.t === "done") { r.tests = m.tests; return true; } else if (m.t === "fail") { r.error = kindly(m.raw, code); return true; } return false; } }; }
const LIMIT = 6000, start = () => new Worker(new URL("./py.worker.ts", import.meta.url), { type: "module" });
let spare: Worker | null = null, keep = 0;
const refill = () => { if (keep > 0 && !spare) { spare = start(); spare.onerror = () => { spare = null; }; spare.postMessage("warm"); } };
/** Keeps one Python ready while a screen is open, so pressing Run feels instant. Call what it returns to let go. */
export function warmPython(): () => void { let on = true; keep++; refill(); return () => { if (!on) return; on = false; if (--keep <= 0) { spare?.terminate(); spare = null; } }; }
/** Runs one program from start to finish and always comes back, even if the program doesn't. */
export function runPython(a: Ask, onText: (t: string) => void = () => {}): { result: Promise<Ran>; stop: () => void } {
  let stop = () => {}; const result = new Promise<Ran>((done) => {
    const w = spare ?? start(), g = gather(a.code); spare = null; let clock: ReturnType<typeof setTimeout> | undefined; const end = (text?: string) => { clearTimeout(clock); w.terminate(); refill(); done(text ? { ...g.r, tests: [], error: { text, line: null } } : g.r); };
    stop = () => end("Stopped."); clock = setTimeout(() => end("Python didn't load. Check your connection and try again."), 25_000);
    w.onerror = () => end("Python didn't start on this device.");
    w.onmessage = ({ data: m }: MessageEvent<Told>) => { if (m.t === "ready") { clearTimeout(clock); clock = setTimeout(() => end("That ran for 6 seconds without finishing. Look for a loop that never ends."), LIMIT); } else if (g.take(m)) end(); else if (m.t === "out") onText(g.r.out); };
    w.postMessage(a);
  }); return { result, stop: () => stop() };
}
