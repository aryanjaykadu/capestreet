import { kindly } from "./harness";
export interface Ask { code: string; inputs: string[]; tests: [string, string][]; }
export interface Mark { call: string; ok: boolean; mine: string; theirs: string; err: string; }
export type Told = { t: "ready" } | { t: "out"; text: string } | { t: "done"; tests: Mark[] } | { t: "fail"; raw: string };
export interface Ran { out: string; tests: Mark[]; error: { text: string; line: number | null } | null; }
const LIMIT = 6000;
/** Runs one program from start to finish and always comes back, even if the program doesn't. */
export function runPython(a: Ask, onText: (t: string) => void = () => {}): { result: Promise<Ran>; stop: () => void } {
  let stop = () => {}; const result = new Promise<Ran>((done) => {
    const w = new Worker(new URL("./py.worker.ts", import.meta.url), { type: "module" }); let out = "", clock: ReturnType<typeof setTimeout> | undefined; const end = (r: Omit<Ran, "out">) => { clearTimeout(clock); w.terminate(); done({ out, ...r }); };
    stop = () => end({ tests: [], error: { text: "Stopped.", line: null } }); clock = setTimeout(() => end({ tests: [], error: { text: "Python didn't load. Check your connection and try again.", line: null } }), 25_000);
    w.onerror = () => end({ tests: [], error: { text: "Python didn't start on this device.", line: null } });
    w.onmessage = ({ data: m }: MessageEvent<Told>) => { if (m.t === "ready") { clearTimeout(clock); clock = setTimeout(() => end({ tests: [], error: { text: "That ran for 6 seconds without finishing. Look for a loop that never ends.", line: null } }), LIMIT); } else if (m.t === "out") { out += m.text; onText(out); } else if (m.t === "done") end({ tests: m.tests, error: null }); else end({ tests: [], error: kindly(m.raw, a.code) }); };
    w.postMessage(a);
  }); return { result, stop: () => stop() };
}
